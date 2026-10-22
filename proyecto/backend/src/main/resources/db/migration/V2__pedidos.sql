-- ASTUTODN · pedidos y pagos con Mercado Pago

CREATE TABLE pedidos (
    id                BIGSERIAL PRIMARY KEY,
    -- código corto que ve el cliente y viaja a Mercado Pago como external_reference
    codigo            VARCHAR(12)  NOT NULL UNIQUE,
    -- PENDIENTE, PAGADO, RECHAZADO, ENTREGADO, CANCELADO
    estado            VARCHAR(20)  NOT NULL DEFAULT 'PENDIENTE',
    nombre            VARCHAR(120) NOT NULL,
    telefono          VARCHAR(40)  NOT NULL,
    email             VARCHAR(160),
    -- RETIRO (en el local) o ENVIO
    entrega           VARCHAR(10)  NOT NULL,
    direccion         VARCHAR(255),
    nota              VARCHAR(500),
    total             BIGINT       NOT NULL CHECK (total > 0),
    mp_preferencia_id VARCHAR(100),
    mp_pago_id        VARCHAR(40),
    mp_estado         VARCHAR(40),
    stock_descontado  BOOLEAN      NOT NULL DEFAULT FALSE,
    creado_en         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    actualizado_en    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_pedidos_creado ON pedidos(creado_en DESC);
CREATE INDEX idx_pedidos_estado ON pedidos(estado);

-- copia de cada prenda tal como se vendió (nombre y precio quedan fijos aunque después cambie el producto)
CREATE TABLE pedido_items (
    id              BIGSERIAL PRIMARY KEY,
    pedido_id       BIGINT       NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
    producto_id     BIGINT       REFERENCES productos(id) ON DELETE SET NULL,
    color_id        BIGINT       REFERENCES producto_colores(id) ON DELETE SET NULL,
    nombre          VARCHAR(120) NOT NULL,
    color           VARCHAR(40)  NOT NULL,
    talle           VARCHAR(10)  NOT NULL,
    cantidad        INT          NOT NULL CHECK (cantidad > 0),
    precio_unitario BIGINT       NOT NULL CHECK (precio_unitario > 0)
);
CREATE INDEX idx_items_pedido ON pedido_items(pedido_id);
