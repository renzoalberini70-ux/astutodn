-- Ajustes de la tienda que se manejan desde el panel (secciones ocultas, banner combo)
CREATE TABLE ajustes (
    clave VARCHAR(60) PRIMARY KEY,
    valor VARCHAR(1000) NOT NULL
);
INSERT INTO ajustes (clave, valor) VALUES ('categorias_ocultas', ''), ('banner_combo', 'true');
