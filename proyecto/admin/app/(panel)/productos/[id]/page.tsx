import FormularioProducto from '@/components/FormularioProducto';

export default function Editar({ params }: { params: { id: string } }) {
  return <FormularioProducto id={Number(params.id)} />;
}
