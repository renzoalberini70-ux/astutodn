package com.astutodn.api.service;

import com.astutodn.api.domain.Categoria;
import com.astutodn.api.domain.Producto;
import com.astutodn.api.domain.ProductoColor;
import com.astutodn.api.repo.CategoriaRepository;
import com.astutodn.api.repo.ProductoRepository;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.ByteBuffer;
import java.nio.charset.CharacterCodingException;
import java.nio.charset.Charset;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.time.LocalDate;
import java.util.*;

/**
 * Carga masiva de stock desde una planilla (Excel .xlsx/.xls o CSV).
 *
 * Una fila = una prenda en un color, con una columna por talle (S, M, L… / 38, 40…).
 * Si la prenda ya existe (mismo nombre) se actualiza; si no, se crea oculta hasta que tenga foto.
 * Modo SUMAR: la mercadería que entra se suma al stock. Modo REEMPLAZAR: el número de la planilla pasa a ser el stock.
 * Primero se pide una vista previa (no guarda nada) y después se confirma.
 */
@Service
public class ImportacionService {
    private static final Logger log = LoggerFactory.getLogger(ImportacionService.class);
    private static final int MAX_FILAS = 3000;

    public record FilaResultado(int fila, String producto, String color, String accion, int unidades, String error) {}

    public record Resultado(boolean aplicado, String modo, int filasValidas, int filasConError,
                            int productosNuevos, int productosActualizados, int coloresNuevos, int unidades,
                            List<FilaResultado> filas) {}

    /** Una fila ya leída de la planilla. Los campos vacíos quedan en null (= no cambiar). */
    private record Fila(int numero, String nombre, String categoria, Long precio, Long oferta,
                        String color, String hex, String descripcion, Map<String, Integer> stock, String error) {}

    private final ProductoRepository productos;
    private final CategoriaRepository categorias;

    public ImportacionService(ProductoRepository productos, CategoriaRepository categorias) {
        this.productos = productos;
        this.categorias = categorias;
    }

    // ───────────────────────── Importar ─────────────────────────

