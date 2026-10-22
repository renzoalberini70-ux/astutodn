'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { cargarResumen } from '@/store/productosSlice';

export default function Resumen() {
  const dispatch = useAppDispatch();
  const r = useAppSelector((s) => s.productos.resumen);
  useEffect(() => { dispatch(cargarResumen()); }, [dispatch]);

  const tarjetas = r ? [
    { n: r.productos, t: 'productos cargados', sub: `${r.visibles} visibles en la tienda` },
    { n: r.unidades, t: 'unidades en stock', sub: 'sumando todos los talles' },
    { n: r.stockBajo, t: 'con últimas unidades', sub: '3 o menos en total' },
    { n: r.sinStock, t: 'sin stock', sub: 'se muestran al final del catálogo' },
  ] : [];

  return (
    <div className="flex max-w-[1100px] flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="titulo text-5xl md:text-6xl">Resumen</h1>
        <Link href="/productos/nuevo" className="btn-solid">+ Cargar producto nuevo</Link>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {r ? tarjetas.map((c) => (
          <div key={c.t} className="bg-chalk p-4">
            <b className="block font-display text-5xl font-black tabular-nums leading-none">{c.n}</b>
            <span className="mt-1 block text-sm font-semibold">{c.t}</span>
            <span className="text-xs opacity-60">{c.sub}</span>
          </div>
        )) : Array.from({ length: 4 }, (_, i) => <div key={i} className="h-28 animate-pulse bg-chalk" />)}
      </div>
      <section>
        <h2 className="titulo mb-3 text-3xl">Para reponer</h2>
        {r && r.stockBajoLista.length === 0 && <p className="text-sm opacity-70">No hay prendas con stock bajo.</p>}
        <div className="flex flex-col divide-y divide-chalk2 border-y border-chalk2">
          {r?.stockBajoLista.map((p) => {
            const f = p.colores[0]?.fotos[0];
            return (
              <Link key={p.id} href={`/productos/${p.id}`} className="grid grid-cols-[48px_1fr_auto] items-center gap-3 py-2 hover:bg-chalk">
                {f ? <img src={f.url} alt="" className="h-[62px] w-12 object-cover" style={{ objectPosition: f.encuadre }} /> : <div className="h-[62px] w-12 bg-chalk2" />}
                <span><b className="block text-sm">{p.nombre}</b><span className="text-xs opacity-60">{p.categoria}</span></span>
                <span className="pastilla bg-warnbg text-warn">{p.stockTotal} u.</span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
