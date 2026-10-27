'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { cargarProducto } from '@/store/catalogoSlice';
import ComprarProducto from '@/components/ComprarProducto';
import PrecioYPagos from '@/components/MediosPago';
import EnvioYGarantias from '@/components/Envios';
import Recomendados from '@/components/Recomendados';
import { pesos, fotoTam, fotoSet } from '@/lib/formato';
import type { ColorProducto } from '@/lib/types';

export default function DetalleProducto({ slug }: { slug: string }) {
  const dispatch = useAppDispatch();
  const { detalle: p, estadoDetalle, errorDetalle } = useAppSelector((s) => s.catalogo);
  const [color, setColor] = useState<ColorProducto | null>(null);
  const [fotoIdx, setFotoIdx] = useState(0);
  const cambiarColor = useCallback((c: ColorProducto) => { setColor(c); setFotoIdx(0); }, []);

  useEffect(() => { dispatch(cargarProducto(slug)); }, [slug, dispatch]);
  useEffect(() => { if (p && p.slug === slug) document.title = `${p.nombre} · ASTUTODN`; }, [p, slug]);

  if (estadoDetalle === 'error') {
    return (
      <div className="wrap flex flex-col items-start gap-4 py-24">
        <b className="titulo text-6xl">No la encontramos</b>
        <p className="m-0 opacity-80">{errorDetalle}</p>
        <Link href="/catalogo" className="btn-ghost">Volver al catálogo</Link>
      </div>
    );
  }
  if (!p || p.slug !== slug) {
    return (
      <div className="wrap grid gap-8 py-12 lg:grid-cols-2">
        <div className="aspect-[3/4] animate-pulse bg-chalk2" />
        <div className="flex flex-col gap-4"><div className="h-16 w-3/4 animate-pulse bg-chalk2" /><div className="h-8 w-1/3 animate-pulse bg-chalk2" /></div>
      </div>
    );
  }

  const fotos = color?.fotos ?? p.colores[0]?.fotos ?? [];
  const foto = fotos[Math.min(fotoIdx, Math.max(0, fotos.length - 1))];

  return (
    <>
    <section className="py-8 lg:py-14">
      <div className="wrap">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-[72px_1fr]">
            <div className="order-2 flex gap-2 md:order-1 md:flex-col">
              {fotos.length > 1 && fotos.map((f, i) => (
                <button key={f.id} onClick={() => setFotoIdx(i)} aria-label={`Foto ${i + 1}`} aria-current={i === fotoIdx}
                  className={`aspect-[3/4] w-14 overflow-hidden transition-opacity md:w-auto ${i === fotoIdx ? 'opacity-100 outline outline-[1.5px] outline-offset-2 outline-ink' : 'opacity-50 hover:opacity-80'}`}>
                  <img src={fotoTam(f.url, 480)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" style={{ objectPosition: f.encuadre }} />
                </button>
              ))}
            </div>
            <div className={`order-1 aspect-[3/4] overflow-hidden bg-chalk2 md:order-2 ${fotos.length > 1 ? '' : 'md:col-span-2'}`}>
              {foto && <img key={foto.id} src={fotoTam(foto.url, 1080)} srcSet={fotoSet(foto.url, [1080], true)} sizes="(min-width: 1024px) 50vw, 360px" decoding="async" alt={`${p.nombre}, color ${color?.nombre ?? ''}`} className="h-full w-full animate-subir object-cover" style={{ objectPosition: foto.encuadre }} />}
            </div>
          </div>

          <div className="flex flex-col gap-6 lg:sticky lg:top-24 lg:self-start">
            <div>
              <h1 className="titulo text-[clamp(44px,5vw,76px)]">{p.nombre}</h1>
            </div>
            <div className="text-[34px] font-extrabold leading-none tracking-tight">
              {p.precioOferta ? (<><s className="mr-2 text-base opacity-50">{pesos(p.precio)}</s><span className="text-sale">{pesos(p.precioOferta)}</span> <span className="ml-1 bg-sale px-1.5 py-0.5 text-xs text-white">−{p.descuento}%</span></>) : pesos(p.precio)}
            </div>
            <PrecioYPagos precio={p.precioOferta ?? p.precio} />
            {p.descripcion && <p className="m-0 max-w-[52ch] opacity-85">{p.descripcion}</p>}
            <ComprarProducto p={p} onColor={cambiarColor} />
            <EnvioYGarantias precio={p.precioOferta ?? p.precio} />
            {p.detalles.length > 0 && (
              <ul className="m-0 flex list-none flex-col gap-1.5 border-t border-chalk2 p-0 pt-4 text-sm">
                {p.detalles.map((d) => <li key={d}>— {d}</li>)}
              </ul>
            )}
          </div>
        </div>
      </div>
    </section>
    <Recomendados p={p} />
    </>
  );
}
