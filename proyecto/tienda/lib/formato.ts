import type { ColorProducto, Producto } from './types';

export const pesos = (n: number) => '$ ' + Math.round(n).toLocaleString('es-AR');

export const precioFinal = (p: Producto) => p.precioOferta ?? p.precio;

/** Primer color con stock (o el primero si está todo agotado). */
export const colorInicial = (p: Producto): ColorProducto | undefined =>
  p.colores.find((c) => c.stockTotal > 0) ?? p.colores[0];

export const FAMILIAS: { clave: string; nombre: string; hex: string }[] = [
  { clave: 'negro', nombre: 'Negro', hex: '#1B1A19' },
  { clave: 'blanco', nombre: 'Blanco', hex: '#F3F2EE' },
  { clave: 'gris', nombre: 'Gris', hex: '#A9ADB2' },
  { clave: 'beige', nombre: 'Beige / arena', hex: '#CDBBA2' },
  { clave: 'cafe', nombre: 'Café / marrón', hex: '#5A3C33' },
  { clave: 'azul', nombre: 'Azul / celeste', hex: '#3D63B8' },
  { clave: 'verde', nombre: 'Verde', hex: '#4C5A3A' },
  { clave: 'rojo', nombre: 'Rojo', hex: '#C8282D' },
];

export const TALLES_FILTRO = ['S', 'M', 'L', 'XL', 'XXL', '38', '40', '42', '44', '46', '48'];

export const HORARIOS = [
  { dia: 'Lunes a viernes', hora: '17:00 a 21:30 h' },
  { dia: 'Sábados', hora: '16:30 a 22:00 h' },
  { dia: 'Domingo', hora: 'Cerrado' },
];

export const INSTAGRAM = process.env.NEXT_PUBLIC_INSTAGRAM || 'astutodn';
export const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP || '';

/** Dirección del local (retiro de pedidos, cambios). */
export const LOCAL = 'Santa Fe 531, Federación, Entre Ríos';
export const LOCAL_MAPA = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Santa Fe 531, Federación, Entre Ríos, Argentina');

/** Datos del vendedor que exige la ley para tiendas online (completar en .env.local / variables del servidor). */
export const LEGAL = {
  titular: process.env.NEXT_PUBLIC_TITULAR || 'Nahuel David Navarro',
  cuit: process.env.NEXT_PUBLIC_CUIT || '',
  domicilio: process.env.NEXT_PUBLIC_DOMICILIO || 'Santa Fe 531, Federación, Entre Ríos, Argentina',
  email: process.env.NEXT_PUBLIC_EMAIL || '',
  /** Días para cambios por talle o color (política del local, además de los 10 días legales de arrepentimiento). */
  diasCambio: Number(process.env.NEXT_PUBLIC_DIAS_CAMBIO || 30),
};
export const DEFENSA_CONSUMIDOR = 'https://www.argentina.gob.ar/defensadelconsumidor';

/** Foto reducida desde el backend (480 = miniatura, 1080 = foto grande). Evita cargar originales de varios MB. */
export const fotoTam = (url: string, w: 480 | 800 | 1080) => (url.startsWith('/api/fotos/') ? `${url}?w=${w}` : url);

/** srcSet: el navegador elige el tamaño justo según la pantalla (retina = más grande, nítida). */
export const fotoSet = (url: string, anchos: (480 | 800 | 1080)[], conOriginal = false) =>
  url.startsWith('/api/fotos/')
    ? [...anchos.map((w) => `${url}?w=${w} ${w}w`), ...(conOriginal ? [`${url} 1800w`] : [])].join(', ')
    : undefined;
