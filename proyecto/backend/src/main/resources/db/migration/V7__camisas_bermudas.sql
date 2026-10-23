-- Categorías que aparecen en el inventario del local
INSERT INTO categorias (nombre, slug, talles, orden) VALUES ('Camisas', 'camisas', 'S,M,L,XL,XXL', 6) ON CONFLICT (slug) DO NOTHING;
INSERT INTO categorias (nombre, slug, talles, orden) VALUES ('Bermudas', 'bermudas', 'S,M,L,XL,XXL', 7) ON CONFLICT (slug) DO NOTHING;
UPDATE categorias SET orden = 8 WHERE slug = 'accesorios';