    @Transactional
    public Resultado importar(String nombreArchivo, InputStream datos, String modo, boolean confirmar) throws IOException {
        boolean sumar = !"REEMPLAZAR".equalsIgnoreCase(modo);
        List<List<String>> tabla = leer(nombreArchivo, datos);
        List<Fila> filas = interpretar(tabla);

        List<Categoria> cats = categorias.findAllByOrderByOrdenAsc();
        Map<String, Producto> existentes = new HashMap<>();
        for (Producto p : productos.findAll()) existentes.putIfAbsent(clave(p.getNombre()), p);

        // Productos que se van a crear (en la vista previa no se guardan, solo se recuerdan)
        Map<String, Categoria> nuevos = new HashMap<>();
        Map<String, Set<String>> coloresVistos = new HashMap<>();
        Set<String> actualizados = new HashSet<>();

        List<FilaResultado> salida = new ArrayList<>();
        int validas = 0, conError = 0, unidades = 0, coloresNuevos = 0;

        for (Fila f : filas) {
            String error = f.error();
            String k = f.nombre() == null ? "" : clave(f.nombre());
            boolean yaCreado = nuevos.containsKey(k);        // prenda nueva que apareció en una fila anterior
            Producto p = existentes.get(k);                   // al confirmar, incluye las creadas en esta importación
            Categoria cat = yaCreado ? nuevos.get(k) : (p != null ? p.getCategoria() : null);
            boolean esNuevo = p == null || yaCreado;

            if (error == null && cat == null) {
                if (f.categoria() == null) error = "Prenda nueva: falta la categoría";
                else {
                    cat = buscarCategoria(cats, f.categoria());
                    if (cat == null) error = "Categoría desconocida: " + f.categoria() + " (usá: " + String.join(", ", cats.stream().map(Categoria::getNombre).toList()) + ")";
                    else if (f.precio() == null) error = "Prenda nueva: falta el precio";
                }
            }
            if (error == null) {
                long precio = f.precio() != null ? f.precio() : (p != null ? p.getPrecio() : 0);
                if (f.oferta() != null && f.oferta() > 0 && f.oferta() >= precio) error = "La oferta tiene que ser menor al precio";
            }
            if (error == null) {
                List<String> talles = cat.listaTalles();
                List<String> malos = f.stock().keySet().stream().filter(t -> !talles.contains(t)).toList();
                if (!malos.isEmpty()) error = "Talles " + String.join(", ", malos) + " no corresponden a " + cat.getNombre() + " (" + String.join(", ", talles) + ")";
            }

            int u = f.stock().values().stream().mapToInt(Integer::intValue).sum();
            String nombreMostrar = f.nombre() == null ? "—" : f.nombre();
            String colorMostrar = f.color() == null ? "—" : f.color();
            if (error != null) {
                conError++;
                salida.add(new FilaResultado(f.numero(), nombreMostrar, colorMostrar, "ERROR", u, error));
                continue;
            }

            // ¿El color ya existe en la prenda?
            String kc = clave(f.color());
            boolean colorExiste = p != null && p.getColores().stream().anyMatch(c -> clave(c.getNombre()).equals(kc));
            boolean colorRepetido = !coloresVistos.computeIfAbsent(k, x -> new HashSet<>()).add(kc);
            String accion = esNuevo && !yaCreado ? "PRODUCTO_NUEVO"
                    : (colorExiste || colorRepetido ? "ACTUALIZAR" : "COLOR_NUEVO");
            if (!colorExiste && !colorRepetido && !(esNuevo && !yaCreado)) coloresNuevos++;

            if (confirmar) {
                if (p == null) {
                    p = new Producto();
                    p.setNombre(f.nombre().trim());
                    p.setCategoria(cat);
                    p.setPrecio(f.precio());
                    p.setSlug(slugUnico(f.nombre()));
                    p.setFechaIngreso(LocalDate.now());
                    // Sin foto no se publica: el dueño sube la foto y lo activa desde el panel
                    p.setVisible(false);
                    p = productos.save(p);
                    existentes.put(k, p);
                }
                aplicarFila(p, f, sumar);
            }
            if (esNuevo) nuevos.put(k, cat);
            if (!esNuevo) actualizados.add(k);

            validas++;
            unidades += u;
            salida.add(new FilaResultado(f.numero(), nombreMostrar, colorMostrar, accion, u, null));
        }

        long productosNuevos = salida.stream().filter(r -> "PRODUCTO_NUEVO".equals(r.accion())).count();
        if (confirmar) {
            log.info("Importación ({}): {} filas, {} prendas nuevas, {} actualizadas, {} unidades, {} con error",
                    sumar ? "sumar" : "reemplazar", validas, productosNuevos, actualizados.size(), unidades, conError);
        }
        return new Resultado(confirmar, sumar ? "SUMAR" : "REEMPLAZAR", validas, conError,
                (int) productosNuevos, actualizados.size(), coloresNuevos, unidades, salida);
    }

    private void aplicarFila(Producto p, Fila f, boolean sumar) {
        if (f.precio() != null) p.setPrecio(f.precio());
        if (f.oferta() != null) p.setPrecioOferta(f.oferta() > 0 ? f.oferta() : null);
        if (f.descripcion() != null) p.setDescripcion(f.descripcion());
        if (p.getPrecioOferta() != null && p.getPrecioOferta() >= p.getPrecio()) p.setPrecioOferta(null);

        String kc = clave(f.color());
        ProductoColor c = p.getColores().stream().filter(x -> clave(x.getNombre()).equals(kc)).findFirst().orElse(null);
        boolean nuevo = c == null;
        if (nuevo) {
            String[] adivinado = adivinarColor(f.color());
            c = new ProductoColor();
            c.setProducto(p);
            c.setNombre(capitalizar(f.color().trim()));
            c.setHex(f.hex() != null ? f.hex() : adivinado[0]);
            c.setFamilia(adivinado[1]);
            c.setOrden(p.getColores().size());
            p.getColores().add(c);
        } else if (f.hex() != null) {
            c.setHex(f.hex());
        }
        for (String t : p.getCategoria().listaTalles()) {
            Integer n = f.stock().get(t);
            if (n != null) c.fijarStock(t, sumar ? c.stockDe(t) + n : n);
            else if (nuevo) c.fijarStock(t, 0);
        }
        p.tocar();
    }

