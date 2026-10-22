package com.astutodn.api.service;

import com.astutodn.api.config.AppProperties;
import org.springframework.stereotype.Service;

import java.util.*;

/**
 * Envíos: el comprador elige retiro en el local, envío a sucursal o envío a domicilio.
 * El precio es igual para todo el país y depende de la CANTIDAD DE PRENDAS (tramos), con
 * ENVÍO GRATIS opcional desde cierto monto. El transporte lo elige el local al despachar.
 *
 * Se configura en application.yml (app.envio) o con las variables ENVIO_TRAMOS y ENVIO_GRATIS_DESDE.
 */
@Service
public class EnvioService {

    public record Transporte(String id, String nombre, String seguimientoUrl) {}

    /** Lo que ve el comprador. precio 0 = gratis. */
    public record Opcion(String modalidad, long precio, long precioNormal) {}

    /** Hasta "hasta" prendas se cobra esto. El último tramo vale para cualquier cantidad mayor. */
    public record Tramo(int desde, int hasta, long sucursal, long domicilio) {}

    public record Config(List<Tramo> tramos, long gratisDesde) {}

    public record Cotizacion(String zonaNombre, long subtotal, int unidades, boolean gratis, long faltaParaGratis, Config config, List<Opcion> opciones) {}

    private static final String TRAMOS_EJEMPLO = "2:7900:10900;4:10900:13900;99:13900:16900";

    public static final List<Transporte> TRANSPORTES = List.of(
            new Transporte("VIACARGO", "Vía Cargo", "https://viacargo.com.ar/seguimiento-de-envio/"),
            new Transporte("CORREO", "Correo Argentino", "https://www.correoargentino.com.ar/formularios/e-commerce"),
            new Transporte("BUSPACK", "Bus Pack", null));

    private final Config config;

    public EnvioService(AppProperties props) {
        AppProperties.Envio e = props.envio();
        String tramos = e == null || e.tramos() == null || e.tramos().isBlank() ? TRAMOS_EJEMPLO : e.tramos();
        this.config = new Config(leerTramos(tramos), e == null ? 0 : Math.max(0, e.gratisDesde()));
    }

    /** "2:7900:10900;4:10900:13900;99:13900:16900" → tramos ordenados. */
    static List<Tramo> leerTramos(String texto) {
        List<long[]> crudos = new ArrayList<>();
        for (String parte : texto.split(";")) {
            if (parte.isBlank()) continue;
            String[] x = parte.trim().split(":");
            if (x.length != 3) throw new IllegalStateException("Tramo de envío mal escrito: '" + parte + "' (va hasta:sucursal:domicilio)");
            crudos.add(new long[]{Long.parseLong(x[0].trim()), Long.parseLong(x[1].trim()), Long.parseLong(x[2].trim())});
        }
        if (crudos.isEmpty()) throw new IllegalStateException("Faltan los tramos de envío (app.envio.tramos)");
        crudos.sort(Comparator.comparingLong(a -> a[0]));
        List<Tramo> out = new ArrayList<>();
        int desde = 1;
        for (long[] c : crudos) {
            out.add(new Tramo(desde, (int) c[0], c[1], c[2]));
            desde = (int) c[0] + 1;
        }
        return List.copyOf(out);
    }

    public Tramo tramo(int unidades) {
        for (Tramo t : config.tramos()) if (unidades <= t.hasta()) return t;
        return config.tramos().get(config.tramos().size() - 1);
    }

    public Config config() {
        return config;
    }

    private static final Map<Character, String> LETRAS = new HashMap<>();
    static {
        String[][] p = {{"A", "Salta"}, {"B", "Buenos Aires"}, {"C", "CABA"}, {"D", "San Luis"}, {"E", "Entre Ríos"}, {"F", "La Rioja"},
                {"G", "Santiago del Estero"}, {"H", "Chaco"}, {"J", "San Juan"}, {"K", "Catamarca"}, {"L", "La Pampa"}, {"M", "Mendoza"},
                {"N", "Misiones"}, {"P", "Formosa"}, {"Q", "Neuquén"}, {"R", "Río Negro"}, {"S", "Santa Fe"}, {"T", "Tucumán"},
                {"U", "Chubut"}, {"V", "Tierra del Fuego"}, {"W", "Corrientes"}, {"X", "Córdoba"}, {"Y", "Jujuy"}, {"Z", "Santa Cruz"}};
        for (String[] x : p) LETRAS.put(x[0].charAt(0), x[1]);
    }

    /** Valida el código postal argentino ("3000", "S3000" o "S3000ABC"). Devuelve una descripción corta o error. */
    public String validarCodigo(String cp) {
        if (cp == null) throw new ReglaNegocioException("Poné el código postal");
        String s = cp.trim().toUpperCase(Locale.ROOT).replaceAll("\\s+", "");
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("^([A-Z])?(\\d{4})([A-Z]{3})?$").matcher(s);
        if (!m.matches() || Integer.parseInt(m.group(2)) < 1000) throw new ReglaNegocioException("Revisá el código postal (ej: 3000 o S3000ABC)");
        if (m.group(1) != null && LETRAS.containsKey(m.group(1).charAt(0))) return LETRAS.get(m.group(1).charAt(0));
        return "todo el país";
    }

    public Cotizacion cotizar(String cp, long subtotal, int unidades) {
        String zona = validarCodigo(cp);
        boolean gratis = config.gratisDesde() > 0 && subtotal >= config.gratisDesde();
        long falta = config.gratisDesde() > 0 ? Math.max(0, config.gratisDesde() - subtotal) : 0;
        Tramo t = tramo(unidades);
        List<Opcion> opciones = List.of(
                new Opcion("SUCURSAL", gratis ? 0 : t.sucursal(), t.sucursal()),
                new Opcion("DOMICILIO", gratis ? 0 : t.domicilio(), t.domicilio()));
        return new Cotizacion(zona, subtotal, unidades, gratis, falta, config, opciones);
    }

    /** Costo que se cobra en el pedido, según el subtotal de prendas (con descuentos aplicados). */
    public long costo(String cp, String modalidad, long subtotal, int unidades) {
        validarCodigo(cp);
        boolean gratis = config.gratisDesde() > 0 && subtotal >= config.gratisDesde();
        if (gratis) return 0;
        Tramo t = tramo(unidades);
        return switch (modalidad) {
            case "SUCURSAL" -> t.sucursal();
            case "DOMICILIO" -> t.domicilio();
            default -> throw new ReglaNegocioException("Elegí si lo recibís a domicilio o en sucursal");
        };
    }

    public static String nombreTransporte(String id) {
        return TRANSPORTES.stream().filter(t -> t.id().equals(id)).map(Transporte::nombre).findFirst().orElse(id);
    }

    public static String seguimientoUrl(String id) {
        return TRANSPORTES.stream().filter(t -> t.id().equals(id)).map(Transporte::seguimientoUrl).findFirst().orElse(null);
    }
}
