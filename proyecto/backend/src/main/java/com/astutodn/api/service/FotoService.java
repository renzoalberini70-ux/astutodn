package com.astutodn.api.service;

import com.astutodn.api.config.AppProperties;
import com.astutodn.api.dto.Dtos.FotoDto;
import com.astutodn.api.repo.ProductoColorRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;

/**
 * Guarda las fotos dentro de PostgreSQL (columna bytea). Al subir, se reescala a un lado
 * máximo configurable y se guarda como JPEG de alta calidad.
 */
@Service
public class FotoService {
    private static final Set<String> TIPOS = Set.of("image/jpeg", "image/png", "image/webp");

    private final JdbcTemplate jdbc;
    private final ProductoColorRepository colores;
    private final AppProperties props;

    public FotoService(JdbcTemplate jdbc, ProductoColorRepository colores, AppProperties props) {
        this.jdbc = jdbc;
        this.colores = colores;
        this.props = props;
    }

    public record Archivo(byte[] datos, String contentType) {}

    @Transactional
    public List<FotoDto> subir(Long colorId, List<MultipartFile> archivos) {
        if (!colores.existsById(colorId)) throw new NoEncontradoException("No existe ese color");
        if (archivos == null || archivos.isEmpty()) throw new ReglaNegocioException("No llegó ninguna foto");
        List<FotoDto> creadas = new ArrayList<>();
        for (MultipartFile f : archivos) {
            String tipo = f.getContentType() == null ? "" : f.getContentType().toLowerCase();
            if (!TIPOS.contains(tipo)) throw new ReglaNegocioException("Formato no soportado: usá JPG, PNG o WebP");
            try {
                creadas.add(guardar(colorId, f.getBytes(), "50% 35%"));
            } catch (IOException e) {
                throw new ReglaNegocioException("No se pudo leer la foto " + f.getOriginalFilename());
            }
        }
        return creadas;
    }

    /** Procesa y guarda una imagen. También lo usa el cargador del catálogo de ejemplo. */
    @Transactional
    public FotoDto guardar(Long colorId, byte[] original, String encuadre) throws IOException {
        BufferedImage img = ImageIO.read(new ByteArrayInputStream(original));
        if (img == null) throw new ReglaNegocioException("El archivo no es una imagen válida");
        BufferedImage lista = reescalar(aRgb(img), props.fotos().ladoMaximo());
        byte[] jpeg = aJpeg(lista, props.fotos().calidadJpeg());

        Integer orden = jdbc.queryForObject("SELECT COALESCE(MAX(orden) + 1, 0) FROM fotos WHERE color_id = ?", Integer.class, colorId);
        Long id = jdbc.queryForObject(
                "INSERT INTO fotos (color_id, datos, content_type, ancho, alto, bytes, encuadre, orden) " +
                "VALUES (?, ?, 'image/jpeg', ?, ?, ?, ?, ?) RETURNING id",
                Long.class, colorId, jpeg, lista.getWidth(), lista.getHeight(), jpeg.length, encuadre, orden);
        return new FotoDto(id, "/api/fotos/" + id, encuadre, lista.getWidth(), lista.getHeight());
    }

    @Transactional(readOnly = true)
    public Optional<Archivo> leer(Long id) {
        return jdbc.query("SELECT datos, content_type FROM fotos WHERE id = ?",
                rs -> rs.next() ? Optional.of(new Archivo(rs.getBytes(1), rs.getString(2))) : Optional.empty(), id);
    }

    /** Tamaños de miniatura permitidos (ancho en px). El catálogo pide la chica: carga y dibuja mucho más rápido. */
    private static final int[] ANCHOS = {480, 800, 1080};
    private final java.util.Map<String, Archivo> miniaturas = java.util.Collections.synchronizedMap(
            new java.util.LinkedHashMap<>(256, 0.75f, true) {
                @Override protected boolean removeEldestEntry(java.util.Map.Entry<String, Archivo> e) { return size() > 350; }
            });

