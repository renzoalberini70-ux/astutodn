package com.astutodn.api.service;

import com.astutodn.api.config.AppProperties;
import com.astutodn.api.dto.PedidoDtos.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.OffsetDateTime;
import java.util.*;

/**
 * Pedidos con pago por Mercado Pago (Checkout Pro).
 *
 * Flujo: la tienda crea el pedido (PENDIENTE) → se arma la preferencia en Mercado Pago → el comprador paga allá →
 * Mercado Pago avisa por webhook y/o el comprador vuelve a /checkout/resultado → acá se consulta el pago en la
 * API de Mercado Pago (nunca se confía en lo que manda el navegador) → PAGADO y se descuenta el stock una sola vez.
 */
@Service
public class PedidoService {
    private static final Logger log = LoggerFactory.getLogger(PedidoService.class);
    private static final String ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final JdbcTemplate jdbc;
    private final MercadoPagoClient mp;
    private final AppProperties.Mp cfg;
    private final AppProperties.Transferencia transf;
    private final TransactionTemplate tx;
    private final EnvioService envios;

    public PedidoService(JdbcTemplate jdbc, MercadoPagoClient mp, AppProperties props, PlatformTransactionManager txManager,
                         EnvioService envios) {
        this.jdbc = jdbc;
        this.mp = mp;
        this.envios = envios;
        this.cfg = props.mp();
        this.transf = props.transferencia();
        this.tx = new TransactionTemplate(txManager);
    }

    // ───────────────────────── Tienda ─────────────────────────

    private record Linea(Long productoId, Long colorId, String nombre, String color, String talle, int cantidad, long precio) {}

    /** Datos para transferir que ve el comprador en el checkout. Null si no está configurado. */
    public TransferenciaDto datosTransferencia() {
        if (transf == null || !transf.configurada()) return null;
        return new TransferenciaDto(transf.alias(), transf.cvu(), transf.titular(), Math.max(0, Math.min(transf.descuento(), 50)));
    }

