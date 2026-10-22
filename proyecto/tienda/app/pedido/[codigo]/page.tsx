import type { Metadata } from 'next';
import EstadoPedido from './EstadoPedido';

export const metadata: Metadata = { title: 'Estado de tu pedido', robots: { index: false } };

export default function PaginaPedido({ params }: { params: { codigo: string } }) {
  return <EstadoPedido codigo={decodeURIComponent(params.codigo)} />;
}