    // ───────────────────────── Plantilla ─────────────────────────

    /** Excel modelo con los encabezados, dos ejemplos y una hoja de instrucciones. */
    public byte[] plantilla() throws IOException {
        List<Categoria> cats = categorias.findAllByOrderByOrdenAsc();
        LinkedHashSet<String> talles = new LinkedHashSet<>();
        cats.forEach(c -> talles.addAll(c.listaTalles()));

        try (XSSFWorkbook wb = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Font negrita = wb.createFont();
            negrita.setBold(true);
            negrita.setColor(IndexedColors.WHITE.getIndex());
            CellStyle titulo = wb.createCellStyle();
            titulo.setFont(negrita);
            titulo.setFillForegroundColor(IndexedColors.BLACK.getIndex());
            titulo.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            titulo.setAlignment(HorizontalAlignment.CENTER);
            CellStyle pesos = wb.createCellStyle();
            pesos.setDataFormat(wb.createDataFormat().getFormat("\"$\" #,##0"));

            Sheet hoja = wb.createSheet("Stock");
            // Mismo formato que el inventario del local: una fila por talle
            List<String> cab = List.of("CODIGO", "PRENDA", "COLOR", "TALLE", "STOCK", "PRECIO", "CATEGORIA");
            Row r0 = hoja.createRow(0);
            for (int i = 0; i < cab.size(); i++) {
                Cell c = r0.createCell(i);
                c.setCellValue(cab.get(i));
                c.setCellStyle(titulo);
            }
            Object[][] ejemplos = {
                    {"CHOMBA PORTOFINO", "VISON", "S", 1, 27000},
                    {null, "VISON", "M", 2, 27000},
                    {null, "VISON", "L", "SIN STOCK", 27000},
                    {null, "NEGRO", "M", 3, 27000},
                    {"GORRAS VINTAGE", "AZUL", "UNICO", 3, 14000},
                    {null, "BEIGE", "UNICO", 1, 14000},
            };
            for (int i = 0; i < ejemplos.length; i++) {
                Row r = hoja.createRow(i + 1);
                Object[] e = ejemplos[i];
                if (e[0] != null) r.createCell(1).setCellValue((String) e[0]);
                r.createCell(2).setCellValue((String) e[1]);
                r.createCell(3).setCellValue((String) e[2]);
                if (e[3] instanceof Integer n) r.createCell(4).setCellValue(n); else r.createCell(4).setCellValue((String) e[3]);
                Cell pr = r.createCell(5); pr.setCellValue((Integer) e[4]); pr.setCellStyle(pesos);
            }
            int[] anchos = {10, 30, 18, 9, 11, 13, 16};
            for (int i = 0; i < anchos.length; i++) hoja.setColumnWidth(i, anchos[i] * 256);
            hoja.createFreezePane(0, 1);

            Sheet ayuda = wb.createSheet("Cómo usarla");
            String[] lineas = {
                    "CÓMO CARGAR EL STOCK",
                    "",
                    "Una fila por TALLE. El nombre de la PRENDA va solo en la primera fila; las de abajo se toman de la misma prenda.",
                    "COLOR: repetilo en cada fila. TALLE: S, M, L, XL, XXL (o 38, 40… en pantalones). Para gorras, billeteras, etc. poné UNICO.",
                    "STOCK: cuántas unidades hay. 'SIN STOCK' o vacío = 0. PRECIO: el precio de venta.",
                    "CODIGO: opcional (no se usa). CATEGORIA: opcional. Si la dejás vacía, se adivina por el nombre",
                    "   (Chomba → Chombas, Camisa → Camisas, Short/Bermuda → Bermudas, Gorra/Billetera/Cinto → Accesorios, etc.).",
                    "",
                    "Categorías: " + String.join(", ", cats.stream().map(Categoria::getNombre).toList()),
                    "",
                    "Las prendas nuevas se crean OCULTAS. Subí las fotos desde 'Fotos masivas' (una carpeta por 'Prenda - Color')",
                    "   o desde 'Productos y stock', y se publican.",
                    "Al subirla, el panel te muestra una vista previa. Nada se guarda hasta que tocás 'Confirmar'.",
                    "Elegí 'Sumar al stock' cuando entra mercadería nueva, o 'Reemplazar' si contaste todo el local.",
            };
            for (int i = 0; i < lineas.length; i++) ayuda.createRow(i).createCell(0).setCellValue(lineas[i]);
            ayuda.setColumnWidth(0, 110 * 256);

            wb.write(out);
            return out.toByteArray();
        }
    }