    @Transactional
    public CheckoutDto crear(PedidoRequest req) {
        boolean porTransferencia = "TRANSFERENCIA".equals(req.metodo());
        TransferenciaDto datosTransf = datosTransferencia();
        if (porTransferencia && datosTransf == null) {
            throw new ReglaNegocioException("El pago por transferencia no está disponible. Elegí Mercado Pago.");
        }
        if (!porTransferencia && !mp.configurado()) {
            throw new ReglaNegocioException("El pago online todavía no está activado. Escribinos por Instagram para comprar.");
        }
        String entrega = req.entrega();
        boolean envio = "ENVIO".equals(entrega);
        String direccion = limpio(req.direccion());
        Long costoEnvio = null;
        if (envio) {
            if (limpio(req.dni()) == null) throw new ReglaNegocioException("Poné el DNI de quien recibe (lo pide el transporte)");
            if (limpio(req.provincia()) == null || limpio(req.ciudad()) == null) throw new ReglaNegocioException("Completá provincia y ciudad");
            if (limpio(req.codigoPostal()) == null) throw new ReglaNegocioException("Poné el código postal");
            if (req.modalidad() == null) throw new ReglaNegocioException("Elegí si lo recibís a domicilio o en sucursal");
            if (req.transporte() == null) throw new ReglaNegocioException("Elegí con qué empresa querés que te lo enviemos");
            if ("DOMICILIO".equals(req.modalidad()) && direccion == null) throw new ReglaNegocioException("Poné la dirección de entrega");
        }

        // Precios y stock salen de la base, nunca del navegador
        Map<String, Linea> lineas = new LinkedHashMap<>();
        for (ItemPedidoRequest it : req.items()) {
            List<Map<String, Object>> filas = jdbc.queryForList("""
                    SELECT p.nombre, p.precio, p.precio_oferta, p.visible, c.nombre AS color, COALESCE(v.stock, 0) AS stock
                    FROM productos p
                    JOIN producto_colores c ON c.producto_id = p.id
                    LEFT JOIN variantes v ON v.color_id = c.id AND v.talle = ?
                    WHERE p.id = ? AND c.id = ?""", it.talle(), it.productoId(), it.colorId());
            if (filas.isEmpty() || !Boolean.TRUE.equals(filas.get(0).get("visible"))) {
                throw new ReglaNegocioException("Una prenda de tu carrito ya no está disponible. Quitala y probá de nuevo.");
            }
            Map<String, Object> f = filas.get(0);
            String clave = it.productoId() + "|" + it.colorId() + "|" + it.talle();
            int cantidad = it.cantidad() + (lineas.containsKey(clave) ? lineas.get(clave).cantidad() : 0);
            int stock = ((Number) f.get("stock")).intValue();
            String nombre = (String) f.get("nombre");
            String color = (String) f.get("color");
            if (stock < cantidad) {
                throw new ReglaNegocioException(stock <= 0
                        ? "Se agotó " + nombre + " (" + color + ", talle " + it.talle() + "). Quitala del carrito."
                        : "De " + nombre + " (" + color + ", talle " + it.talle() + ") quedan " + stock + ". Ajustá la cantidad.");
            }
            Number oferta = (Number) f.get("precio_oferta");
            long precio = oferta != null ? oferta.longValue() : ((Number) f.get("precio")).longValue();
            lineas.put(clave, new Linea(it.productoId(), it.colorId(), nombre, color, it.talle(), cantidad, precio));
        }
        long subtotal = lineas.values().stream().mapToLong(l -> l.precio() * l.cantidad()).sum();
        // Descuento por transferencia, redondeado a pesos enteros
        long descuento = porTransferencia ? Math.round(subtotal * datosTransf.descuento() / 100.0) : 0;
        // El precio del envío sale del backend, nunca del navegador. El envío gratis se mide sobre las prendas
        // (antes del descuento por transferencia, igual que lo ve en el carrito); el descuento no se aplica al envío.
        int unidades = lineas.values().stream().mapToInt(Linea::cantidad).sum();
        if (envio) costoEnvio = envios.costo(req.codigoPostal(), req.modalidad(), subtotal, unidades);
        long total = subtotal - descuento + (costoEnvio == null ? 0 : costoEnvio);

        String codigo = nuevoCodigo();
        Long pedidoId = jdbc.queryForObject("""
                INSERT INTO pedidos (codigo, nombre, telefono, email, entrega, direccion, nota, total, metodo, descuento,
                                     dni, provincia, ciudad, codigo_postal, transporte, modalidad, costo_envio)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id""", Long.class,
                codigo, req.nombre().trim(), req.telefono().trim(), limpio(req.email()), entrega,
                envio ? direccion : null, limpio(req.nota()), total,
                porTransferencia ? "TRANSFERENCIA" : "MERCADOPAGO", descuento,
                envio ? limpio(req.dni()) : null, envio ? limpio(req.provincia()) : null, envio ? limpio(req.ciudad()) : null,
                envio ? limpio(req.codigoPostal()).toUpperCase(Locale.ROOT) : null,
                envio ? req.transporte() : null, envio ? req.modalidad() : null, costoEnvio);
        for (Linea l : lineas.values()) {
            jdbc.update("""
                    INSERT INTO pedido_items (pedido_id, producto_id, color_id, nombre, color, talle, cantidad, precio_unitario)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
                    pedidoId, l.productoId(), l.colorId(), l.nombre(), l.color(), l.talle(), l.cantidad(), l.precio());
        }

        if (porTransferencia) {
            // El stock NO se descuenta acá: se descuenta cuando el dueño confirma que llegó la transferencia (PAGADO)
            log.info("Pedido {} por transferencia: ${} (descuento ${})", codigo, total, descuento);
            return new CheckoutDto(codigo, null, "TRANSFERENCIA");
        }

        Map<String, Object> pref = mp.crearPreferencia(preferencia(codigo, req, lineas.values(), costoEnvio), "pedido-" + codigo);
        String prefId = String.valueOf(pref.get("id"));
        Object url = mp.esPrueba() && pref.get("sandbox_init_point") != null ? pref.get("sandbox_init_point") : pref.get("init_point");
        if (url == null) throw new ReglaNegocioException("Mercado Pago no devolvió el link de pago. Probá de nuevo.");
        jdbc.update("UPDATE pedidos SET mp_preferencia_id = ? WHERE id = ?", prefId, pedidoId);
        log.info("Pedido {} creado por ${} — preferencia {}", codigo, total, prefId);
        return new CheckoutDto(codigo, url.toString(), "MERCADOPAGO");
    }

    private Map<String, Object> preferencia(String codigo, PedidoRequest req, Collection<Linea> lineas, Long costoEnvio) {
        List<Map<String, Object>> items = new ArrayList<>();
        for (Linea l : lineas) {
            Map<String, Object> i = new LinkedHashMap<>();
            i.put("id", l.productoId() + "-" + l.colorId() + "-" + l.talle());
            i.put("title", recortar(l.nombre() + " · " + l.color() + " · Talle " + l.talle(), 250));
            i.put("quantity", l.cantidad());
            i.put("unit_price", BigDecimal.valueOf(l.precio()));
            i.put("currency_id", "ARS");
            i.put("category_id", "fashion");
            items.add(i);
        }
        if (costoEnvio != null && costoEnvio > 0) {
            Map<String, Object> e = new LinkedHashMap<>();
            e.put("id", "envio");
            e.put("title", ("SUCURSAL".equals(req.modalidad()) ? "Envío a sucursal" : "Envío a domicilio") + " · " + EnvioService.nombreTransporte(req.transporte()));
            e.put("quantity", 1);
            e.put("unit_price", BigDecimal.valueOf(costoEnvio));
            e.put("currency_id", "ARS");
            items.add(e);
        }
        String base = cfg.tiendaUrl().replaceAll("/+$", "");
        String vuelta = base + "/checkout/resultado";

        Map<String, Object> pref = new LinkedHashMap<>();
        pref.put("items", items);
        pref.put("external_reference", codigo);
        Map<String, Object> payer = new LinkedHashMap<>();
        payer.put("name", req.nombre().trim());
        if (limpio(req.email()) != null) payer.put("email", req.email().trim());
        pref.put("payer", payer);
        pref.put("back_urls", Map.of("success", vuelta, "pending", vuelta, "failure", vuelta));
        // Mercado Pago solo acepta volver solo (auto_return) hacia una web con https
        if (base.startsWith("https://")) pref.put("auto_return", "approved");
        if (cfg.webhookUrl() != null && !cfg.webhookUrl().isBlank()) pref.put("notification_url", cfg.webhookUrl().trim());
        if (cfg.nombreResumen() != null && !cfg.nombreResumen().isBlank()) pref.put("statement_descriptor", recortar(cfg.nombreResumen(), 22));
        return pref;
    }

    /** Lo consulta la página /checkout/resultado al volver de Mercado Pago. */
    @Transactional
    public PedidoPublicoDto consultar(String codigo, String pagoId) {
        if (pagoId != null && pagoId.matches("\\d{1,30}")) {
            procesarPago(pagoId, codigo);
        }
        return jdbc.query("SELECT * FROM pedidos WHERE codigo = ?",
                rs -> {
                    if (!rs.next()) throw new NoEncontradoException("No encontramos ese pedido");
                    String metodo = rs.getString("metodo");
                    return new PedidoPublicoDto(rs.getString("codigo"), rs.getString("estado"), rs.getString("entrega"), metodo,
                            rs.getLong("total"), rs.getLong("descuento"),
                            "TRANSFERENCIA".equals(metodo) ? datosTransferencia() : null, envio(rs),
                            rs.getObject("creado_en", OffsetDateTime.class), items(rs.getLong("id")));
                }, codigo);
    }

    /** Aviso de Mercado Pago (webhook). Siempre se vuelve a consultar el pago en su API. */
    @Transactional
    public void notificacion(String pagoId) {
        if (pagoId == null || !pagoId.matches("\\d{1,30}")) return;
        procesarPago(pagoId, null);
    }

    private void procesarPago(String pagoId, String codigoEsperado) {
        if (!mp.configurado()) return;
        Map<String, Object> pago = mp.pago(pagoId);
        if (pago == null) return;
        String codigo = Objects.toString(pago.get("external_reference"), null);
        if (codigo == null || (codigoEsperado != null && !codigoEsperado.equals(codigo))) {
            log.warn("El pago {} no corresponde al pedido {}", pagoId, codigoEsperado);
            return;
        }
        String status = Objects.toString(pago.get("status"), "");
        Number monto = (Number) pago.get("transaction_amount");

        List<Map<String, Object>> filas = jdbc.queryForList(
                "SELECT id, estado, total, stock_descontado FROM pedidos WHERE codigo = ? FOR UPDATE", codigo);
        if (filas.isEmpty()) return;
        Map<String, Object> p = filas.get(0);
        long id = ((Number) p.get("id")).longValue();
        String estado = (String) p.get("estado");
        long total = ((Number) p.get("total")).longValue();
        boolean descontado = Boolean.TRUE.equals(p.get("stock_descontado"));

        String nuevo = estado;
        if ("approved".equals(status)) {
            if (monto == null || monto.doubleValue() + 0.5 < total) {
                log.warn("Pago {} aprobado por {} pero el pedido {} es de {}. Queda pendiente para revisar.", pagoId, monto, codigo, total);
            } else if ("PENDIENTE".equals(estado) || "RECHAZADO".equals(estado)) {
                nuevo = "PAGADO";
            }
        } else if (("rejected".equals(status) || "cancelled".equals(status)) && "PENDIENTE".equals(estado)) {
            nuevo = "RECHAZADO";
        }

        jdbc.update("UPDATE pedidos SET mp_pago_id = ?, mp_estado = ?, estado = ?, actualizado_en = NOW() WHERE id = ?",
                pagoId, status, nuevo, id);
        if ("PAGADO".equals(nuevo) && !descontado) {
            descontarStock(id);
            log.info("Pedido {} PAGADO (pago {}). Stock descontado.", codigo, pagoId);
        }
    }

    /**
     * Red de seguridad: cada minuto pregunta a Mercado Pago por los pedidos pendientes de los últimos 3 días.
     * Así el pedido se confirma aunque el comprador no vuelva a la tienda y aunque el webhook no llegue
     * (en la PC local nunca llega, porque Mercado Pago no puede entrar a localhost).
     */
    @Scheduled(initialDelay = 20_000, fixedDelay = 30_000)
    public void revisarPendientes() {
        if (!mp.configurado()) return;
        List<String> codigos = jdbc.queryForList(
                "SELECT codigo FROM pedidos WHERE estado = 'PENDIENTE' AND metodo = 'MERCADOPAGO' AND creado_en > NOW() - INTERVAL '3 days' ORDER BY id DESC LIMIT 50",
                String.class);
        for (String codigo : codigos) {
            try {
                verificar(codigo);
            } catch (Exception e) {
                log.warn("No se pudo revisar el pedido {}: {}", codigo, e.getMessage());
            }
        }
    }

    /** Busca en Mercado Pago los pagos de un pedido y aplica el mejor (aprobado si hay alguno). */
    public void verificar(String codigo) {
        List<Map<String, Object>> pagos = mp.buscarPagos(codigo);
        if (pagos.isEmpty()) return;
        Map<String, Object> elegido = pagos.stream()
                .filter(p -> "approved".equals(p.get("status"))).findFirst().orElse(pagos.get(0));
        Object id = elegido.get("id");
        if (id == null) return;
        String pagoId = id instanceof Number n ? String.valueOf(n.longValue()) : id.toString();
        tx.executeWithoutResult(st -> procesarPago(pagoId, codigo));
    }

    // ───────────────────────── Panel ─────────────────────────

    @Transactional(readOnly = true)
    public List<PedidoDto> listar(String estado) {
        String sql = """
                SELECT * FROM pedidos %s ORDER BY creado_en DESC LIMIT 300""";
        boolean filtra = estado != null && !estado.isBlank();
        Object[] args = filtra ? new Object[]{estado.toUpperCase(Locale.ROOT)} : new Object[]{};
        List<PedidoDto> base = jdbc.query(String.format(sql, filtra ? "WHERE estado = ?" : ""), (rs, n) -> new PedidoDto(
                rs.getLong("id"), rs.getString("codigo"), rs.getString("estado"), rs.getString("nombre"),
                rs.getString("telefono"), rs.getString("email"), rs.getString("entrega"), rs.getString("direccion"),
                rs.getString("nota"), rs.getString("metodo"), rs.getLong("total"), rs.getLong("descuento"), rs.getString("mp_pago_id"), rs.getString("mp_estado"),
                rs.getBoolean("stock_descontado"), rs.getObject("creado_en", OffsetDateTime.class),
                rs.getString("dni"), envio(rs), List.of()), args);
        if (base.isEmpty()) return base;

        Map<Long, List<PedidoItemDto>> porPedido = new HashMap<>();
        String ids = String.join(",", base.stream().map(p -> String.valueOf(p.id())).toList());
        jdbc.query("SELECT pedido_id, producto_id, nombre, color, talle, cantidad, precio_unitario FROM pedido_items WHERE pedido_id IN ("
                + ids + ") ORDER BY id", rs -> {
            porPedido.computeIfAbsent(rs.getLong("pedido_id"), k -> new ArrayList<>()).add(item(rs));
        });
        return base.stream().map(p -> new PedidoDto(p.id(), p.codigo(), p.estado(), p.nombre(), p.telefono(), p.email(),
                p.entrega(), p.direccion(), p.nota(), p.metodo(), p.total(), p.descuento(), p.mpPagoId(), p.mpEstado(), p.stockDescontado(),
                p.creadoEn(), p.dni(), p.envio(), porPedido.getOrDefault(p.id(), List.of()))).toList();
    }

    /** El dueño marca ENTREGADO, CANCELADO o PAGADO a mano (por ejemplo, si le pagaron en el local). */
    @Transactional
    public void cambiarEstado(Long id, String estado) {
        List<Map<String, Object>> filas = jdbc.queryForList("SELECT stock_descontado FROM pedidos WHERE id = ? FOR UPDATE", id);
        if (filas.isEmpty()) throw new NoEncontradoException("No encontramos ese pedido");
        boolean descontado = Boolean.TRUE.equals(filas.get(0).get("stock_descontado"));
        boolean vendido = "PAGADO".equals(estado) || "DESPACHADO".equals(estado) || "ENTREGADO".equals(estado);
        if (vendido && !descontado) {
            // Antes de descontar, verificar que todavía haya stock (pudo venderse mientras se esperaba el pago)
            List<String> faltan = jdbc.query("""
                    SELECT i.nombre || ' (' || i.color || ', talle ' || i.talle || ')'
                    FROM pedido_items i
                    LEFT JOIN variantes v ON v.color_id = i.color_id AND v.talle = i.talle
                    WHERE i.pedido_id = ? AND COALESCE(v.stock, 0) < i.cantidad""", (rs, n) -> rs.getString(1), id);
            if (!faltan.isEmpty()) {
                throw new ReglaNegocioException("No alcanza el stock de " + String.join(", ", faltan)
                        + ". Se vendió mientras se esperaba el pago: avisale al cliente o cargá el stock y volvé a intentar.");
            }
            descontarStock(id);
        }
        if (!vendido && descontado) reponerStock(id);
        jdbc.update("UPDATE pedidos SET estado = ?, actualizado_en = NOW() WHERE id = ?", estado, id);
    }

    /** El dueño despachó: guarda el número de guía y pasa el pedido a DESPACHADO. */
    @Transactional
    public void despachar(Long id, DespachoRequest req) {
        List<Map<String, Object>> filas = jdbc.queryForList("SELECT estado, entrega, stock_descontado FROM pedidos WHERE id = ? FOR UPDATE", id);
        if (filas.isEmpty()) throw new NoEncontradoException("No encontramos ese pedido");
        Map<String, Object> p = filas.get(0);
        if (!"ENVIO".equals(p.get("entrega"))) throw new ReglaNegocioException("Este pedido es para retirar en el local");
        String estado = (String) p.get("estado");
        if (!"PAGADO".equals(estado) && !"DESPACHADO".equals(estado)) throw new ReglaNegocioException("Solo se despachan pedidos pagados");
        if (!Boolean.TRUE.equals(p.get("stock_descontado"))) descontarStock(id);
        if (req.transporte() == null && jdbc.queryForObject("SELECT transporte FROM pedidos WHERE id = ?", String.class, id) == null) {
            throw new ReglaNegocioException("Elegí con qué transporte lo despachaste");
        }
        jdbc.update("""
                UPDATE pedidos SET seguimiento = ?, transporte = COALESCE(?, transporte), estado = 'DESPACHADO',
                       despachado_en = COALESCE(despachado_en, NOW()), actualizado_en = NOW() WHERE id = ?""",
                req.seguimiento().trim(), req.transporte(), id);
    }

    private static EnvioDto envio(java.sql.ResultSet rs) throws java.sql.SQLException {
        if (!"ENVIO".equals(rs.getString("entrega"))) return null;
        String t = rs.getString("transporte");
        long costo = rs.getLong("costo_envio");
        Long costoEnvio = rs.wasNull() ? null : costo;
        return new EnvioDto(t, t == null ? null : EnvioService.nombreTransporte(t), rs.getString("modalidad"), costoEnvio,
                rs.getString("provincia"), rs.getString("ciudad"), rs.getString("codigo_postal"),
                rs.getString("seguimiento"), t == null ? null : EnvioService.seguimientoUrl(t),
                rs.getObject("despachado_en", OffsetDateTime.class));
    }

    @Transactional(readOnly = true)
    public long pendientesDeEntregar() {
        Long n = jdbc.queryForObject("SELECT COUNT(*) FROM pedidos WHERE estado = 'PAGADO'", Long.class);
        return n == null ? 0 : n;
    }

    // ───────────────────────── Stock ─────────────────────────

    private void descontarStock(long pedidoId) {
        jdbc.update("""
                UPDATE variantes v SET stock = GREATEST(v.stock - i.cantidad, 0)
                FROM pedido_items i
                WHERE i.pedido_id = ? AND v.color_id = i.color_id AND v.talle = i.talle""", pedidoId);
        tocarProductos(pedidoId);
        jdbc.update("UPDATE pedidos SET stock_descontado = TRUE WHERE id = ?", pedidoId);
    }

    private void reponerStock(long pedidoId) {
        jdbc.update("""
                UPDATE variantes v SET stock = v.stock + i.cantidad
                FROM pedido_items i
                WHERE i.pedido_id = ? AND v.color_id = i.color_id AND v.talle = i.talle""", pedidoId);
        tocarProductos(pedidoId);
        jdbc.update("UPDATE pedidos SET stock_descontado = FALSE WHERE id = ?", pedidoId);
    }

    private void tocarProductos(long pedidoId) {
        jdbc.update("UPDATE productos SET actualizado_en = NOW() WHERE id IN (SELECT producto_id FROM pedido_items WHERE pedido_id = ?)", pedidoId);
    }

    // ───────────────────────── Utilidades ─────────────────────────

    private List<PedidoItemDto> items(long pedidoId) {
        return jdbc.query("SELECT producto_id, nombre, color, talle, cantidad, precio_unitario FROM pedido_items WHERE pedido_id = ? ORDER BY id",
                (rs, n) -> item(rs), pedidoId);
    }

    private static PedidoItemDto item(java.sql.ResultSet rs) throws java.sql.SQLException {
        long pid = rs.getLong("producto_id");
        return new PedidoItemDto(rs.wasNull() ? null : pid, rs.getString("nombre"), rs.getString("color"),
                rs.getString("talle"), rs.getInt("cantidad"), rs.getLong("precio_unitario"));
    }

    private String nuevoCodigo() {
        for (int intento = 0; intento < 10; intento++) {
            StringBuilder sb = new StringBuilder("A");
            for (int i = 0; i < 7; i++) sb.append(ALFABETO.charAt(RANDOM.nextInt(ALFABETO.length())));
            String c = sb.toString();
            Integer existe = jdbc.queryForObject("SELECT COUNT(*) FROM pedidos WHERE codigo = ?", Integer.class, c);
            if (existe == null || existe == 0) return c;
        }
        throw new IllegalStateException("No se pudo generar un código de pedido");
    }

    private static String limpio(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private static String recortar(String s, int max) {
        return s.length() <= max ? s : s.substring(0, max);
    }
}
