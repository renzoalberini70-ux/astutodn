-- ASTUTODN · datos de envío y seguimiento
ALTER TABLE pedidos ADD COLUMN dni           VARCHAR(20);
ALTER TABLE pedidos ADD COLUMN provincia     VARCHAR(60);
ALTER TABLE pedidos ADD COLUMN ciudad        VARCHAR(80);
ALTER TABLE pedidos ADD COLUMN codigo_postal VARCHAR(10);
-- VIACARGO, CORREO, BUSPACK
ALTER TABLE pedidos ADD COLUMN transporte    VARCHAR(20);
-- DOMICILIO o SUCURSAL
ALTER TABLE pedidos ADD COLUMN modalidad     VARCHAR(12);
-- costo del envío cobrado en la web (null = a cotizar / se arregla aparte)
ALTER TABLE pedidos ADD COLUMN costo_envio   BIGINT CHECK (costo_envio IS NULL OR costo_envio >= 0);
-- número de guía / seguimiento que da el transporte al despachar
ALTER TABLE pedidos ADD COLUMN seguimiento   VARCHAR(60);
ALTER TABLE pedidos ADD COLUMN despachado_en TIMESTAMPTZ;
