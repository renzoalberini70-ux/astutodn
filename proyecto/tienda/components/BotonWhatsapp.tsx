'use client';

import { WHATSAPP } from '@/lib/formato';

/** Botón flotante de WhatsApp: fijo abajo a la derecha, visible siempre al scrollear. */
export default function BotonWhatsapp() {
  if (!WHATSAPP) return null;
  const href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Hola ASTUTODN! Quería hacerles una consulta.')}`;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label="Escribinos por WhatsApp"
      className="group fixed z-[45] flex items-center gap-2.5 no-underline transition-transform duration-300 hover:-translate-y-0.5"
      style={{ right: 'max(16px, env(safe-area-inset-right))', bottom: 'max(16px, env(safe-area-inset-bottom))' }}>
      <span className="hidden rounded-full bg-white px-4 py-2 text-sm font-bold text-ink shadow-[0_8px_24px_-8px_rgba(0,0,0,.35)] sm:inline">Escribinos</span>
      <span className="relative grid h-[60px] w-[60px] place-items-center rounded-full bg-white shadow-[0_10px_28px_-6px_rgba(0,0,0,.35)] ring-1 ring-black/5 transition-transform duration-300 group-hover:scale-105 sm:h-[64px] sm:w-[64px]">
        {/* Dos ondas suaves y continuas (sin el "salto" del ping) */}
        <span className="wpp-onda absolute inset-0 -z-10 rounded-full bg-[#25D366]" aria-hidden="true" />
        <span className="wpp-onda absolute inset-0 -z-10 rounded-full bg-[#25D366] [animation-delay:.8s]" aria-hidden="true" />
        <img src="/marca/whatsapp.svg" alt="" width={40} height={40} className="h-[38px] w-[38px] sm:h-[40px] sm:w-[40px]" />
      </span>
    </a>
  );
}
