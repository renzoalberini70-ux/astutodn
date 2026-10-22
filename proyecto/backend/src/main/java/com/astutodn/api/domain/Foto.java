package com.astutodn.api.domain;

import jakarta.persistence.*;

/**
 * Metadatos de una foto. Los bytes viven en la columna fotos.datos y se leen/escriben
 * con JDBC (FotoService) para no cargarlos cada vez que se lista el catálogo.
 */
@Entity
@Table(name = "fotos")
public class Foto {
    @Id
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "color_id", insertable = false, updatable = false)
    private ProductoColor color;

    @Column(name = "content_type", insertable = false, updatable = false)
    private String contentType;

    @Column(insertable = false, updatable = false)
    private Integer ancho;

    @Column(insertable = false, updatable = false)
    private Integer alto;

    @Column(insertable = false, updatable = false)
    private int bytes;

    @Column(insertable = false, updatable = false)
    private String encuadre;

    @Column(insertable = false, updatable = false)
    private int orden;

    public Long getId() { return id; }
    public ProductoColor getColor() { return color; }
    public String getContentType() { return contentType; }
    public Integer getAncho() { return ancho; }
    public Integer getAlto() { return alto; }
    public int getBytes() { return bytes; }
    public String getEncuadre() { return encuadre; }
    public int getOrden() { return orden; }
}
