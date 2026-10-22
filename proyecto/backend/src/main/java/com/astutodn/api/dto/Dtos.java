package com.astutodn.api.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** Objetos que viajan por la API (JSON). */
public final class Dtos {
    private Dtos() {}

    public record CategoriaDto(Long id, String nombre, String slug, List<String> talles, long cantidad) {}

    public record FotoDto(Long id, String url, String encuadre, Integer ancho, Integer alto) {}

    public record ColorDto(Long id, String nombre, String hex, String familia,
                           List<FotoDto> fotos, Map<String, Integer> stock, int stockTotal) {}

    public record ProductoDto(Long id, String nombre, String slug,
                              String categoria, String categoriaSlug, Long categoriaId, List<String> talles,
                              String descripcion, List<String> detalles,
                              long precio, Long precioOferta, int descuento,
                              boolean destacado, boolean visible, boolean nuevo,
                              LocalDate fechaIngreso, int stockTotal, String estadoStock,
                              List<ColorDto> colores) {}

    public record ProductoRequest(
            @NotBlank(message = "Poné un nombre") @Size(max = 120) String nombre,
            @NotNull(message = "Elegí una categoría") Long categoriaId,
            @Size(max = 2000) String descripcion,
            List<@Size(max = 160) String> detalles,
            @Positive(message = "El precio tiene que ser mayor a 0") long precio,
            @Positive(message = "La oferta tiene que ser mayor a 0") Long precioOferta,
            boolean destacado,
            boolean visible,
            LocalDate fechaIngreso,
            @NotEmpty(message = "Agregá al menos un color") List<@Valid ColorRequest> colores) {}

    public record ColorRequest(
            Long id,
            @NotBlank(message = "Cada color necesita un nombre") @Size(max = 40) String nombre,
            @Pattern(regexp = "^#[0-9A-Fa-f]{6}$", message = "Color inválido") String hex,
            @NotBlank String familia,
            Map<String, @Min(0) @Max(9999) Integer> stock) {}

    public record StockRequest(@NotNull Map<String, @Min(0) @Max(9999) Integer> stock) {}

    public record VisibleRequest(boolean visible) {}

    public record OrdenFotosRequest(@NotEmpty List<Long> ids) {}

    public record EncuadreRequest(@Pattern(regexp = "^\\d{1,3}% \\d{1,3}%$") String encuadre) {}

    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {}

    public record LoginResponse(String token, String nombre, String email, long expiraEn) {}

    public record ResumenDto(long productos, long visibles, long unidades, long sinStock, long stockBajo,
                             List<ProductoDto> stockBajoLista) {}

    public record ErrorDto(String mensaje, Map<String, String> campos) {}
}
