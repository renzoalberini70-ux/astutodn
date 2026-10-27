'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { abrirVista, cerrarBuscador } from '@/store/uiSlice';
import { tiendaApi } from '@/lib/api';
import { filtrosVacios } from '@/store/catalogoSlice';
import { pesos, precioFinal, fotoTam } from '@/lib/formato';
import type { Producto } from '@/lib/types';

const SUGERENCIAS = ['buzo', 'campera', 'chomba', 'jean', 'bermuda'];
const normalizar = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Buscador desplegable con resultados en vivo (como el de la demo). */
export default function Buscador() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const abierto = useAppSelector((s) => s.ui.buscadorAbierto);
  const [q, setQ] = useState('');
  const [todos, setTodos] = useState<Producto[] | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!abierto) return;
    setTimeout(() => input.current?.focus(), 120);
    if (!todos) tiendaApi.catalogo(filtrosVacios).then(setTodos).catch(() => setTodos([]));
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') dispatch(cerrarBuscador()); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [abierto, todos, dispatch]);

  const resultados = useMemo(() => {
    if (!todos) return [];
    const palabras = normalizar(q).split(/\s+/).filter(Boolean).map((w) => (w.length > 3 ? w.replace(/s$/, '') : w));
    const lista = palabras.length
      ? todos.filter((p) => { const t = normalizar([p.nombre, p.categoria, p.descripcion ?? '', ...p.colores.map((c) => c.nombre)].join(' ')); return palabras.every((w) => t.includes(w)); })
      : todos;
    return lista.slice(0, 8);
  }, [q, todos]);

  const irAlCatalogo = () => { dispatch(cerrarBuscador()); router.push(`/catalogo${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`); };

  return (
    <>
      <div onClick={() => dispatch(cerrarBuscador())} className={`fixed inset-0 z-50 bg-ink/50 transition-opacity duration-500 ${abierto ? 'opacity-100' : 'pointer-events-none opacity-0'}`} />
      <div aria-hidden={!abierto} className={`fixed inset-x-0 top-0 z-[56] max-h-[90vh] overflow-auto bg-paper px-4 pb-7 pt-5 text-ink transition-transform duration-500 ease-suave ${abierto ? 'translate-y-0' : 'invisible -translate-y-full'}`}>
        <div className="mx-auto max-w-site">
          <div className="flex items-center gap-3.5 border-b-2 border-ink">
            <label htmlFor="sq" className="sr-only">Buscar</label>
            <input id="sq" ref={input} type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') irAlCatalogo(); }}
              placeholder="¿Qué buscás?" autoComplete="off" className="titulo min-w-0 flex-1 bg-transparent py-2.5 text-[clamp(34px,6vw,72px)] outline-none placeholder:text-ink/30" />
            <button onClick={() => dispatch(cerrarBuscador())} className="grid h-11 w-11 place-items-center rounded-full hover:bg-ink/10" aria-label="Cerrar buscador">
              <svg viewBox="0 0 24 24" className="h-[22px] w-[22px] fill-none stroke-current stroke-[1.6]"><path d="M5 5l14 14M19 5 5 19" /></svg>
            </button>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="etiqueta opacity-60">Probá con</span>
            {SUGERENCIAS.map((s) => <button key={s} className="chip" onClick={() => { setQ(s); input.current?.focus(); }}>{s}</button>)}
          </div>
          <div className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4">
            {abierto && todos === null && Array.from({ length: 6 }, (_, i) => <div key={i} className="aspect-[3/4] animate-pulse bg-chalk2" />)}
            {todos && resultados.length === 0 && <p className="col-span-full m-0">Sin resultados para “{q}”. Probá con “buzo” o “jean”.</p>}
            {abierto && resultados.map((p) => {
              const f = p.colores[0]?.fotos[0];
              return (
                <button key={p.id} onClick={() => dispatch(abrirVista(p))} className="group flex flex-col gap-1.5 text-left">
                  <span className="block aspect-[3/4] w-full overflow-hidden bg-chalk2">
                    {f && <img src={fotoTam(f.url, 480)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" style={{ objectPosition: f.encuadre }} />}
                  </span>
                  <span className="text-sm font-semibold">{p.nombre}</span>
                  <span className="font-mono text-xs">{p.estadoStock === 'AGOTADO' ? 'Sin stock' : pesos(precioFinal(p))}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
