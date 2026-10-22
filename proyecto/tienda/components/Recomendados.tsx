'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { tiendaApi } from '@/lib/api';
import TarjetaProducto from '@/components/TarjetaProducto';
import type { Filtros, Producto } from '@/lib/types';

const BASE: Filtros = { categoria: '', q: '', talles: [], familias: [], precioMax: null, oferta: false, orden: 'destacados' };

/** Debajo de la ficha: primero prendas de la misma categoría, después el resto del catálogo (con stock primero). */
export default function Recomendados({ p }: { p: Producto }) {
  const [lista, setLista] = useState<Producto[]>([]);

  useEffect(() => {
    let vivo = true;
    Promise.all([
      tiendaApi.catalogo({ ...BASE, categoria: p.categoriaSlug }).catch(() => [] as Producto[]),
      tiendaApi.catalogo(BASE).catch(() => [] as Producto[]),
    ]).then(([misma, todas]) => {
      if (!vivo) return;
      const vistos = new Set<number>([p.id]);
      const conStock = (x: Producto) => x.estadoStock !== 'AGOTADO';
      const orden = [...misma.filter(conStock), ...todas.filter(conStock), ...misma, ...todas];
      const out: Producto[] = [];
      for (const x of orden) {
        if (vistos.has(x.id)) continue;
        vistos.add(x.id); out.push(x);
        if (out.length === 8) break;
      }
      setLista(out);
    });
    return () => { vivo = false; };
  }, [p.id, p.categoriaSlug]);

  if (!lista.length) return null;

  return (
    <section className="wrap border-t border-chalk2 py-[clamp(40px,6vw,88px)]">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3 lg:mb-8">
        <h2 className="titulo m-0 text-[clamp(36px,4.6vw,64px)]">También te puede gustar</h2>
        <Link href="/#catalogo" className="text-sm underline underline-offset-4 opacity-75 hover:opacity-100">Ver todo el catálogo →</Link>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
        {lista.map((x, i) => <TarjetaProducto key={x.id} p={x} indice={i} />)}
      </div>
    </section>
  );
}