    /** Foto reescalada al ancho pedido (480 u 800); se guarda en memoria para no recalcularla. */
    public Optional<Archivo> leer(Long id, Integer ancho) {
        if (ancho == null) return leer(id);
        int w = ANCHOS[ANCHOS.length - 1];
        for (int a : ANCHOS) if (ancho <= a) { w = a; break; }
        String clave = id + "@" + w;
        Archivo hecho = miniaturas.get(clave);
        if (hecho != null) return Optional.of(hecho);
        Optional<Archivo> original = leer(id);
        if (original.isEmpty()) return original;
        try {
            BufferedImage img = ImageIO.read(new ByteArrayInputStream(original.get().datos()));
            if (img == null || img.getWidth() <= w) return original;
            int ladoMax = (int) Math.round((double) w * Math.max(img.getWidth(), img.getHeight()) / img.getWidth());
            Archivo chico = new Archivo(aJpeg(reescalar(aRgb(img), ladoMax), 0.9f), "image/jpeg");
            miniaturas.put(clave, chico);
            return Optional.of(chico);
        } catch (IOException e) {
            return original;
        }
    }

    @Transactional
    public void eliminar(Long id) {
        if (jdbc.update("DELETE FROM fotos WHERE id = ?", id) == 0) throw new NoEncontradoException("No existe esa foto");
    }

    /** Reordena las fotos de un color; la primera es la que se ve en el catálogo. */
    @Transactional
    public void ordenar(Long colorId, List<Long> ids) {
        for (int i = 0; i < ids.size(); i++) {
            jdbc.update("UPDATE fotos SET orden = ? WHERE id = ? AND color_id = ?", i, ids.get(i), colorId);
        }
    }

    @Transactional
    public void encuadre(Long id, String encuadre) {
        if (jdbc.update("UPDATE fotos SET encuadre = ? WHERE id = ?", encuadre, id) == 0)
            throw new NoEncontradoException("No existe esa foto");
    }

    private static BufferedImage aRgb(BufferedImage src) {
        if (src.getType() == BufferedImage.TYPE_INT_RGB) return src;
        BufferedImage out = new BufferedImage(src.getWidth(), src.getHeight(), BufferedImage.TYPE_INT_RGB);
        Graphics2D g = out.createGraphics();
        g.setColor(Color.WHITE);
        g.fillRect(0, 0, src.getWidth(), src.getHeight());
        g.drawImage(src, 0, 0, null);
        g.dispose();
        return out;
    }

    private static BufferedImage reescalar(BufferedImage src, int ladoMax) {
        int w = src.getWidth(), h = src.getHeight();
        double escala = Math.min(1.0, (double) ladoMax / Math.max(w, h));
        if (escala >= 1.0) return src;
        int nw = (int) Math.round(w * escala), nh = (int) Math.round(h * escala);
        // Reducción en pasos de a la mitad para mantener nitidez
        BufferedImage actual = src;
        while (actual.getWidth() / 2 >= nw) {
            actual = dibujar(actual, actual.getWidth() / 2, actual.getHeight() / 2);
        }
        return dibujar(actual, nw, nh);
    }

    private static BufferedImage dibujar(BufferedImage src, int w, int h) {
        BufferedImage out = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = out.createGraphics();
        g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
        g.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
        g.setRenderingHint(RenderingHints.KEY_ANTIALIASING, RenderingHints.VALUE_ANTIALIAS_ON);
        g.drawImage(src, 0, 0, w, h, null);
        g.dispose();
        return out;
    }

    private static byte[] aJpeg(BufferedImage img, float calidad) throws IOException {
        ImageWriter writer = ImageIO.getImageWritersByFormatName("jpeg").next();
        ImageWriteParam param = writer.getDefaultWriteParam();
        param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
        param.setCompressionQuality(calidad);
        ByteArrayOutputStream baos = new ByteArrayOutputStream();
        try (ImageOutputStream ios = ImageIO.createImageOutputStream(baos)) {
            writer.setOutput(ios);
            writer.write(null, new IIOImage(img, null, null), param);
        } finally {
            writer.dispose();
        }
        return baos.toByteArray();
    }
}
