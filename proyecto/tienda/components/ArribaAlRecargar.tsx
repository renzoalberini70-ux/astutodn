'use client';

import { useEffect } from 'react';

/** true si la página se abrió con F5 / recargar. */
export function esRecarga() {
  try {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    return nav?.type === 'reload';
  } catch { return false; }
}

/** Al recargar la web, siempre arriba de todo (el navegador por defecto vuelve a donde estabas). */
export default function ArribaAlRecargar() {
  useEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    if (esRecarga()) window.scrollTo(0, 0);
  }, []);
  return null;
}
