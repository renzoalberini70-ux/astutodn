package com.astutodn.api.web;

import com.astutodn.api.dto.Dtos.*;
import com.astutodn.api.service.FotoService;
import com.astutodn.api.service.ProductoService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final ProductoService productos;
    private final FotoService fotos;

    public AdminController(ProductoService productos, FotoService fotos) {
        this.productos = productos;
        this.fotos = fotos;
    }

    @GetMapping("/resumen")
    public ResumenDto resumen() {
        return productos.resumen();
    }

    @GetMapping("/categorias")
    public List<CategoriaDto> categorias() {
        return productos.categorias();
    }

    @GetMapping("/productos")
    public List<ProductoDto> listar() {
        return productos.listarAdmin();
    }

    @GetMapping("/productos/{id}")
    public ProductoDto obtener(@PathVariable Long id) {
        return productos.obtener(id);
    }

    @PostMapping("/productos")
    @ResponseStatus(HttpStatus.CREATED)
    public ProductoDto crear(@Valid @RequestBody ProductoRequest req) {
        return productos.crear(req);
    }

    @PutMapping("/productos/{id}")
    public ProductoDto actualizar(@PathVariable Long id, @Valid @RequestBody ProductoRequest req) {
        return productos.actualizar(id, req);
    }

    @PatchMapping("/productos/{id}/visible")
    public ProductoDto visible(@PathVariable Long id, @RequestBody VisibleRequest req) {
        return productos.cambiarVisible(id, req.visible());
    }

    @DeleteMapping("/productos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Long id) {
        productos.eliminar(id);
    }

    /** Ajuste rápido de stock de un color: {"stock": {"S": 2, "M": 5}} */
    @PutMapping("/colores/{colorId}/stock")
    public ProductoDto stock(@PathVariable Long colorId, @Valid @RequestBody StockRequest req) {
        return productos.fijarStock(colorId, req.stock());
    }

    @PostMapping(value = "/colores/{colorId}/fotos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public List<FotoDto> subirFotos(@PathVariable Long colorId, @RequestParam("archivos") List<MultipartFile> archivos) {
        return fotos.subir(colorId, archivos);
    }

    @PutMapping("/colores/{colorId}/fotos/orden")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void ordenarFotos(@PathVariable Long colorId, @Valid @RequestBody OrdenFotosRequest req) {
        fotos.ordenar(colorId, req.ids());
    }

    @PatchMapping("/fotos/{id}/encuadre")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void encuadre(@PathVariable Long id, @Valid @RequestBody EncuadreRequest req) {
        fotos.encuadre(id, req.encuadre());
    }

    @DeleteMapping("/fotos/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminarFoto(@PathVariable Long id) {
        fotos.eliminar(id);
    }
}
