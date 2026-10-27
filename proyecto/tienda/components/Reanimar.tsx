'use client';

import { Fragment, useEffect, useState } from 'react';

/**
 * Al volver atrás (deslizando el dedo en iPhone o con el botón "atrás"), Safari muestra una
 * captura de la página y las animaciones de los elementos fijos (cinta de anuncios, botón de
 * WhatsApp) quedan trabadas o parpadeando. Acá se vuelven a crear de cero para que arranquen limpias.
 */
export default function Reanimar({ children }: { children: React.ReactNode }) {
  const [clave, setClave] = useState(0);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const reiniciar = () => { clearTimeout(t); t = setTimeout(() => setClave((k) => k + 1), 400); };
    const alMostrar = (e: PageTransitionEvent) => { if (e.persisted) reiniciar(); };
    window.addEventListener('popstate', reiniciar);
    window.addEventListener('pageshow', alMostrar);
    return () => { clearTimeout(t); window.removeEventListener('popstate', reiniciar); window.removeEventListener('pageshow', alMostrar); };
  }, []);
  return <Fragment key={clave}>{children}</Fragment>;
}
