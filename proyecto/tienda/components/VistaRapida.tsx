'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { cerrarVista } from '@/store/uiSlice';
import ComprarProducto from './ComprarProducto';
import PrecioYPagos from '@/components/MediosPago';
import EnvioYGarantias from '@/components/Envios';
import { pesos, fotoTam, fotoSet } from '@/lib/formato';
import type { ColorProducto } from '@/lib/types';

/** Vista rápida de un producto sin salir de la página (como el modal de la demo). */
export default function VistaRapida() {
  const dispatch = useAppDispatch();
  const p = useAppSelector((s) => s.ui.vistaRapida);
  const [color, setColor] = useState<ColorProducto | null>(null);
  const [foto, setFoto] = useState(0);
  const cerrar = useCallback(() => dispatch(cerrarVista()), [dispatch]);
  const cambiarColor = useCallback((c: ColorProducto) => { setColor(c); setFoto(0); }, []);

  useEffect(() => {
    if (!p) return;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') cerrar(); };
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey); };
  }, [p, cerrar]);

  const fotos = color?.fotos ?? [];
  const actual = fotos[Math.min(foto, Math.max(0, fotos.length - 1))];

  return (
    <div className={`fixed inset-0 z-[58] grid place-items-end transition-[visibility] md:place-items-center md:p-6 ${p ? 'visible' : 'invisible'}`} aria-hidden={!p}>
      <div onClick={cerrar} className={`absolute inset-0 bg-ink/50 transition-opacity duration-500 ${p ? 'opacity-100' : 'opacity-0'}`} />
      {p && (
        <div role="dialog" aria-modal="true" aria-labelledby="vrTitulo"
          className="relative grid max-h-[92vh] w-full animate-subir grid-cols-1 overflow-auto bg-paper text-ink md:max-h-[calc(100vh-48px)] md:max-w-[1080px] md:grid-cols-[1.1fr_1fr]">
          <div className="grid grid-cols-1 gap-2.5 bg-chalk p-3.5 md:grid-cols-[72px_1fr]">
            <div className="order-2 flex gap-2 md:order-1 md:flex-col">
              {fotos.length > 1 && fotos.map((f, i) => (
                <button key={f.id} onClick={() => setFoto(i)} aria-label={`Foto ${i + 1}`} aria-current={i === foto}
                  className={`aspect-[3/4] w-14 overflow-hidden md:w-auto ${i === foto ? 'outline outline-[1.5px] outline-offset-2 outline-ink' : 'opacity-55'}`}>
                  <img src={fotoTam(f.url, 480)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" style={{ objectPosition: f.encuadre }} />
                </button>
              ))}
            </div>
            <div className={`order-1 aspect-[4/5] overflow-hidden md:order-2 md:aspect-[3/4] ${fotos.length > 1 ? '' : 'md:col-span-2'}`}>
              {actual && <img key={actual.id} src={fotoTam(actual.url, 1080)} srcSet={fotoSet(actual.url, [1080], true)} sizes="(min-width: 1024px) 50vw, 360px" decoding="async" alt={`${p.nombre}, color ${color?.nombre}`} className="h-full w-full animate-subir object-cover" style={{ objectPosition: actual.encuadre }} />}
            </div>
          </div>
          <div className="relative flex flex-col gap-5 p-6 md:p-10">
            <button onClick={cerrar} className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full hover:bg-ink/10" aria-label="Cerrar">
              <svg viewBox="0 0 24 24" className="h-[22px] w-[22px] fill-none stroke-current stroke-[1.6]"><path d="M5 5l14 14M19 5 5 19" /></svg>
            </button>
            <div>
              <h3 id="vrTitulo" className="titulo pr-11 text-[clamp(40px,4.4vw,64px)]">{p.nombre}</h3>
            </div>
            <div className="text-[34px] font-extrabold leading-none tracking-tight">
              {p.precioOferta ? (<><s className="mr-2 text-base opacity-50">{pesos(p.precio)}</s><span className="text-sale">{pesos(p.precioOferta)}</span></>) : pesos(p.precio)}
            </div>
            <PrecioYPagos precio={p.precioOferta ?? p.precio} />
            {p.descripcion && <p className="m-0 max-w-[52ch] opacity-85">{p.descripcion}</p>}
            <ComprarProducto p={p} onColor={cambiarColor} alAgregar={cerrar} />
            <EnvioYGarantias precio={p.precioOferta ?? p.precio} />
            {p.detalles.length > 0 && (
              <ul className="m-0 flex list-none flex-col gap-1.5 border-t border-chalk2 p-0 pt-4 text-sm">{p.detalles.map((d) => <li key={d}>— {d}</li>)}</ul>
            )}
            <Link href={`/producto/${p.slug}`} onClick={cerrar} className="text-sm underline underline-offset-4">Ver la ficha completa →</Link>
          </div>
        </div>
      )}
    </div>
  );
}