    // ───────────────────────── Lectura de archivos ─────────────────────────

    private List<List<String>> leer(String nombre, InputStream datos) throws IOException {
        String n = nombre == null ? "" : nombre.toLowerCase(Locale.ROOT);
        byte[] bytes = datos.readAllBytes();
        if (bytes.length == 0) throw new ReglaNegocioException("El archivo está vacío");
        if (n.endsWith(".csv") || n.endsWith(".txt")) return leerCsv(bytes);
        if (n.endsWith(".xlsx") || n.endsWith(".xls") || n.endsWith(".xlsm")) return leerExcel(bytes);
        throw new ReglaNegocioException("Subí un archivo Excel (.xlsx) o CSV. Si tenés un PDF, pasalo primero a Excel.");
    }

    private List<List<String>> leerExcel(byte[] bytes) {
        try (Workbook wb = WorkbookFactory.create(new java.io.ByteArrayInputStream(bytes))) {
            Sheet hoja = wb.getSheetAt(0);
            DataFormatter fmt = new DataFormatter(Locale.forLanguageTag("es-AR"));
            FormulaEvaluator ev = wb.getCreationHelper().createFormulaEvaluator();
            List<List<String>> filas = new ArrayList<>();
            for (int i = 0; i <= hoja.getLastRowNum() && filas.size() <= MAX_FILAS + 5; i++) {
                Row r = hoja.getRow(i);
                List<String> celdas = new ArrayList<>();
                if (r != null) {
                    for (int j = 0; j < Math.max(r.getLastCellNum(), 0); j++) {
                        Cell c = r.getCell(j, Row.MissingCellPolicy.RETURN_BLANK_AS_NULL);
                        if (c == null) { celdas.add(""); continue; }
                        CellType tipo = c.getCellType() == CellType.FORMULA ? ev.evaluateFormulaCell(c) : c.getCellType();
                        if (tipo == CellType.NUMERIC && !DateUtil.isCellDateFormatted(c)) {
                            double v = c.getNumericCellValue();
                            celdas.add(v == Math.rint(v) ? String.valueOf((long) v) : String.valueOf(v));
                        } else {
                            celdas.add(fmt.formatCellValue(c, ev).trim());
                        }
                    }
                }
                filas.add(celdas);
            }
            return filas;
        } catch (IOException | RuntimeException e) {
            log.warn("No se pudo leer el Excel: {}", e.getMessage());
            throw new ReglaNegocioException("No pudimos leer el Excel. Revisá que no esté protegido con contraseña y que sea .xlsx.");
        }
    }

    private List<List<String>> leerCsv(byte[] bytes) {
        String texto;
        try {
            texto = StandardCharsets.UTF_8.newDecoder().onMalformedInput(CodingErrorAction.REPORT)
                    .decode(ByteBuffer.wrap(bytes)).toString();
        } catch (CharacterCodingException e) {
            texto = new String(bytes, Charset.forName("windows-1252")); // CSV guardado con Excel en Windows
        }
        if (texto.startsWith("﻿")) texto = texto.substring(1);
        String primera = texto.lines().findFirst().orElse("");
        char sep = primera.chars().filter(ch -> ch == ';').count() >= primera.chars().filter(ch -> ch == ',').count() ? ';' : ',';

        List<List<String>> filas = new ArrayList<>();
        List<String> actual = new ArrayList<>();
        StringBuilder campo = new StringBuilder();
        boolean comillas = false;
        for (int i = 0; i < texto.length(); i++) {
            char ch = texto.charAt(i);
            if (comillas) {
                if (ch == '"') {
                    if (i + 1 < texto.length() && texto.charAt(i + 1) == '"') { campo.append('"'); i++; }
                    else comillas = false;
                } else campo.append(ch);
            } else if (ch == '"') comillas = true;
            else if (ch == sep) { actual.add(campo.toString().trim()); campo.setLength(0); }
            else if (ch == '\n' || ch == '\r') {
                if (ch == '\r' && i + 1 < texto.length() && texto.charAt(i + 1) == '\n') i++;
                actual.add(campo.toString().trim()); campo.setLength(0);
                filas.add(actual); actual = new ArrayList<>();
                if (filas.size() > MAX_FILAS + 5) break;
            } else campo.append(ch);
        }
        if (campo.length() > 0 || !actual.isEmpty()) { actual.add(campo.toString().trim()); filas.add(actual); }
        return filas;
    }

