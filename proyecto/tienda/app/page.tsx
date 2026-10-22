'use client';

import { Suspense } from 'react';
import Catalogo from './catalogo/Catalogo';

/**
 * Inicio pensado para comprar rápido: portada corta (una pantalla) y debajo el catálogo completo.
 */
export default function Inicio() {
  return (
    <>
      {/* PORTADA */}
      <section aria-label="Portada" className="wrap relative pb-0 pt-1 lg:grid lg:grid-cols-12 lg:items-center lg:gap-10 lg:pb-10">
        <div className="relative -mx-4 h-[62vh] min-h-[420px] animate-revelar overflow-hidden bg-chalk2 lg:order-2 lg:col-span-6 lg:mx-0 lg:h-[clamp(460px,72vh,680px)]">
          <img src="/marca/campera-marron.jpg" alt="Modelo con campera canvas camel en el pasillo del local, con luz de tarde"
            className="h-full w-full object-cover" style={{ objectPosition: '50% 28%' }} fetchPriority="high" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent lg:hidden" />
          {/* Promo compacta en la esquina superior derecha (zona de fondo, sin tapar al modelo) */}
          <span className="absolute right-3 top-3 z-10 flex flex-col items-end gap-1 border border-white/15 bg-black/55 px-3 py-2 text-right text-white backdrop-blur-md lg:right-5 lg:top-5 lg:px-4 lg:py-2.5">
            <b className="font-display text-[20px] font-black uppercase leading-none tracking-[.02em] lg:text-[24px]">10% OFF</b>
            <span className="font-mono text-[8.5px] uppercase leading-none tracking-[.2em] text-white/80 lg:text-[10px]">Transferencia bancaria</span>
          </span>
        </div>

        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-4 px-4 pb-7 text-white lg:static lg:order-1 lg:col-span-6 lg:gap-6 lg:p-0 lg:text-ink">
          <span className="etiqueta opacity-80">Federación, Entre Ríos</span>
          <h1 className="titulo animate-subir text-[clamp(48px,7vw,108px)] leading-[.88]">Tu próxima versión empieza acá</h1>
          <p className="m-0 hidden max-w-[38ch] text-[clamp(16px,1.3vw,19px)] opacity-85 sm:block">Explorá nuestra colección de prendas seleccionadas para construir un estilo propio.</p>
          <div className="flex flex-wrap gap-3">
            <a href="#catalogo" className="btn-solid lg:px-8">Ver catálogo ↓</a>
            <a href="/?oferta=1#catalogo" className="btn border-current hover:bg-white hover:text-ink lg:hover:bg-ink lg:hover:text-paper">Ofertas</a>
          </div>
        </div>
      </section>


      {/* CATÁLOGO, directo debajo de la portada */}
      <Suspense fallback={<div id="catalogo" className="wrap py-24">Cargando catálogo…</div>}>
        <Catalogo embebido />
      </Suspense>
    </>
  );
}
