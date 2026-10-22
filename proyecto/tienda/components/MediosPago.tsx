'use client';

import { useEffect, useState } from 'react';
import { tiendaApi } from '@/lib/api';
import { pesos } from '@/lib/formato';
import type { DatosTransferencia } from '@/lib/types';

// Se pide una sola vez y se comparte entre componentes
let cache: Promise<DatosTransferencia | null> | null = null;
export function useTransferencia() {
  const [t, setT] = useState<DatosTransferencia | null>(null);
  useEffect(() => {
    cache ??= tiendaApi.transferencia().catch(() => null);
    cache.then(setT);
  }, []);
  return t;
}

/**
 * Medios que acepta la tienda: Mercado Pago (tarjetas y débito) + transferencia.
 * Logos: poné los archivos oficiales en public/pagos/ con estos nombres (svg o png).
 * Si falta alguno, se muestra el nombre en texto.
 */
const MEDIOS: { nombre: string; archivo: string }[] = [
  { nombre: 'Visa', archivo: 'visa.svg' },
  { nombre: 'Mastercard', archivo: 'mastercard.svg' },
  { nombre: 'Naranja X', archivo: 'naranja.svg' },
  { nombre: 'Mercado Pago', archivo: 'mercadopago.svg' },
  { nombre: 'Transferencia bancaria', archivo: '' },
];

function Logo({ nombre, archivo, claro }: { nombre: string; archivo: string; claro: boolean }) {
  const [falla, setFalla] = useState(!archivo);
  if (falla) {
    return <span className={`inline-flex h-9 items-center rounded-[4px] border px-2.5 text-[11px] font-bold uppercase tracking-wide ${nombre === 'Naranja X' ? 'border-[#FE5000] bg-[#FE5000] text-white' : claro ? 'border-white/25 text-paper' : 'border-ink/15 bg-white text-ink'}`}>{nombre}</span>;
  }
  return (
    <img src={`/pagos/${archivo}`} alt={nombre} title={nombre} className="h-9 w-[56px] rounded-[4px] object-contain" onError={() => setFalla(true)} />
  );
}

export function Insignias({ claro = false }: { claro?: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {MEDIOS.map((m) => <Logo key={m.nombre} {...m} claro={claro} />)}
    </div>
  );
}

/** Bloque de precio con transferencia + promos + medios de pago (ficha de producto). */
export default function PrecioYPagos({ precio }: { precio: number }) {
  const t = useTransferencia();
  const conTransf = t ? Math.round(precio * (100 - t.descuento) / 100) : null;
  return (
    <div className="flex flex-col gap-3.5">
      {conTransf !== null && (
        <div className="text-[22px] leading-tight text-[#E4362B]">
          <b className="font-extrabold">{pesos(conTransf)}</b> <span>con transferencia bancaria</span>
        </div>
      )}
      <div className="flex flex-col gap-3 border-t border-ink/10 pt-4">
        {t && (
          <>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[15px]">Pagando con <b>TRANSFERENCIA BANCARIA</b></span>
              <span className="inline-flex items-center gap-1 rounded-full border-[1.5px] border-dashed border-[#E5197A] px-2.5 py-0.5 text-[12px] font-extrabold text-[#E5197A]">{t.descuento}% OFF →</span>
            </div>
            <div className="self-start border-[1.5px] border-[#F3A5A0] bg-[#FFF5F4] px-3.5 py-2 text-[15px] font-semibold uppercase text-[#E4362B]">
              {t.descuento}% OFF con transferencia bancaria: <b className="font-extrabold">{conTransf !== null && pesos(conTransf)}</b>
            </div>
          </>
        )}
        <Insignias />
        {t && <p className="m-0 text-[15px]"><b>{t.descuento}% de descuento</b> pagando con transferencia bancaria</p>}
      </div>
    </div>
  );
}
