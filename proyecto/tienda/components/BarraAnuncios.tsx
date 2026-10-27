'use client';

import { useConfigEnvio } from '@/components/Envios';
import { useTransferencia } from '@/components/MediosPago';
import { pesos } from '@/lib/formato';

/** Barra de anuncios fija arriba de todo: se desplaza a la izquierda y no se oculta al scrollear. */
export default function BarraAnuncios() {
  const cfg = useConfigEnvio();
  const transf = useTransferencia();
  const gratis = cfg ? cfg.gratisDesde : 100000;
  const descuento = transf?.descuento ?? 10;

  const mensajes = [
    gratis > 0 ? `Envío gratis superando los ${pesos(gratis)}` : null,
    `${descuento}% OFF en transferencia bancaria`,
    'Envíos a todo el país',
    'Pagá con Mercado Pago',
  ].filter(Boolean) as string[];

  const grupo = (oculto: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={oculto || undefined}>
      {mensajes.map((m, i) => (
        <li key={i} className="flex items-center whitespace-nowrap">
          <span>{m}</span>
          <span aria-hidden="true" className="mx-7 h-1 w-1 rounded-full bg-paper/45 sm:mx-12" />
        </li>
      ))}
    </ul>
  );

  return (
    <>
      {/* Fija (no sticky): en iPhone las animaciones dentro de elementos sticky se repintan a saltos */}
      <div className="cinta-barra fixed inset-x-0 top-0 z-50 flex h-9 items-center overflow-hidden bg-ink text-[11px] font-medium uppercase leading-none tracking-[.14em] text-paper sm:text-[12px]">
        <p className="sr-only">{mensajes.join('. ')}</p>
        <div className="cinta-pista flex w-max" aria-hidden="true">
          {grupo(false)}
          {grupo(true)}
        </div>
      </div>
      <div className="h-9" aria-hidden="true" />
    </>
  );
}
