package com.astutodn.api.web;

import com.astutodn.api.service.ImportacionService;
import com.astutodn.api.service.ReglaNegocioException;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;

/** Carga masiva de stock desde Excel o CSV (solo panel). */
@RestController
@RequestMapping("/api/admin/importar")
public class ImportacionController {
    private final ImportacionService importacion;

    public ImportacionController(ImportacionService importacion) {
        this.importacion = importacion;
    }

    /** confirmar=false → vista previa (no guarda nada). confirmar=true → aplica las filas sin error. */
    @PostMapping
    public ImportacionService.Resultado importar(@RequestParam("archivo") MultipartFile archivo,
                                                 @RequestParam(defaultValue = "SUMAR") String modo,
                                                 @RequestParam(defaultValue = "false") boolean confirmar) throws IOException {
        if (archivo == null || archivo.isEmpty()) throw new ReglaNegocioException("Elegí un archivo");
        try (InputStream in = archivo.getInputStream()) {
            return importacion.importar(archivo.getOriginalFilename(), in, modo, confirmar);
        }
    }

    @GetMapping("/plantilla")
    public ResponseEntity<byte[]> plantilla() throws IOException {
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename("planilla-stock-astutodn.xlsx").build().toString())
                .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                .body(importacion.plantilla());
    }
}
