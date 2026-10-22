import { Suspense } from 'react';
import Catalogo from './Catalogo';

export const metadata = { title: 'Catálogo' };

export default function Pagina() {
  return (
    <Suspense fallback={<div className="wrap py-24">Cargando catálogo…</div>}>
      <Catalogo />
    </Suspense>
  );
}
