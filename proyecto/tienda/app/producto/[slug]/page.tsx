import DetalleProducto from './DetalleProducto';

export default function Pagina({ params }: { params: { slug: string } }) {
  return <DetalleProducto slug={params.slug} />;
}
