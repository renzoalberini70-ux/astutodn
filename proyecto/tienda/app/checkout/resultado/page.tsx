import type { Metadata } from 'next';
import { Suspense } from 'react';
import Resultado from './Resultado';

export const metadata: Metadata = { title: 'Tu compra', robots: { index: false } };

export default function PaginaResultado() {
  return (
    <Suspense fallback={<div className="wrap min-h-[60vh] py-24" />}>
      <Resultado />
    </Suspense>
  );
}
