package com.astutodn.api.seed;

import com.astutodn.api.config.AppProperties;
import com.astutodn.api.domain.Categoria;
import com.astutodn.api.dto.Dtos.ColorDto;
import com.astutodn.api.dto.Dtos.ColorRequest;
import com.astutodn.api.dto.Dtos.ProductoDto;
import com.astutodn.api.dto.Dtos.ProductoRequest;
import com.astutodn.api.repo.CategoriaRepository;
import com.astutodn.api.repo.ProductoRepository;
import com.astutodn.api.service.FotoService;
import com.astutodn.api.service.ProductoService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * La primera vez que arranca con la base vacía, carga el catálogo de ejemplo de
 * seed/productos.json con sus fotos de seed/img. Desactivar con SEED_ENABLED=false.
 */
@Component
@Order(2)
public class CatalogoEjemploSeeder implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(CatalogoEjemploSeeder.class);

    private final AppProperties props;
    private final ProductoRepository productos;
    private final CategoriaRepository categorias;
    private final ProductoService servicio;
    private final FotoService fotos;
    private final ObjectMapper json;

    public CatalogoEjemploSeeder(AppProperties props, ProductoRepository productos, CategoriaRepository categorias,
                                 ProductoService servicio, FotoService fotos, ObjectMapper json) {
        this.props = props;
        this.productos = productos;
        this.categorias = categorias;
        this.servicio = servicio;
        this.fotos = fotos;
        this.json = json;
    }

    record FotoSeed(String archivo, String encuadre) {}
    record ColorSeed(String nombre, String hex, String familia, List<FotoSeed> fotos, Map<String, Integer> stock) {}
    record ProductoSeed(String nombre, String categoria, long precio, Long precioOferta, String fecha,
                        boolean destacado, String descripcion, List<String> detalles, List<ColorSeed> colores) {}

    @Override
    public void run(String... args) throws Exception {
        if (!props.seed().enabled() || productos.count() > 0) return;
        Path dir = Path.of(props.seed().dir());
        Path archivo = dir.resolve("productos.json");
        if (!Files.exists(archivo)) {
            log.info("No hay catálogo de ejemplo en {}", archivo.toAbsolutePath());
            return;
        }
        ProductoSeed[] lista = json.readValue(archivo.toFile(), ProductoSeed[].class);
        int n = 0;
        for (ProductoSeed s : lista) {
            Categoria cat = categorias.findByNombreIgnoreCase(s.categoria())
                    .orElseThrow(() -> new IllegalStateException("Categoría desconocida: " + s.categoria()));
            List<ColorRequest> colores = s.colores().stream()
                    .map(c -> new ColorRequest(null, c.nombre(), c.hex(), c.familia(), c.stock())).toList();
            ProductoDto creado = servicio.crear(new ProductoRequest(s.nombre(), cat.getId(), s.descripcion(), s.detalles(),
                    s.precio(), s.precioOferta(), s.destacado(), true, LocalDate.parse(s.fecha()), colores));
            for (int i = 0; i < s.colores().size(); i++) {
                ColorDto color = creado.colores().get(i);
                for (FotoSeed f : s.colores().get(i).fotos()) {
                    Path img = dir.resolve("img").resolve(f.archivo());
                    if (Files.exists(img)) fotos.guardar(color.id(), Files.readAllBytes(img), f.encuadre());
                    else log.warn("Falta la foto {}", img);
                }
            }
            n++;
        }
        log.info("Catálogo de ejemplo cargado: {} productos", n);
    }
}