    // ───────────────────────── Interpretar columnas ─────────────────────────

    private List<Fila> interpretar(List<List<String>> tabla) {
        Set<String> tallesValidos = new HashSet<>();
        categorias.findAll().forEach(c -> tallesValidos.addAll(c.listaTalles()));

        // Busca la fila de encabezados (la primera que tenga "nombre" o "producto")
        int filaCab = -1;
        Map<String, Integer> col = new HashMap<>();
        Map<String, Integer> colTalles = new LinkedHashMap<>();
        for (int i = 0; i < Math.min(tabla.size(), 15) && filaCab < 0; i++) {
            List<String> r = tabla.get(i);
            for (int j = 0; j < r.size(); j++) {
                String h = normalizar(r.get(j));
                if (h.equals("nombre") || h.equals("producto") || h.equals("prenda") || h.equals("articulo")) { filaCab = i; break; }
            }
        }
        if (filaCab < 0) throw new ReglaNegocioException("No encontramos la columna \"Nombre\". Usá la planilla modelo del panel.");
        List<String> cab = tabla.get(filaCab);
        for (int j = 0; j < cab.size(); j++) {
            String h = normalizar(cab.get(j));
            String hTalle = cab.get(j).trim().toUpperCase(Locale.ROOT).replace("TALLE", "").trim();
            if (Set.of("nombre", "producto", "prenda", "articulo").contains(h)) col.putIfAbsent("nombre", j);
            else if (h.startsWith("categoria") || h.equals("tipo")) col.putIfAbsent("categoria", j);
            else if (h.contains("oferta") || h.contains("promo")) col.putIfAbsent("oferta", j);
            else if (h.startsWith("precio")) col.putIfAbsent("precio", j);
            else if (h.equals("color")) col.putIfAbsent("color", j);
            else if (h.equals("hex") || h.contains("codigo color")) col.putIfAbsent("hex", j);
            else if (h.startsWith("descripcion") || h.equals("detalle")) col.putIfAbsent("descripcion", j);
            else if (h.equals("talle") || h.equals("talles") || h.equals("talla")) col.putIfAbsent("talle", j);
            else if (h.equals("stock") || h.equals("cantidad") || h.equals("unidades")) col.putIfAbsent("stock", j);
            else if (tallesValidos.contains(hTalle)) colTalles.putIfAbsent(hTalle, j);
        }
        // Formato del inventario del local: una fila por talle (PRENDA · COLOR · TALLE · STOCK · PRECIO)
        if (colTalles.isEmpty() && col.containsKey("talle") && col.containsKey("stock")) {
            if (!col.containsKey("color")) throw new ReglaNegocioException("Falta la columna \"Color\".");
            return interpretarPorTalle(tabla, filaCab, col, tallesValidos);
        }
        if (!col.containsKey("color")) throw new ReglaNegocioException("Falta la columna \"Color\". Usá la planilla modelo del panel.");
        if (colTalles.isEmpty()) throw new ReglaNegocioException("No encontramos columnas de talles (S, M, L… o 38, 40…). Usá la planilla modelo del panel.");

        List<Fila> filas = new ArrayList<>();
        for (int i = filaCab + 1; i < tabla.size(); i++) {
            List<String> r = tabla.get(i);
            if (r.stream().allMatch(String::isBlank)) continue;
            if (filas.size() >= MAX_FILAS) throw new ReglaNegocioException("La planilla tiene más de " + MAX_FILAS + " filas. Dividila en partes.");
            int numero = i + 1;
            List<String> errores = new ArrayList<>();
            String nombre = celda(r, col.get("nombre"));
            String color = celda(r, col.get("color"));
            if (nombre == null) errores.add("Falta el nombre");
            else if (nombre.length() > 120) errores.add("El nombre es demasiado largo");
            if (color == null) errores.add("Falta el color");
            else if (color.length() > 40) errores.add("El color es demasiado largo");

            Long precio = null, oferta = null;
            try { precio = pesos(celda(r, col.get("precio"))); } catch (NumberFormatException e) { errores.add("Precio inválido"); }
            try { oferta = pesos(celda(r, col.get("oferta"))); } catch (NumberFormatException e) { errores.add("Precio de oferta inválido"); }
            if (precio != null && precio <= 0) errores.add("El precio tiene que ser mayor a 0");

            String hex = celda(r, col.get("hex"));
            if (hex != null) {
                hex = hex.startsWith("#") ? hex : "#" + hex;
                if (!hex.matches("#[0-9A-Fa-f]{6}")) { errores.add("Código de color inválido (ej: #1B1A19)"); hex = null; }
                else hex = hex.toUpperCase(Locale.ROOT);
            }
            String desc = celda(r, col.get("descripcion"));
            if (desc != null && desc.length() > 2000) desc = desc.substring(0, 2000);

            Map<String, Integer> stock = new LinkedHashMap<>();
            for (Map.Entry<String, Integer> t : colTalles.entrySet()) {
                String v = celda(r, t.getValue());
                if (v == null) continue;
                try {
                    int n = (int) Math.round(Double.parseDouble(v.replace(",", ".")));
                    if (n < 0 || n > 9999) errores.add("Cantidad fuera de rango en talle " + t.getKey());
                    else stock.put(t.getKey(), n);
                } catch (NumberFormatException e) {
                    errores.add("Cantidad inválida en talle " + t.getKey() + ": \"" + v + "\"");
                }
            }
            filas.add(new Fila(numero, nombre, celda(r, col.get("categoria")), precio, oferta, color, hex, desc, stock,
                    errores.isEmpty() ? null : String.join(" · ", errores)));
        }
        if (filas.isEmpty()) throw new ReglaNegocioException("La planilla no tiene filas con datos debajo de los encabezados.");
        return filas;
    }

