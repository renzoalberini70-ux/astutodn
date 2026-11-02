'use client';

import { useEffect, useState } from 'react';

export interface AjustesTienda { categoriasOcultas: string[]; bannerCombo: boolean }

/** Secciones ocultas y banner, configurados desde el panel (se piden una sola vez). */
let cache: Promise<AjustesTienda> | null = null;
export function useAjustes(): AjustesTienda | null {
  const [a, setA] = useState<AjustesTienda | null>(null);
  useEffect(() => {
    cache ??= fetch('/api/ajustes').then((r) => (r.ok ? r.json() : Promise.reject())).catch(() => { cache = null; return { categoriasOcultas: [], bannerCombo: true }; });
    let vivo = true;
    cache.then((v) => { if (vivo) setA(v); });
    return () => { vivo = false; };
  }, []);
  return a;
}

/** true si la categoría (slug) está visible en la tienda. */
export const visible = (a: AjustesTienda | null, slug: string) => !a || !a.categoriasOcultas.includes(slug);
