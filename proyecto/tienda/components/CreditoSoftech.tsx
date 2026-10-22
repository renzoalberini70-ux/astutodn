'use client';

import { useState } from 'react';

const WEB = 'https://softech.ar';
const LOGO = 'https://softech.ar/assets/softech-logo-transparent.png';

/** "Desarrollado por Softech" al pie de la web, con el logo de softech.ar en blanco. */
export default function CreditoSoftech() {
  const [sinLogo, setSinLogo] = useState(false);
  return (
    <a href={WEB} target="_blank" rel="noopener" aria-label="Desarrollado por Softech"
      className="group inline-flex items-center gap-3 border-b border-[#ECE8E1]/40 pb-1.5 text-[#ECE8E1] no-underline opacity-80 transition-[opacity,border-color] duration-300 hover:border-[#ECE8E1] hover:opacity-100">
      <span className="text-[13px] tracking-wide">Desarrollado por</span>
      {sinLogo ? (
        <b className="text-[20px] font-extrabold lowercase tracking-tight">softech</b>
      ) : (
        <img src={LOGO} alt="Softech" className="h-6 w-auto brightness-0 invert transition-transform duration-300 group-hover:scale-105 sm:h-7"
          loading="lazy" onError={() => setSinLogo(true)} />
      )}
      <span aria-hidden="true" className="text-[13px]">↗︎</span>
    </a>
  );
}
