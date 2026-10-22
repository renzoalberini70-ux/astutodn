/**
 * Envíos. Los PRECIOS viven en el backend (EnvioService.java): la tienda los pide a /api/envios?cp=XXXX,
 * así el costo que se muestra es el mismo que se cobra.
 */

/** Transportes y su logo en public/envios/ (si el archivo no existe, se muestra el nombre). */
export const TRANSPORTES = [
  { id: 'VIACARGO', nombre: 'Vía Cargo', logo: 'viacargo.png' },
  { id: 'CORREO', nombre: 'Correo Argentino', logo: 'correo.svg' },
  { id: 'BUSPACK', nombre: 'Bus Pack', logo: 'buspack.png' },
] as const;

export const logoDe = (id: string) => TRANSPORTES.find((t) => t.id === id)?.logo ?? '';

export const PROVINCIAS = [
  'Buenos Aires', 'CABA', 'Catamarca', 'Chaco', 'Chubut', 'Córdoba', 'Corrientes', 'Entre Ríos', 'Formosa', 'Jujuy',
  'La Pampa', 'La Rioja', 'Mendoza', 'Misiones', 'Neuquén', 'Río Negro', 'Salta', 'San Juan', 'San Luis', 'Santa Cruz',
  'Santa Fe', 'Santiago del Estero', 'Tierra del Fuego', 'Tucumán',
];

export const CP_AYUDA = 'https://www.correoargentino.com.ar/formularios/cpa';