    /** Grupo prenda+color que se va armando al leer una fila por talle. */
    private static final class Grupo {
        final int numero; final String nombre; final String color; String categoria; Long precio; String descripcion;
        final Map<String, Integer> stock = new LinkedHashMap<>(); final List<String> errores = new ArrayList<>();
        Grupo(int numero, String nombre, String color, String categoria) { this.numero = numero; this.nombre = nombre; this.color = color; this.categoria = categoria; }
    }

    private List<Fila> interpretarPorTalle(List<List<String>> tabla, int filaCab, Map<String, Integer> col, Set<String> tallesValidos) {
        Map<String, Grupo> grupos = new LinkedHashMap<>();
        String nombreActual = null, categoriaActual = null, colorActual = null;
        for (int i = filaCab + 1; i < tabla.size(); i++) {
            List<String> r = tabla.get(i);
            if (r.stream().allMatch(String::isBlank)) continue;
            String n = celda(r, col.get("nombre"));
            if (n != null) { nombreActual = lindo(n); categoriaActual = null; colorActual = null; }
            String cat = celda(r, col.get("categoria"));
            if (cat != null) categoriaActual = cat;
            String c = celda(r, col.get("color"));
            if (c != null) colorActual = lindo(c);
            if (nombreActual == null || colorActual == null) continue;
            String categoria = categoriaActual != null ? categoriaActual : inferirCategoria(nombreActual);
            final int numero = i + 1; final String nom = nombreActual, colr = colorActual;
            Grupo g = grupos.computeIfAbsent(clave(nom) + "|" + clave(colr), k -> new Grupo(numero, nom, colr, categoria));
            if (grupos.size() > MAX_FILAS) throw new ReglaNegocioException("La planilla tiene demasiadas prendas. Dividila en partes.");

            String precioTxt = celda(r, col.get("precio"));
            if (precioTxt != null && g.precio == null) {
                try { Long p = pesos(precioTxt); if (p != null && p > 0) g.precio = p; } catch (NumberFormatException e) { g.errores.add("Precio inválido en fila " + numero); }
            }
            String desc = celda(r, col.get("descripcion"));
            if (desc != null && g.descripcion == null) g.descripcion = desc.length() > 2000 ? desc.substring(0, 2000) : desc;
            String t = celda(r, col.get("talle"));
            String st = celda(r, col.get("stock"));
            if (t == null && st == null) continue;
            boolean sinStockTalle = t != null && normalizar(t).startsWith("sin stock");
            if (sinStockTalle) continue;
            boolean esAccesorio = "accesorios".equals(normalizar(categoria));
            String talle;
            Integer cantidad = null;
            if (t != null && t.matches("\\d+(\\.0+)?")) {
                String num = t.replaceAll("\\.0+$", "");
                if (tallesValidos.contains(num) && !(esAccesorio && !num.matches("8[05]|9[05]|10[05]"))) talle = num;
                else { talle = "Único"; if (st == null) cantidad = Integer.parseInt(num); }
            } else if (t == null) {
                talle = esAccesorio ? "Único" : null;
            } else {
                talle = t.trim().toUpperCase(Locale.ROOT);
                if (normalizar(talle).equals("unico") || normalizar(talle).equals("u")) talle = "Único";
            }
            if (talle == null) continue;
            if (!tallesValidos.contains(talle)) { g.errores.add("Talle desconocido: " + t); continue; }
            if (cantidad == null) {
                if (st == null || normalizar(st).startsWith("sin")) cantidad = 0;
                else try { cantidad = (int) Math.round(Double.parseDouble(st.replace(",", "."))); }
                catch (NumberFormatException e) { g.errores.add("Stock inválido en fila " + numero + ": \"" + st + "\""); continue; }
            }
            if (cantidad < 0 || cantidad > 9999) { g.errores.add("Stock fuera de rango en fila " + numero); continue; }
            g.stock.merge(talle, cantidad, Integer::sum);
        }
        List<Fila> filas = new ArrayList<>();
        for (Grupo g : grupos.values()) {
            filas.add(new Fila(g.numero, g.nombre, g.categoria, g.precio, null, g.color, null, g.descripcion, g.stock,
                    g.errores.isEmpty() ? null : String.join(" · ", g.errores)));
        }
        if (filas.isEmpty()) throw new ReglaNegocioException("La planilla no tiene filas con datos debajo de los encabezados.");
        return filas;
    }

