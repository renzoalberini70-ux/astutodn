import Link from 'next/link';

export default function NoEncontrado() {
  return (
    <div className="wrap flex flex-col items-start gap-4 py-24">
      <b className="titulo text-6xl">Página no encontrada</b>
      <p className="m-0 opacity-80">El link puede estar mal escrito o la prenda ya no está publicada.</p>
      <Link href="/catalogo" className="btn-ghost">Ir al catálogo</Link>
    </div>
  );
}
