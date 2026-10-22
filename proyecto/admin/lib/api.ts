import axios, { AxiosError } from 'axios';
import type { Arrepentimiento, EstadoArrepentimiento, Categoria, EstadoPedido, ModoImportacion, ResultadoImportacion, Foto, Pedido, Producto, ProductoRequest, Resumen, Sesion } from './types';

export const CLAVE_SESION = 'astutodn-admin';

export function leerSesion(): Sesion | null {
  try {
    const s = JSON.parse(localStorage.getItem(CLAVE_SESION) || 'null') as Sesion | null;
    return s && s.expiraEn > Date.now() ? s : null;
  } catch {
    return null;
  }
}

export const api = axios.create({ baseURL: '/api', timeout: 60000 });

// Agrega el token a cada pedido
api.interceptors.request.use((cfg) => {
  const s = typeof window !== 'undefined' ? leerSesion() : null;
  if (s) cfg.headers.Authorization = `Bearer ${s.token}`;
  return cfg;
});

// Si la sesión venció, vuelve al login
api.interceptors.response.use(undefined, (err: AxiosError) => {
  if (err.response?.status === 401 && typeof window !== 'undefined' && !err.config?.url?.includes('/auth/login')) {
    try { localStorage.removeItem(CLAVE_SESION); } catch { /* ignorar */ }
    window.location.href = '/login?vencida=1';
  }
  return Promise.reject(err);
});

export function mensajeError(e: unknown): string {
  const err = e as AxiosError<{ mensaje?: string }>;
  if (err?.response?.data?.mensaje) return err.response.data.mensaje;
  if (err?.response?.status === 403) return 'No tenés permiso para hacer esto.';
  if (err?.message === 'Network Error') return 'No hay conexión con el servidor.';
  return 'No se pudo completar la acción. Probá de nuevo.';
}

export const adminApi = {
  login: (email: string, password: string) => api.post<Sesion>('/auth/login', { email, password }).then((r) => r.data),
  resumen: () => api.get<Resumen>('/admin/resumen').then((r) => r.data),
  categorias: () => api.get<Categoria[]>('/admin/categorias').then((r) => r.data),
  productos: () => api.get<Producto[]>('/admin/productos').then((r) => r.data),
  producto: (id: number) => api.get<Producto>(`/admin/productos/${id}`).then((r) => r.data),
  crear: (data: ProductoRequest) => api.post<Producto>('/admin/productos', data).then((r) => r.data),
  actualizar: (id: number, data: ProductoRequest) => api.put<Producto>(`/admin/productos/${id}`, data).then((r) => r.data),
  visible: (id: number, visible: boolean) => api.patch<Producto>(`/admin/productos/${id}/visible`, { visible }).then((r) => r.data),
  eliminar: (id: number) => api.delete(`/admin/productos/${id}`),
  stock: (colorId: number, stock: Record<string, number>) => api.put<Producto>(`/admin/colores/${colorId}/stock`, { stock }).then((r) => r.data),
  subirFotos: (colorId: number, archivos: File[], onProgreso?: (pct: number) => void) => {
    const fd = new FormData();
    archivos.forEach((a) => fd.append('archivos', a));
    return api.post<Foto[]>(`/admin/colores/${colorId}/fotos`, fd, {
      onUploadProgress: (e) => onProgreso?.(e.total ? Math.round((e.loaded / e.total) * 100) : 0),
    }).then((r) => r.data);
  },
  ordenarFotos: (colorId: number, ids: number[]) => api.put(`/admin/colores/${colorId}/fotos/orden`, { ids }),
  eliminarFoto: (id: number) => api.delete(`/admin/fotos/${id}`),
  importar: (archivo: File, modo: ModoImportacion, confirmar: boolean) => {
    const fd = new FormData();
    fd.append('archivo', archivo);
    return api.post<ResultadoImportacion>('/admin/importar', fd, { params: { modo, confirmar } }).then((r) => r.data);
  },
  plantilla: () => api.get<Blob>('/admin/importar/plantilla', { responseType: 'blob' }).then((r) => r.data),
  pedidos: (estado?: EstadoPedido) => api.get<Pedido[]>('/admin/pedidos', { params: { estado } }).then((r) => r.data),
  revisarPedidos: () => api.post<Pedido[]>('/admin/pedidos/revisar').then((r) => r.data),
  despachar: (id: number, seguimiento: string, transporte?: string | null) =>
    api.patch(`/admin/pedidos/${id}/despacho`, { seguimiento, transporte: transporte || null }),
  arrepentimientos: () => api.get<Arrepentimiento[]>('/admin/arrepentimientos').then((r) => r.data),
  estadoArrepentimiento: (id: number, estado: EstadoArrepentimiento) => api.patch(`/admin/arrepentimientos/${id}`, { estado }),
  estadoPedido: (id: number, estado: EstadoPedido) => api.patch(`/admin/pedidos/${id}/estado`, { estado }),
};
