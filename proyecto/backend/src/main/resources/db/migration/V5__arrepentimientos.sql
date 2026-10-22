-- Botón de arrepentimiento (Res. 424/2020 SCI): pedidos de revocación de compra hechos desde la web
CREATE TABLE arrepentimientos (
    id           BIGSERIAL PRIMARY KEY,
    -- código de identificación que se le muestra al cliente apenas envía la solicitud
    codigo       VARCHAR(12)  NOT NULL UNIQUE,
    nombre       VARCHAR(120) NOT NULL,
    dni          VARCHAR(20)  NOT NULL,
    telefono     VARCHAR(40)  NOT NULL,
    email        VARCHAR(160),
    pedido       VARCHAR(40),
    pedido_id    BIGINT REFERENCES pedidos(id) ON DELETE SET NULL,
    motivo       VARCHAR(1000),
    -- NUEVO, EN_CURSO, RESUELTO
    estado       VARCHAR(20)  NOT NULL DEFAULT 'NUEVO',
    creado_en    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    atendido_en  TIMESTAMPTZ
);
CREATE INDEX idx_arrep_creado ON arrepentimientos(creado_en DESC);
