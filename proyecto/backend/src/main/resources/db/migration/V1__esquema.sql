-- ASTUTODN · esquema inicial

CREATE TABLE categorias (
    id      BIGSERIAL PRIMARY KEY,
    nombre  VARCHAR(60)  NOT NULL UNIQUE,
    slug    VARCHAR(60)  NOT NULL UNIQUE,
    -- talles disponibles en orden, separados por coma (ej: S,M,L,XL,XXL)
    talles  VARCHAR(120) NOT NULL,
    orden   INT          NOT NULL DEFAULT 0
);

CREATE TABLE productos (
    id             BIGSERIAL PRIMARY KEY,
    nombre         VARCHAR(120) NOT NULL,
    slug           VARCHAR(140) NOT NULL UNIQUE,
    categoria_id   BIGINT       NOT NULL REFERENCES categorias(id),
    descripcion    TEXT,
    -- un detalle por línea (tela, calce, etc.)
    detalles       TEXT,
    -- precios en pesos enteros
    precio         BIGINT       NOT NULL CHECK (precio > 0),
    precio_oferta  BIGINT       CHECK (precio_oferta IS NULL OR (precio_oferta > 0 AND precio_oferta < precio)),
    destacado      BOOLEAN      NOT NULL DEFAULT FALSE,
    visible        BOOLEAN      NOT NULL DEFAULT TRUE,
    fecha_ingreso  DATE         NOT NULL DEFAULT CURRENT_DATE,
    creado_en      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    actualizado_en TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_productos_categoria ON productos(categoria_id);
CREATE INDEX idx_productos_ingreso   ON productos(fecha_ingreso DESC);

CREATE TABLE producto_colores (
    id          BIGSERIAL PRIMARY KEY,
    producto_id BIGINT      NOT NULL REFERENCES productos(id) ON DELETE CASCADE,
    nombre      VARCHAR(40) NOT NULL,
    hex         VARCHAR(7)  NOT NULL,
    -- familia para el filtro de color: negro, blanco, gris, beige, cafe, azul, verde, rojo
    familia     VARCHAR(20) NOT NULL,
    orden       INT         NOT NULL DEFAULT 0,
    UNIQUE (producto_id, nombre)
);
CREATE INDEX idx_colores_producto ON producto_colores(producto_id);

-- stock por color y talle
CREATE TABLE variantes (
    id       BIGSERIAL PRIMARY KEY,
    color_id BIGINT      NOT NULL REFERENCES producto_colores(id) ON DELETE CASCADE,
    talle    VARCHAR(10) NOT NULL,
    stock    INT         NOT NULL DEFAULT 0 CHECK (stock >= 0),
    UNIQUE (color_id, talle)
);

-- las fotos se guardan dentro de la base (bytea)
CREATE TABLE fotos (
    id           BIGSERIAL PRIMARY KEY,
    color_id     BIGINT      NOT NULL REFERENCES producto_colores(id) ON DELETE CASCADE,
    datos        BYTEA       NOT NULL,
    content_type VARCHAR(40) NOT NULL,
    ancho        INT,
    alto         INT,
    bytes        INT         NOT NULL,
    -- object-position que usa el front para encuadrar la foto
    encuadre     VARCHAR(20) NOT NULL DEFAULT '50% 35%',
    orden        INT         NOT NULL DEFAULT 0,
    creado_en    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_fotos_color ON fotos(color_id, orden);

CREATE TABLE administradores (
    id            BIGSERIAL PRIMARY KEY,
    email         VARCHAR(120) NOT NULL UNIQUE,
    nombre        VARCHAR(80)  NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    creado_en     TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

INSERT INTO categorias (nombre, slug, talles, orden) VALUES
  ('Remeras',    'remeras',    'S,M,L,XL,XXL',      1),
  ('Chombas',    'chombas',    'S,M,L,XL,XXL',      2),
  ('Buzos',      'buzos',      'S,M,L,XL,XXL',      3),
  ('Camperas',   'camperas',   'S,M,L,XL,XXL',      4),
  ('Pantalones', 'pantalones', '38,40,42,44,46,48', 5);