    /** Adivina la categoría por el nombre de la prenda ("CHOMBA ZARA" → Chombas). */
    static String inferirCategoria(String nombre) {
        String n = normalizar(nombre);
        if (n.matches(".*\\b(chomba|polo)s?\\b.*")) return "Chombas";
        if (n.matches(".*\\b(remera|musculosa|camiseta)s?\\b.*")) return "Remeras";
        if (n.matches(".*\\b(buzo|hoodie|canguro|sweater|sueter)s?\\b.*")) return "Buzos";
        if (n.matches(".*\\b(campera|chaleco|rompeviento|parka)s?\\b.*")) return "Camperas";
        if (n.matches(".*\\b(camisa|camisas)\\b.*")) return "Camisas";
        if (n.matches(".*\\b(bermuda|short)s?\\b.*")) return "Bermudas";
        if (n.matches(".*\\b(pantalon|pantalones|jean|jeans|jogger|joggers|cargo)\\b.*")) return "Pantalones";
        if (n.matches(".*\\b(gorra|gorro|billetera|cinto|cinturon|media|rinonera|bolso|mochila|lente|anteojo|accesorio|piluso|bandolera)s?\\b.*")) return "Accesorios";
        return null;
    }

    /** "CHOMBA ZARA V3" → "Chomba Zara V3" (las siglas cortas como NBA o SKR quedan en mayúscula). */
    static String lindo(String s) {
        String t = s.trim().replaceAll("\\s+", " ");
        if (!t.equals(t.toUpperCase(Locale.ROOT))) return t;
        StringBuilder sb = new StringBuilder();
        for (String w : t.split(" ")) {
            if (sb.length() > 0) sb.append(' ');
            boolean sigla = w.length() <= 3 && !Set.of("DE", "DEL", "LA", "EL", "Y", "CON", "SIN", "LOS", "LAS").contains(w);
            sb.append(sigla ? w : w.charAt(0) + w.substring(1).toLowerCase(Locale.ROOT));
        }
        return sb.toString();
    }

