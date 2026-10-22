package com.astutodn.api.web;

import com.astutodn.api.dto.Dtos.CategoriaDto;
import com.astutodn.api.dto.Dtos.ProductoDto;
import com.astutodn.api.service.FotoService;
import com.astutodn.api.service.ProductoService;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.List;

@RestController
@RequestMapping("/api")
public class PublicoController {
    private final ProductoService productos;
    private final FotoService fotos;

    public PublicoController(ProductoService productos, FotoService fotos) {
        this.productos = productos;
        this.fotos = fotos;
    }

    @GetMapping("/categorias")
    public List<CategoriaDto> categorias() {
        return productos.categorias();
    }

    /** Catálogo con filtros: /api/productos?categoria=buzos&q=negro&talle=M&familia=negro&precioMax=60000&oferta=true&orden=precio_asc */
    @GetMapping("/productos")
    public List<ProductoDto> catalogo(@RequestParam(required = false) String categoria,
                                      @RequestParam(required = false) String q,
                                      @RequestParam(required = false, name = "talle") List<String> talles,
                                      @RequestParam(required = false, name = "familia") List<String> familias,
                                      @RequestParam(required = false) Long precioMax,
                                      @RequestParam(defaultValue = "false") boolean oferta,
                                      @RequestParam(defaultValue = "nuevo") String orden) {
        return productos.catalogo(new ProductoService.Filtros(categoria, q, talles, familias, precioMax, oferta, orden));
    }

    @GetMapping("/productos/novedades")
    public List<ProductoDto> novedades(@RequestParam(defaultValue = "8") int limite) {
        return productos.novedades(limite);
    }

    @GetMapping("/productos/{slug}")
    public ProductoDto detalle(@PathVariable String slug) {
        return productos.detallePublico(slug);
    }

    /** Sirve la foto guardada en la base. El id nunca cambia de contenido, así que se cachea por un año. */
    @GetMapping("/fotos/{id}")
    public ResponseEntity<byte[]> foto(@PathVariable Long id, @RequestParam(required = false) Integer w) {
        return fotos.leer(id, w)
                .map(a -> ResponseEntity.ok()
                        .contentType(MediaType.parseMediaType(a.contentType()))
                        .cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
                        .eTag("foto-" + id + (w == null ? "" : "-" + w))
                        .body(a.datos()))
                .orElse(ResponseEntity.notFound().build());
    }
}
