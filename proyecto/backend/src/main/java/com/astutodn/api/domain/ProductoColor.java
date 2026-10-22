package com.astutodn.api.domain;

import jakarta.persistence.*;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "producto_colores")
public class ProductoColor {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "producto_id")
    private Producto producto;

    @Column(nullable = false)
    private String nombre;

    @Column(nullable = false, length = 7)
    private String hex;

    @Column(nullable = false)
    private String familia;

    private int orden;

    @OneToMany(mappedBy = "color", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Variante> variantes = new ArrayList<>();

    /** Solo lectura: las fotos se insertan con JDBC (los bytes van en la columna datos). */
    @OneToMany(mappedBy = "color")
    @OrderBy("orden ASC, id ASC")
    private List<Foto> fotos = new ArrayList<>();

    public Long getId() { return id; }
    public Producto getProducto() { return producto; }
    public void setProducto(Producto producto) { this.producto = producto; }
    public String getNombre() { return nombre; }
    public void setNombre(String nombre) { this.nombre = nombre; }
    public String getHex() { return hex; }
    public void setHex(String hex) { this.hex = hex; }
    public String getFamilia() { return familia; }
    public void setFamilia(String familia) { this.familia = familia; }
    public int getOrden() { return orden; }
    public void setOrden(int orden) { this.orden = orden; }
    public List<Variante> getVariantes() { return variantes; }
    public List<Foto> getFotos() { return fotos; }

    public int stockTotal() {
        return variantes.stream().mapToInt(Variante::getStock).sum();
    }

    public int stockDe(String talle) {
        return variantes.stream().filter(v -> v.getTalle().equals(talle)).mapToInt(Variante::getStock).findFirst().orElse(0);
    }

    public void fijarStock(String talle, int stock) {
        Variante v = variantes.stream().filter(x -> x.getTalle().equals(talle)).findFirst().orElse(null);
        if (v == null) {
            v = new Variante();
            v.setColor(this);
            v.setTalle(talle);
            variantes.add(v);
        }
        v.setStock(Math.max(0, stock));
    }
}
