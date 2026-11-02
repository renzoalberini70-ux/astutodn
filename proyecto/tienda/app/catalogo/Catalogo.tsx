'use client';

import { useAjustes, visible } from '@/components/useAjustes';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { cargarCategorias, cargarProductos, filtrosVacios, limpiarFiltros, setFiltros } from '@/store/catalogoSlice';
import TarjetaProducto from '@/components/TarjetaProducto';
import { esRecarga } from '@/components/ArribaAlRecargar';


/** Catálogo con filtros. `embebido` = sección dentro del inicio (como en la demo), sin leer la URL. */
export default function Catalogo({ embebido = false }: { embebido?: boolean }) {
  const dispatch = useAppDispatch();
  const params = useSearchParams();
  const { categorias, productos, estado, error, filtros } = useAppSelector((s) => s.catalogo);
  const ajustes = useAjustes();
  const [texto, setTexto] = useState(filtros.q);
  const listo = useRef(false);
  const seccion = useRef<HTMLElement>(null);
  const primeraCarga = useRef(true);
  const irAlLlegar = useRef(false);

  // Lleva al comienzo del catálogo (descontando la barra de anuncios + el menú de arriba)
  const irAlCatalogo = (suave = true) => {
    const el = seccion.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - 104;
    if (Math.abs(window.scrollY - top) < 4) return;
    window.scrollTo({ top: Math.max(0, top), behavior: suave ? 'smooth' : 'auto' });
  };

  // Si se llegó con #catalogo desde otra página, bajamos cuando ya cargaron las prendas
  useEffect(() => { if (window.location.hash === '#catalogo' && !esRecarga()) irAlLlegar.current = true; }, []);
  useEffect(() => {
    if (estado === 'listo' && irAlLlegar.current) { irAlLlegar.current = false; irAlCatalogo(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [estado]);

  // Filtros iniciales desde la URL (?categoria=buzos&oferta=1&q=negro)
  useEffect(() => {
    dispatch(cargarCategorias());
    const q = params.get('q') ?? '';
    dispatch(setFiltros({ ...filtrosVacios, categoria: params.get('categoria') ?? '', q, oferta: params.get('oferta') === '1' }));
    setTexto(q);
    listo.current = true;
  }, [params, dispatch, embebido]);

  // Cada cambio de filtros vuelve a consultar al backend
  useEffect(() => {
    if (!listo.current) return;
    const t = setTimeout(() => dispatch(cargarProductos(filtros)), 120);
    // Al cambiar de categoría/oferta/búsqueda, siempre mostrar el comienzo del catálogo
    // (si no, al achicarse la lista la página queda al final, en el footer)
    if (primeraCarga.current) primeraCarga.current = false;
    else if (seccion.current && (window.location.hash === '#catalogo' || window.scrollY > seccion.current.offsetTop - 120)) irAlCatalogo();
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtros, dispatch]);

  // Búsqueda con espera para no consultar en cada tecla
  useEffect(() => {
    const t = setTimeout(() => { if (texto !== filtros.q) dispatch(setFiltros({ q: texto.trim() })); }, 300);
    return () => clearTimeout(t);
  }, [texto, filtros.q, dispatch]);

  const cantidadFiltros = filtros.talles.length + filtros.familias.length + (filtros.precioMax ? 1 : 0);
  const hayFiltros = cantidadFiltros > 0 || !!filtros.q || !!filtros.categoria || filtros.oferta;

  return (
    <section ref={seccion} id={embebido ? 'catalogo' : undefined} className={`scroll-mt-[104px] ${embebido ? 'pb-[clamp(48px,7vw,100px)] pt-8 lg:pt-12' : 'py-[clamp(48px,7vw,100px)]'}`}>
      <div className="wrap">
        <div className={`flex flex-wrap items-end justify-between gap-5 ${embebido ? 'mb-5' : 'mb-8'}`}>
          <div>
            {!embebido && <div className="etiqueta mb-4 flex items-center gap-3 opacity-75"><span className="h-[1.5px] w-7 bg-current" />Tienda online</div>}
            {(() => {
              const t = filtros.oferta ? 'Ofertas' : categorias.find((c) => c.slug === filtros.categoria)?.nombre ?? 'Catálogo';
              return embebido ? <h2 className="titulo text-[clamp(40px,5vw,72px)]">{t}</h2> : <h1 className="titulo text-[clamp(56px,9vw,140px)]">{t}</h1>;
            })()}
          </div>
          {!embebido && <p className="m-0 max-w-[38ch] opacity-80">Elegí una categoría o buscá una prenda. Tocala para ver talles y sumarla al carrito.</p>}
        </div>

        <div className="sticky top-9 z-30 -mx-4 flex flex-col gap-3.5 border-b-[1.5px] border-ink/15 bg-chalk px-4 py-3.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="flex min-h-[48px] min-w-0 flex-[1_1_260px] items-center gap-2.5 border-[1.5px] border-ink/25 px-3.5 focus-within:border-ink">
              <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0 fill-none stroke-current stroke-[1.8]"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
              <span className="sr-only">Buscar en el catálogo</span>
              <input id="q" type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar: buzo, chomba, jean…" className="h-[46px] min-w-0 flex-1 bg-transparent outline-none" autoComplete="off" />
            </label>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none]" role="group" aria-label="Categorías">
            <button className="chip" aria-pressed={!filtros.categoria && !filtros.oferta} onClick={() => dispatch(setFiltros({ categoria: '', oferta: false }))}>Todo</button>
            {categorias.filter((c) => visible(ajustes, c.slug)).map((c) => (
              <button key={c.id} className="chip" aria-pressed={filtros.categoria === c.slug && !filtros.oferta} onClick={() => dispatch(setFiltros({ categoria: c.slug, oferta: false }))}>{c.nombre}</button>
            ))}
            <button className="chip ml-2" aria-pressed={filtros.oferta} onClick={() => dispatch(setFiltros(filtros.oferta ? { oferta: false } : { oferta: true, categoria: '' }))}>% Ofertas</button>
          </div>
        </div>

        {hayFiltros ? (
          <div className="my-5 flex justify-end">
            <button onClick={() => { setTexto(''); dispatch(limpiarFiltros()); }} className="text-sm underline underline-offset-4">Ver todo</button>
          </div>
        ) : <div className="h-6" />}

        {estado === 'error' ? (
          <Vacio titulo="Sin conexión" texto={error ?? 'No pudimos cargar el catálogo.'} accion={() => dispatch(cargarProductos(filtros))} textoAccion="Reintentar" />
        ) : estado === 'listo' && productos.length === 0 ? (
          <Vacio titulo="Nada por acá" texto="No encontramos prendas con esa búsqueda. Probá con otra palabra o mirá todo el catálogo." accion={() => { setTexto(''); dispatch(limpiarFiltros()); }} textoAccion="Ver todo el catálogo" />
        ) : (
          <div className={`grid grid-cols-2 gap-x-2.5 gap-y-7 transition-opacity md:grid-cols-3 md:gap-x-5 md:gap-y-10 xl:grid-cols-4 ${estado === 'cargando' ? 'opacity-60' : ''}`}>
            {estado === 'inicial' || (estado === 'cargando' && productos.length === 0)
              ? Array.from({ length: 8 }, (_, i) => <div key={i} className="aspect-[3/4] animate-pulse bg-chalk2" />)
              : productos.flatMap((p, i) => {
                  const tarjeta = <TarjetaProducto key={p.id} p={p} indice={i} />;
                  // Bloque editorial como en la demo, solo con el catálogo completo sin filtros
                  if (i === 6 && !hayFiltros && productos.length > 8 && ajustes?.bannerCombo !== false) {
                    return [
                      <div key="combo" className="col-span-2 flex animate-subir flex-col justify-between gap-6 bg-ink p-[clamp(24px,3vw,44px)] text-paper">
                        <q className="titulo text-[clamp(36px,4.4vw,72px)] [quotes:none]">Remera + bermuda = combo ganador</q>
                        <button onClick={() => dispatch(setFiltros({ categoria: 'remeras', oferta: false }))} className="btn self-start border-paper hover:bg-paper hover:text-ink">Ver remeras →</button>
                      </div>,
                      tarjeta,
                    ];
                  }
                  return [tarjeta];
                })}
          </div>
        )}
      </div>
    </section>
  );
}

function Vacio({ titulo, texto, accion, textoAccion }: { titulo: string; texto: string; accion: () => void; textoAccion: string }) {
  return (
    <div className="flex max-w-[520px] flex-col items-start gap-4 py-16">
      <b className="titulo text-[clamp(44px,6vw,80px)]">{titulo}</b>
      <p className="m-0 opacity-80">{texto}</p>
      <button onClick={accion} className="btn-ghost">{textoAccion}</button>
    </div>
  );
}
