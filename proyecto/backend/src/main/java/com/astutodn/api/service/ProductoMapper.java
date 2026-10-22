package com.astutodn.api.service;

import com.astutodn.api.domain.Foto;
import com.astutodn.api.domain.Producto;
import com.astutodn.api.domain.ProductoColor;
import com.astutodn.api.dto.Dtos.*;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
public class ProductoMapper {
    /** Días que un ingreso lleva la etiqueta "Nuevo". */
    public static final int DIAS_NUEVO = 15;
    /** Con esta cantidad o menos se muestra "Últimas unidades". */
    public static final int STOCK_BAJO = 3;

    public ProductoDto aDto(Producto p) {
        List<String> talles = p.getCategoria().listaTalles();
        List<ColorDto> colores = p.getColores().stream().map(c -> color(c, talles)).toList();
        int total = colores.stream().mapToInt(ColorDto::stockTotal).sum();
        int descuento = p.getPrecioOferta() == null ? 0
                : (int) Math.round((1 - (double) p.getPrecioOferta() / p.getPrecio()) * 100);
        boolean nuevo = ChronoUnit.DAYS.between(p.getFechaIngreso(), LocalDate.now()) <= DIAS_NUEVO;
        List<String> detalles = p.getDetalles() == null || p.getDetalles().isBlank() ? List.of()
                : Arrays.stream(p.getDetalles().split("\\R")).map(String::trim).filter(s -> !s.isEmpty()).toList();
        return new ProductoDto(p.getId(), p.getNombre(), p.getSlug(),
                p.getCategoria().getNombre(), p.getCategoria().getSlug(), p.getCategoria().getId(), talles,
                p.getDescripcion(), detalles,
                p.getPrecio(), p.getPrecioOferta(), descuento,
                p.isDestacado(), p.isVisible(), nuevo,
                p.getFechaIngreso(), total, estado(total), colores);
    }

    public static String estado(int total) {
        if (total <= 0) return "AGOTADO";
        if (total <= STOCK_BAJO) return "ULTIMAS";
        return "DISPONIBLE";
    }

    private ColorDto color(ProductoColor c, List<String> talles) {
        Map<String, Integer> stock = new LinkedHashMap<>();
        for (String t : talles) stock.put(t, c.stockDe(t));
        int total = stock.values().stream().mapToInt(Integer::intValue).sum();
        List<FotoDto> fotos = c.getFotos().stream().map(this::foto).toList();
        return new ColorDto(c.getId(), c.getNombre(), c.getHex(), c.getFamilia(), fotos, stock, total);
    }

    public FotoDto foto(Foto f) {
        return new FotoDto(f.getId(), "/api/fotos/" + f.getId(), f.getEncuadre(), f.getAncho(), f.getAlto());
    }
}
