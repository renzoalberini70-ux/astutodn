package com.astutodn.api.service;

import com.astutodn.api.domain.Categoria;
import com.astutodn.api.domain.Producto;
import com.astutodn.api.domain.ProductoColor;
import com.astutodn.api.dto.Dtos.*;
import com.astutodn.api.repo.CategoriaRepository;
import com.astutodn.api.repo.ProductoColorRepository;
import com.astutodn.api.repo.ProductoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class ProductoService {
    public static final Set<String> FAMILIAS = Set.of("negro", "blanco", "gris", "beige", "cafe", "azul", "verde", "rojo");

    private final ProductoRepository productos;
    private final CategoriaRepository categorias;
    private final ProductoColorRepository colores;
    private final ProductoMapper mapper;

    public ProductoService(ProductoRepository productos, CategoriaRepository categorias,
                           ProductoColorRepository colores, ProductoMapper mapper) {
        this.productos = productos;
        this.categorias = categorias;
        this.colores = colores;
        this.mapper = mapper;
    }

    /** Filtros del catálogo público. Todos opcionales. */
    public record Filtros(String categoria, String q, List<String> talles, List<String> familias,
                          Long precioMax, boolean oferta, String orden) {}

    // ---------- Público ----------

    @Transactional(readOnly = true)
    public List<CategoriaDto> categorias() {
        Map<Long, Long> cantidades = productos.findAllByVisibleTrue().stream()
                .collect(Collectors.groupingBy(p -> p.getCategoria().getId(), Collectors.counting()));
        return categorias.findAllByOrderByOrdenAsc().stream()
                .map(c -> new CategoriaDto(c.getId(), c.getNombre(), c.getSlug(), c.listaTalles(),
                        cantidades.getOrDefault(c.getId(), 0L)))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProductoDto> catalogo(Filtros f) {
        List<String> palabras = f.q() == null ? List.of()
                : Arrays.stream(normalizar(f.q()).split("\\s+")).filter(w -> !w.isBlank())
                  .map(w -> w.endsWith("s") && w.length() > 3 ? w.substring(0, w.length() - 1) : w).toList();

        Comparator<ProductoDto> orden = switch (f.orden() == null ? "nuevo" : f.orden()) {
            case "precio_asc" -> Comparator.comparingLong(this::precioFinal);
            case "precio_desc" -> Comparator.comparingLong(this::precioFinal).reversed();
            case "destacados" -> Comparator.comparing(ProductoDto::destacado).reversed()
                    .thenComparing(ProductoDto::fechaIngreso, Comparator.reverseOrder());
            default -> Comparator.comparing(ProductoDto::fechaIngreso, Comparator.reverseOrder())
                    .thenComparing(ProductoDto::id, Comparator.reverseOrder());
        };
        // Agotados siempre al final
        Comparator<ProductoDto> agotadosAlFinal = Comparator.comparing(p -> p.stockTotal() == 0);

        return productos.findAllByVisibleTrue().stream()
                .filter(p -> !p.getColores().isEmpty())
                .map(mapper::aDto)
                .filter(p -> f.categoria() == null || f.categoria().isBlank() || p.categoriaSlug().equals(f.categoria()))
                .filter(p -> palabras.isEmpty() || coincide(p, palabras))
                .filter(p -> f.talles() == null || f.talles().isEmpty() || p.colores().stream()
                        .anyMatch(c -> f.talles().stream().anyMatch(t -> c.stock().getOrDefault(t, 0) > 0)))
                .filter(p -> f.familias() == null || f.familias().isEmpty() || p.colores().stream()
                        .anyMatch(c -> f.familias().contains(c.familia())))
                .filter(p -> f.precioMax() == null || precioFinal(p) <= f.precioMax())
                .filter(p -> !f.oferta() || (p.precioOferta() != null && p.stockTotal() > 0))
                .sorted(agotadosAlFinal.thenComparing(orden))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ProductoDto> novedades(int limite) {
        return productos.findAllByVisibleTrue().stream()
                .filter(p -> !p.getColores().isEmpty())
                .map(mapper::aDto)
                .filter(p -> p.stockTotal() > 0)
                .sorted(Comparator.comparing(ProductoDto::fechaIngreso, Comparator.reverseOrder())
                        .thenComparing(ProductoDto::id, Comparator.reverseOrder()))
                .limit(Math.max(1, Math.min(limite, 24)))
                .toList();
    }

    @Transactional(readOnly = true)
    public ProductoDto detallePublico(String slug) {
        return productos.findBySlugAndVisibleTrue(slug).map(mapper::aDto)
                .orElseThrow(() -> new NoEncontradoException("No encontramos ese producto"));
    }

    // ---------- Administración ----------

    @Transactional(readOnly = true)
    public List<ProductoDto> listarAdmin() {
        return productos.findAllByOrderByFechaIngresoDescIdDesc().stream().map(mapper::aDto).toList();
    }

    @Transactional(readOnly = true)
    public ProductoDto obtener(Long id) {
        return mapper.aDto(buscar(id));
    }

    @Transactional(readOnly = true)
    public ResumenDto resumen() {
        List<ProductoDto> todos = listarAdmin();
        long unidades = todos.stream().mapToLong(ProductoDto::stockTotal).sum();
        long sinStock = todos.stream().filter(p -> p.stockTotal() == 0).count();
        List<ProductoDto> bajos = todos.stream().filter(p -> "ULTIMAS".equals(p.estadoStock()))
                .sorted(Comparator.comparingInt(ProductoDto::stockTotal)).toList();
        return new ResumenDto(todos.size(), todos.stream().filter(ProductoDto::visible).count(),
                unidades, sinStock, bajos.size(), bajos);
    }

    @Transactional
    public ProductoDto crear(ProductoRequest req) {
        Producto p = new Producto();
        aplicar(p, req);
        p.setSlug(slugUnico(req.nombre(), null));
        return mapper.aDto(productos.save(p));
    }

    @Transactional
    public ProductoDto actualizar(Long id, ProductoRequest req) {
        Producto p = buscar(id);
        if (!p.getNombre().equals(req.nombre().trim())) p.setSlug(slugUnico(req.nombre(), p.getSlug()));
        aplicar(p, req);
        p.tocar();
        return mapper.aDto(productos.saveAndFlush(p));
    }

    @Transactional
    public ProductoDto cambiarVisible(Long id, boolean visible) {
        Producto p = buscar(id);
        p.setVisible(visible);
        p.tocar();
        return mapper.aDto(p);
    }

    @Transactional
    public ProductoDto fijarStock(Long colorId, Map<String, Integer> stock) {
        ProductoColor color = colores.findById(colorId)
                .orElseThrow(() -> new NoEncontradoException("No existe ese color"));
        Producto p = color.getProducto();
        List<String> talles = p.getCategoria().listaTalles();
        stock.forEach((talle, n) -> {
            if (!talles.contains(talle)) throw new ReglaNegocioException("El talle " + talle + " no corresponde a " + p.getCategoria().getNombre());
            color.fijarStock(talle, n == null ? 0 : n);
        });
        p.tocar();
        return mapper.aDto(p);
    }

    @Transactional
    public void eliminar(Long id) {
        productos.delete(buscar(id));
    }

    private Producto buscar(Long id) {
        return productos.findById(id).orElseThrow(() -> new NoEncontradoException("No existe el producto " + id));
    }

    private void aplicar(Producto p, ProductoRequest req) {
        Categoria cat = categorias.findById(req.categoriaId())
                .orElseThrow(() -> new ReglaNegocioException("La categoría no existe"));
        if (req.precioOferta() != null && req.precioOferta() >= req.precio())
            throw new ReglaNegocioException("El precio de oferta tiene que ser menor al precio");

        Set<String> nombres = new HashSet<>();
        for (ColorRequest c : req.colores()) {
            if (!nombres.add(c.nombre().trim().toLowerCase(Locale.ROOT)))
                throw new ReglaNegocioException("Hay dos colores con el mismo nombre: " + c.nombre());
            if (!FAMILIAS.contains(c.familia()))
                throw new ReglaNegocioException("Familia de color inválida: " + c.familia());
        }

        p.setNombre(req.nombre().trim());
        p.setCategoria(cat);
        p.setDescripcion(req.descripcion() == null ? null : req.descripcion().trim());
        p.setDetalles(req.detalles() == null ? null : String.join("\n", req.detalles().stream().map(String::trim).filter(s -> !s.isEmpty()).toList()));
        p.setPrecio(req.precio());
        p.setPrecioOferta(req.precioOferta());
        p.setDestacado(req.destacado());
        p.setVisible(req.visible());
        p.setFechaIngreso(req.fechaIngreso() == null ? LocalDate.now() : req.fechaIngreso());

        // Sincronizar colores: actualiza los existentes, crea los nuevos y borra los que no vinieron
        List<String> talles = cat.listaTalles();
        Map<Long, ProductoColor> actuales = p.getColores().stream()
                .filter(c -> c.getId() != null).collect(Collectors.toMap(ProductoColor::getId, c -> c));
        Set<Long> recibidos = req.colores().stream().map(ColorRequest::id).filter(Objects::nonNull).collect(Collectors.toSet());
        boolean quitados = p.getColores().removeIf(c -> c.getId() != null && !recibidos.contains(c.getId()));
        // Borrar primero los colores quitados, por si se vuelve a cargar uno con el mismo nombre
        if (quitados && p.getId() != null) productos.flush();

        int orden = 0;
        for (ColorRequest cr : req.colores()) {
            ProductoColor c = cr.id() != null ? actuales.get(cr.id()) : null;
            if (cr.id() != null && c == null) throw new ReglaNegocioException("El color " + cr.id() + " no pertenece a este producto");
            if (c == null) {
                c = new ProductoColor();
                c.setProducto(p);
                p.getColores().add(c);
            }
            c.setNombre(cr.nombre().trim());
            c.setHex(cr.hex() == null ? "#888888" : cr.hex().toUpperCase(Locale.ROOT));
            c.setFamilia(cr.familia());
            c.setOrden(orden++);
            // Los talles que no corresponden a la categoría (ej. si cambió de Remeras a Pantalones) se descartan
            c.getVariantes().removeIf(v -> !talles.contains(v.getTalle()));
            Map<String, Integer> stock = cr.stock() == null ? Map.of() : cr.stock();
            for (String t : talles) c.fijarStock(t, stock.getOrDefault(t, c.stockDe(t)));
        }
    }

    private String slugUnico(String nombre, String actual) {
        String base = Slugs.de(nombre);
        String slug = base;
        int i = 2;
        while (!slug.equals(actual) && productos.existsBySlug(slug)) slug = base + "-" + i++;
        return slug;
    }

    private long precioFinal(ProductoDto p) {
        return p.precioOferta() != null ? p.precioOferta() : p.precio();
    }

    private boolean coincide(ProductoDto p, List<String> palabras) {
        String texto = normalizar(String.join(" ", p.nombre(), p.categoria(),
                p.descripcion() == null ? "" : p.descripcion(),
                p.colores().stream().map(ColorDto::nombre).collect(Collectors.joining(" "))));
        return palabras.stream().allMatch(texto::contains);
    }

    private static String normalizar(String s) {
        return Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT);
    }
}
