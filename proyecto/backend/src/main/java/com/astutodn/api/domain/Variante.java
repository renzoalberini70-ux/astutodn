package com.astutodn.api.domain;

import jakarta.persistence.*;

@Entity
@Table(name = "variantes")
public class Variante {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "color_id")
    private ProductoColor color;

    @Column(nullable = false)
    private String talle;

    private int stock;

    public Long getId() { return id; }
    public ProductoColor getColor() { return color; }
    public void setColor(ProductoColor color) { this.color = color; }
    public String getTalle() { return talle; }
    public void setTalle(String talle) { this.talle = talle; }
    public int getStock() { return stock; }
    public void setStock(int stock) { this.stock = stock; }
}
