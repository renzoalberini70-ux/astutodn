export type EstadoStock = 'DISPONIBLE' | 'ULTIMAS' | 'AGOTADO';

export interface Categoria { id: number; nombre: string; slug: string; talles: string[]; cantidad: number }
export interface Foto { id: number; url: string; encuadre: string; ancho: number | null; alto: number | null }
export interface ColorProducto { id: number; nombre: string; hex: string; familia: string; fotos: Foto[]; stock: Record<string, number>; stockTotal: number }
export interface Producto {
  id: number; nombre: string; slug: string; categoria: string; categoriaSlug: string; categoriaId: number; talles: string[];
  descripcion: string | null; detalles: string[]; precio: number; precioOferta: number | null; descuento: number;
  destacado: boolean; visible: boolean; nuevo: boolean; fechaIngreso: string; stockTotal: number; estadoStock: EstadoStock;
  colores: ColorProducto[];
}
export interface Resumen { productos: number; visibles: number; unidades: number; sinStock: number; stockBajo: number; stockBajoLista: Producto[] }

export interface ColorRequest { id: number | null; nombre: string; hex: string; familia: string; stock: Record<string, number> }
export interface ProductoRequest {
  nombre: string; categoriaId: number; descripcion: string; detalles: string[]; precio: number; precioOferta: number | null;
  destacado: boolean; visible: boolean; fechaIngreso: string; colores: ColorRequest[];
}
export interface Sesion { token: string; nombre: string; email: string; expiraEn: number }

// ── Importación ──
export type ModoImportacion = 'SUMAR' | 'REEMPLAZAR';
export interface FilaImportacion { fila: number; producto: string; color: string; accion: 'PRODUCTO_NUEVO' | 'COLOR_NUEVO' | 'ACTUALIZAR' | 'ERROR'; unidades: number; error: string | null }
export interface ResultadoImportacion {
  aplicado: boolean; modo: ModoImportacion; filasValidas: number; filasConError: number;
  productosNuevos: number; productosActualizados: number; coloresNuevos: number; unidades: number;
  filas: FilaImportacion[];
}

// ── Pedidos ──
export type EstadoPedido = 'PENDIENTE' | 'PAGADO' | 'RECHAZADO' | 'DESPACHADO' | 'ENTREGADO' | 'CANCELADO';

export interface EnvioPedido {
  transporte: 'VIACARGO' | 'CORREO' | 'BUSPACK' | null; transporteNombre: string | null; modalidad: 'DOMICILIO' | 'SUCURSAL' | null;
  costo: number | null; provincia: string | null; ciudad: string | null; codigoPostal: string | null;
  seguimiento: string | null; seguimientoUrl: string | null; despachadoEn: string | null;
}

export interface Pedido {
  id: number;
  codigo: string;
  estado: EstadoPedido;
  nombre: string;
  telefono: string;
  email: string | null;
  entrega: 'RETIRO' | 'ENVIO';
  direccion: string | null;
  nota: string | null;
  metodo: 'MERCADOPAGO' | 'TRANSFERENCIA';
  total: number;
  descuento: number;
  mpPagoId: string | null;
  mpEstado: string | null;
  stockDescontado: boolean;
  creadoEn: string;
  dni: string | null;
  envio: EnvioPedido | null;
  items: { productoId: number | null; nombre: string; color: string; talle: string; cantidad: number; precioUnitario: number }[];
}

export type EstadoArrepentimiento = 'NUEVO' | 'EN_CURSO' | 'RESUELTO';
export interface Arrepentimiento {
  id: number; codigo: string; nombre: string; dni: string; telefono: string; email: string | null;
  pedido: string | null; pedidoId: number | null; motivo: string | null; estado: EstadoArrepentimiento;
  creadoEn: string; atendidoEn: string | null;
}
