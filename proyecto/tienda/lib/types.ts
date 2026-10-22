export type EstadoStock = 'DISPONIBLE' | 'ULTIMAS' | 'AGOTADO';

export interface Categoria {
  id: number;
  nombre: string;
  slug: string;
  talles: string[];
  cantidad: number;
}

export interface Foto {
  id: number;
  url: string;
  encuadre: string;
  ancho: number | null;
  alto: number | null;
}

export interface ColorProducto {
  id: number;
  nombre: string;
  hex: string;
  familia: string;
  fotos: Foto[];
  stock: Record<string, number>;
  stockTotal: number;
}

export interface Producto {
  id: number;
  nombre: string;
  slug: string;
  categoria: string;
  categoriaSlug: string;
  categoriaId: number;
  talles: string[];
  descripcion: string | null;
  detalles: string[];
  precio: number;
  precioOferta: number | null;
  descuento: number;
  destacado: boolean;
  visible: boolean;
  nuevo: boolean;
  fechaIngreso: string;
  stockTotal: number;
  estadoStock: EstadoStock;
  colores: ColorProducto[];
}

export type Orden = 'nuevo' | 'precio_asc' | 'precio_desc' | 'destacados';

export interface Filtros {
  categoria: string;
  q: string;
  talles: string[];
  familias: string[];
  precioMax: number | null;
  oferta: boolean;
  orden: Orden;
}

// ── Pedidos / Mercado Pago ──
export type Entrega = 'RETIRO' | 'ENVIO';
export type MetodoPago = 'MERCADOPAGO' | 'TRANSFERENCIA';
export type EstadoPedido = 'PENDIENTE' | 'PAGADO' | 'RECHAZADO' | 'DESPACHADO' | 'ENTREGADO' | 'CANCELADO';
export type TransporteId = 'VIACARGO' | 'CORREO' | 'BUSPACK';
export type Modalidad = 'DOMICILIO' | 'SUCURSAL';

/** precio 0 = envío gratis; precioNormal es el precio sin la promo. */
export interface OpcionEnvio { modalidad: Modalidad; precio: number; precioNormal: number }
/** Precio de envío según cantidad de prendas (igual para todo el país). */
export interface TramoEnvio { desde: number; hasta: number; sucursal: number; domicilio: number }
export interface ConfigEnvio { tramos: TramoEnvio[]; gratisDesde: number }
export interface CotizacionEnvio { zonaNombre: string; subtotal: number; unidades: number; gratis: boolean; faltaParaGratis: number; config: ConfigEnvio; opciones: OpcionEnvio[] }

export interface EnvioPedido {
  transporte: TransporteId | null; transporteNombre: string | null; modalidad: Modalidad | null; costo: number | null;
  provincia: string | null; ciudad: string | null; codigoPostal: string | null;
  seguimiento: string | null; seguimientoUrl: string | null; despachadoEn: string | null;
}

export interface PedidoNuevo {
  nombre: string;
  telefono: string;
  email: string;
  entrega: Entrega;
  direccion: string;
  nota: string;
  metodo: MetodoPago;
  dni?: string;
  provincia?: string;
  ciudad?: string;
  codigoPostal?: string;
  transporte?: TransporteId;
  modalidad?: Modalidad;
  items: { productoId: number; colorId: number; talle: string; cantidad: number }[];
}

export interface Checkout { codigo: string; urlPago: string | null; metodo: MetodoPago }

export interface SolicitudArrepentimiento { nombre: string; dni: string; telefono: string; email: string; pedido: string; motivo: string }
export interface ArrepentimientoCreado { codigo: string; creadoEn: string; pedidoEncontrado: boolean }
export interface DatosTransferencia { alias: string; cvu: string; titular: string; descuento: number }

export interface PedidoPublico {
  codigo: string;
  estado: EstadoPedido;
  entrega: Entrega;
  metodo: MetodoPago;
  total: number;
  descuento: number;
  transferencia: DatosTransferencia | null;
  envio: EnvioPedido | null;
  creadoEn: string;
  items: { productoId: number | null; nombre: string; color: string; talle: string; cantidad: number; precioUnitario: number }[];
}