    // ───────────────────────── Utilidades ─────────────────────────

    private static String celda(List<String> r, Integer j) {
        if (j == null || j >= r.size()) return null;
        String v = r.get(j);
        return v == null || v.isBlank() ? null : v.trim();
    }

    /** "$ 45.900", "45900", "45.900,00", "45900.5" → 45900 */
    static Long pesos(String v) {
        if (v == null) return null;
        String s = v.replace("$", "").replace(" ", "").replace(" ", "").trim();
        if (s.isEmpty() || s.equals("-")) return null;
        if (s.contains(",")) {
            s = s.substring(0, s.lastIndexOf(',')).replace(".", "");
        } else if (s.matches("\\d{1,3}(\\.\\d{3})+")) {
            s = s.replace(".", "");
        }
        return Math.round(Double.parseDouble(s));
    }

    private Categoria buscarCategoria(List<Categoria> cats, String texto) {
        String t = normalizar(texto);
        for (Categoria c : cats) {
            String n = normalizar(c.getNombre());
            if (n.equals(t) || c.getSlug().equals(Slugs.de(texto)) || n.equals(t + "s") || n.equals(t + "es") || t.equals(n + "s")) return c;
        }
        return null;
    }

    private String slugUnico(String nombre) {
        String base = Slugs.de(nombre);
        String slug = base;
        int i = 2;
        while (productos.existsBySlug(slug)) slug = base + "-" + i++;
        return slug;
    }

    private static String clave(String s) {
        return Slugs.de(s);
    }

    private static String normalizar(String s) {
        if (s == null) return "";
        return Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT).trim();
    }

    private static String capitalizar(String s) {
        return s.isEmpty() ? s : Character.toUpperCase(s.charAt(0)) + s.substring(1);
    }

    /** Hex y familia a partir del nombre del color ("Gris melange" → gris). */
    private static String[] adivinarColor(String nombre) {
        String n = normalizar(nombre);
        String[][] mapa = {
                {"negro", "#1B1A19", "negro"}, {"black", "#1B1A19", "negro"},
                {"blanco", "#F3F2EE", "blanco"}, {"hueso", "#EDE6D6", "blanco"}, {"white", "#F3F2EE", "blanco"},
                {"gris", "#A9ADB2", "gris"}, {"melange", "#A9ADB2", "gris"}, {"plomo", "#6E7277", "gris"}, {"grafito", "#4A4D52", "gris"},
                {"beige", "#CDBBA2", "beige"}, {"arena", "#D2C1A5", "beige"}, {"crema", "#E9DEC8", "beige"}, {"natural", "#E3D7C1", "beige"}, {"camel", "#B07A4B", "beige"}, {"kaki", "#B8A57E", "beige"}, {"khaki", "#B8A57E", "beige"},
                {"marron", "#5A3C33", "cafe"}, {"cafe", "#5A3C33", "cafe"}, {"chocolate", "#4A2E24", "cafe"}, {"suela", "#8A5A3B", "cafe"}, {"habano", "#7A4E2D", "cafe"},
                {"celeste", "#8FB3D9", "azul"}, {"azul", "#3D63B8", "azul"}, {"marino", "#1F2A44", "azul"}, {"denim", "#4A6A94", "azul"}, {"jean", "#4A6A94", "azul"},
                {"verde", "#4C5A3A", "verde"}, {"oliva", "#6B6B3A", "verde"}, {"militar", "#4F5B3A", "verde"},
                {"rojo", "#C8282D", "rojo"}, {"bordo", "#6D1F2A", "rojo"}, {"rosa", "#E4A9B5", "rojo"}, {"fucsia", "#C2307A", "rojo"}, {"naranja", "#E07A2E", "rojo"},
        };
        for (String[] m : mapa) if (n.contains(m[0])) return new String[]{m[1], m[2]};
        return new String[]{"#888888", "gris"};
    }
}
