export const pesos = (n: number) => '$ ' + Math.round(n).toLocaleString('es-AR');
export const hoyISO = () => new Date().toISOString().slice(0, 10);
export const FAMILIAS: { clave: string; nombre: string }[] = [
  { clave: 'negro', nombre: 'Negro' }, { clave: 'blanco', nombre: 'Blanco' }, { clave: 'gris', nombre: 'Gris' },
  { clave: 'beige', nombre: 'Beige / arena' }, { clave: 'cafe', nombre: 'Café / marrón' }, { clave: 'azul', nombre: 'Azul / celeste' },
  { clave: 'verde', nombre: 'Verde' }, { clave: 'rojo', nombre: 'Rojo' },
];
export const TIENDA_URL = process.env.NEXT_PUBLIC_TIENDA_URL || 'http://localhost:3000';
