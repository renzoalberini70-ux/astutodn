package com.astutodn.api.web;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

/** Secciones visibles de la tienda y banner "Remera + bermuda", manejados desde el panel. */
@RestController
@RequestMapping("/api")
public class AjustesController {

    public record Ajustes(List<String> categoriasOcultas, boolean bannerCombo) {}
    public record CategoriaVisible(String slug, String nombre, boolean visible) {}
    public record AjustesAdmin(List<CategoriaVisible> categorias, boolean bannerCombo) {}

    private final JdbcTemplate jdbc;

    public AjustesController(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    private String valor(String clave, String porDefecto) {
        List<String> v = jdbc.query("SELECT valor FROM ajustes WHERE clave = ?", (rs, i) -> rs.getString(1), clave);
        return v.isEmpty() ? porDefecto : v.get(0);
    }

    private List<String> ocultas() {
        return Arrays.stream(valor("categorias_ocultas", "").split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
    }

    @GetMapping("/ajustes")
    public Ajustes publicos() {
        return new Ajustes(ocultas(), Boolean.parseBoolean(valor("banner_combo", "true")));
    }

    @GetMapping("/admin/ajustes")
    public AjustesAdmin admin() {
        List<String> oc = ocultas();
        List<CategoriaVisible> cats = jdbc.query("SELECT slug, nombre FROM categorias ORDER BY orden, nombre",
                (rs, i) -> new CategoriaVisible(rs.getString(1), rs.getString(2), !oc.contains(rs.getString(1))));
        return new AjustesAdmin(cats, Boolean.parseBoolean(valor("banner_combo", "true")));
    }

    @PutMapping("/admin/ajustes")
    @Transactional
    public AjustesAdmin guardar(@RequestBody Ajustes a) {
        guardar("categorias_ocultas", a.categoriasOcultas() == null ? "" : a.categoriasOcultas().stream()
                .map(String::trim).filter(s -> s.matches("[a-z0-9-]{1,60}")).distinct().collect(Collectors.joining(",")));
        guardar("banner_combo", String.valueOf(a.bannerCombo()));
        return admin();
    }

    private void guardar(String clave, String valor) {
        if (jdbc.update("UPDATE ajustes SET valor = ? WHERE clave = ?", valor, clave) == 0)
            jdbc.update("INSERT INTO ajustes (clave, valor) VALUES (?, ?)", clave, valor);
    }
}
