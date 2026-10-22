package com.astutodn.api.web;

import com.astutodn.api.service.NoEncontradoException;
import com.astutodn.api.service.ReglaNegocioException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Locale;

/** Botón de arrepentimiento: el cliente pide revocar la compra y recibe al instante un código de identificación. */
@RestController
@RequestMapping("/api")
public class ArrepentimientoController {

    public record SolicitudRequest(
            @NotBlank(message = "Poné tu nombre y apellido") @Size(max = 120) String nombre,
            @NotBlank(message = "Poné tu DNI") @Size(max = 20) String dni,
            @NotBlank(message = "Poné un teléfono o WhatsApp") @Size(max = 40) String telefono,
            @Email(message = "Revisá el email") @Size(max = 160) String email,
            @Size(max = 40) String pedido,
            @Size(max = 1000) String motivo) {}

    public record SolicitudCreada(String codigo, OffsetDateTime creadoEn, boolean pedidoEncontrado) {}

    public record Solicitud(Long id, String codigo, String nombre, String dni, String telefono, String email, String pedido,
                            Long pedidoId, String motivo, String estado, OffsetDateTime creadoEn, OffsetDateTime atendidoEn) {}

    public record EstadoRequest(@NotBlank @Pattern(regexp = "NUEVO|EN_CURSO|RESUELTO") String estado) {}

    private static final String ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();
    private final JdbcTemplate jdbc;

    public ArrepentimientoController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @PostMapping("/arrepentimiento")
    public SolicitudCreada crear(@Valid @RequestBody SolicitudRequest req) {
        String tel = req.telefono().replaceAll("[^0-9+]", "");
        if (tel.replace("+", "").length() < 6) throw new ReglaNegocioException("Poné un teléfono o WhatsApp válido");
        String dni = req.dni().replaceAll("\\D", "");
        if (dni.length() < 7) throw new ReglaNegocioException("Revisá el DNI");
        String pedido = limpio(req.pedido());
        Long pedidoId = null;
        if (pedido != null) {
            pedido = pedido.toUpperCase(Locale.ROOT);
            List<Long> ids = jdbc.query("SELECT id FROM pedidos WHERE codigo = ?", (rs, i) -> rs.getLong(1), pedido);
            if (!ids.isEmpty()) pedidoId = ids.get(0);
        }
        String codigo = nuevoCodigo();
        OffsetDateTime creado = jdbc.queryForObject("""
                INSERT INTO arrepentimientos (codigo, nombre, dni, telefono, email, pedido, pedido_id, motivo)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING creado_en""", OffsetDateTime.class,
                codigo, req.nombre().trim(), dni, req.telefono().trim(), limpio(req.email()), pedido, pedidoId, limpio(req.motivo()));
        return new SolicitudCreada(codigo, creado, pedidoId != null);
    }

    @GetMapping("/admin/arrepentimientos")
    public List<Solicitud> listar() {
        return jdbc.query("SELECT * FROM arrepentimientos ORDER BY creado_en DESC LIMIT 300", (rs, i) -> new Solicitud(
                rs.getLong("id"), rs.getString("codigo"), rs.getString("nombre"), rs.getString("dni"), rs.getString("telefono"),
                rs.getString("email"), rs.getString("pedido"), (Long) rs.getObject("pedido_id"), rs.getString("motivo"),
                rs.getString("estado"), rs.getObject("creado_en", OffsetDateTime.class), rs.getObject("atendido_en", OffsetDateTime.class)));
    }

    @PatchMapping("/admin/arrepentimientos/{id}")
    public void estado(@PathVariable Long id, @Valid @RequestBody EstadoRequest req) {
        int n = jdbc.update("UPDATE arrepentimientos SET estado = ?, atendido_en = CASE WHEN ? = 'NUEVO' THEN NULL ELSE COALESCE(atendido_en, NOW()) END WHERE id = ?",
                req.estado(), req.estado(), id);
        if (n == 0) throw new NoEncontradoException("No existe esa solicitud");
    }

    private static String limpio(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private String nuevoCodigo() {
        for (int intento = 0; intento < 10; intento++) {
            StringBuilder sb = new StringBuilder("R");
            for (int i = 0; i < 7; i++) sb.append(ALFABETO.charAt(RANDOM.nextInt(ALFABETO.length())));
            String c = sb.toString();
            Integer n = jdbc.queryForObject("SELECT COUNT(*) FROM arrepentimientos WHERE codigo = ?", Integer.class, c);
            if (n == null || n == 0) return c;
        }
        throw new IllegalStateException("No se pudo generar el código");
    }
}
