-- ASTUTODN · pago por transferencia (con descuento)
-- metodo: MERCADOPAGO o TRANSFERENCIA
ALTER TABLE pedidos ADD COLUMN metodo    VARCHAR(20) NOT NULL DEFAULT 'MERCADOPAGO';
-- descuento aplicado en pesos (total ya lo tiene restado)
ALTER TABLE pedidos ADD COLUMN descuento BIGINT      NOT NULL DEFAULT 0 CHECK (descuento >= 0);
