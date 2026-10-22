import axios, { AxiosError } from 'axios';
import type { ArrepentimientoCreado, SolicitudArrepentimiento, Categoria, Checkout, CotizacionEnvio, ConfigEnvio, DatosTransferencia, Filtros, PedidoNuevo, PedidoPublico, Producto } from './types';

/** Cliente HTTP. Next reenvía /api/* al backend Java (ver next.config.mjs). */
export const api = axios.create({
  baseURL: '/api',
  timeout: 15000,
  // talle=S&talle=M (sin corchetes), como lo espera Spring
  paramsSerializer: { indexes: null },
});

export function mensajeError(e: unknown): string {
  const err = e as AxiosError<{ mensaje?: string }>;
  if (err?.response?.data?.mensaje) return err.response.data.mensaje;
  if (err?.code === 'ECONNABORTED') return 'La tienda tardó demasiado en responder. Probá de nuevo en un momento.';
  if (err?.message === 'Network Error') return 'No pudimos conectar con la tienda. Revisá tu conexión y probá de nuevo.';
  const status = err?.response?.status;
  if (typeof console !== 'undefined') console.error('[api]', status, err?.config?.url, err?.response?.data ?? err);
  if (status && status >= 500) return `El servidor de la tienda no pudo procesar el pedido (error ${status}). Probá de nuevo en un momento.`;
  return 'Algo salió mal. Probá de nuevo.';
}

export const tiendaApi = {
  categorias: () => api.get<Categoria[]>('/categorias').then((r) => r.data),
  novedades: (limite = 8) => api.get<Producto[]>('/productos/novedades', { params: { limite } }).then((r) => r.data),
  producto: (slug: string) => api.get<Producto>(`/productos/${encodeURIComponent(slug)}`).then((r) => r.data),
  catalogo: (f: Filtros) =>
    api
      .get<Producto[]>('/productos', {
        params: {
          categoria: f.categoria || undefined,
          q: f.q || undefined,
          talle: f.talles.length ? f.talles : undefined,
          familia: f.familias.length ? f.familias : undefined,
          precioMax: f.precioMax ?? undefined,
          oferta: f.oferta || undefined,
          orden: f.orden,
        },
      })
      .then((r) => r.data),
  crearPedido: (p: PedidoNuevo) =>
    api.post<Checkout>('/pedidos', { ...p, email: p.email || null, direccion: p.direccion || null, nota: p.nota || null, dni: p.dni || null, provincia: p.provincia || null, ciudad: p.ciudad || null, codigoPostal: p.codigoPostal || null, transporte: p.transporte || null, modalidad: p.modalidad || null }, { timeout: 30000 }).then((r) => r.data),
  transferencia: () => api.get<DatosTransferencia | ''>('/pagos/transferencia').then((r) => (r.data && typeof r.data === 'object' ? r.data : null)),
  cotizarEnvio: (cp: string, subtotal = 0, unidades = 1) => api.get<CotizacionEnvio>('/envios', { params: { cp, subtotal, unidades } }).then((r) => r.data),
  arrepentimiento: (s: SolicitudArrepentimiento) =>
    api.post<ArrepentimientoCreado>('/arrepentimiento', { ...s, email: s.email || null, pedido: s.pedido || null, motivo: s.motivo || null }).then((r) => r.data),
  configEnvio: () => api.get<ConfigEnvio>('/envios/config').then((r) => r.data),
  pedido: (codigo: string, pagoId?: string | null) =>
    api.get<PedidoPublico>(`/pedidos/${encodeURIComponent(codigo)}`, { params: { pagoId: pagoId || undefined }, timeout: 30000 }).then((r) => r.data),
};
