-- Categoría Accesorios: gorras (talle Único), cintos (85 a 105) y otros
INSERT INTO categorias (nombre, slug, talles, orden)
VALUES ('Accesorios', 'accesorios', 'Único,85,90,95,100,105', 6)
ON CONFLICT (slug) DO NOTHING;
