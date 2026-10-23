'use client';

import { WHATSAPP } from '@/lib/formato';

/** Botón flotante de WhatsApp: fijo abajo a la derecha, visible siempre al scrollear. */
export default function BotonWhatsapp() {
  if (!WHATSAPP) return null;
  const href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Hola ASTUTODN! Quería hacerles una consulta.')}`;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label="Escribinos por WhatsApp"
      className="wpp-fijo group fixed z-[45] flex items-center gap-2.5 no-underline"
      style={{ right: 'max(16px, env(safe-area-inset-right))', bottom: 'max(16px, env(safe-area-inset-bottom))' }}>
      <span className="hidden rounded-full bg-white px-4 py-2 text-sm font-bold text-ink shadow-[0_8px_24px_-8px_rgba(0,0,0,.35)] sm:inline">Escribinos</span>
      <span className="relative block h-[60px] w-[60px] sm:h-[64px] sm:w-[64px]">
        {/* Onda suave detrás del círculo (capa propia, sin z-index negativo: en iPhone parpadeaba) */}
        <span className="wpp-onda absolute inset-0 rounded-full bg-[#25D366]" aria-hidden="true" />
        <span className="relative grid h-full w-full place-items-center rounded-full bg-white shadow-[0_10px_28px_-6px_rgba(0,0,0,.35)] ring-1 ring-black/5">
          <img src="/marca/whatsapp.svg" alt="" width={40} height={40} className="h-[38px] w-[38px] sm:h-[40px] sm:w-[40px]" />
        </span>
      </span>
    </a>
  );
}
