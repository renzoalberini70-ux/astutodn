'use client';

import { useAjustes, visible } from '@/components/useAjustes';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { selectCantidadCarrito } from '@/store';
import { abrirBuscador, abrirCarrito, alternarMenu } from '@/store/uiSlice';

// El menú lleva directo al catálogo del inicio, ya filtrado
const NAV = [
  { href: '/?categoria=remeras#catalogo', texto: 'Remeras' },
  { href: '/?categoria=chombas#catalogo', texto: 'Chombas' },
  { href: '/?categoria=buzos#catalogo', texto: 'Buzos' },
  { href: '/?categoria=camperas#catalogo', texto: 'Camperas' },
  { href: '/?categoria=camisas#catalogo', texto: 'Camisas' },
  { href: '/?categoria=pantalones#catalogo', texto: 'Pantalones' },
  { href: '/?categoria=bermudas#catalogo', texto: 'Bermudas' },
  { href: '/?categoria=accesorios#catalogo', texto: 'Accesorios' },
  { href: '/?oferta=1#catalogo', texto: 'Ofertas' },
];

export default function Header() {
  const ajustes = useAjustes();
  const nav = NAV.filter((n) => { const m = n.href.match(/categoria=([a-z0-9-]+)/); return !m || visible(ajustes, m[1]); });
  const dispatch = useAppDispatch();
  const cantidad = useAppSelector(selectCantidadCarrito);
  const menu = useAppSelector((s) => s.ui.menuAbierto);
  const [solido, setSolido] = useState(false);
  const [oculto, setOculto] = useState(false);

  useEffect(() => {
    let ultimo = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setSolido(y > 30);
      if (Math.abs(y - ultimo) > 6) { setOculto(y > ultimo && y > 500); ultimo = y; }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { document.body.style.overflow = menu ? 'hidden' : ''; }, [menu]);

  return (
    <>
      <header className={`sticky top-9 z-40 transition-all duration-500 ease-suave ${oculto && !menu ? '-translate-y-full' : ''} ${solido ? 'hdr-solido' : 'bg-transparent'}`}>
        <div className="wrap flex h-[68px] items-center gap-6">
          <Link href="/" className="leading-none no-underline" aria-label="ASTUTODN, inicio">
            <span className="font-display text-[28px] font-black tracking-wide">ASTUTODN</span>
            <small className="etiqueta mt-0.5 block text-[9px] tracking-[.3em] opacity-60">Astuto Urbano</small>
          </Link>
          <nav className="ml-auto hidden gap-7 lg:flex" aria-label="Principal">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className="group relative py-1.5 text-sm font-semibold no-underline">
                {n.texto}
                <span className="absolute inset-x-0 bottom-0 h-[1.5px] origin-right scale-x-0 bg-current transition-transform duration-300 group-hover:origin-left group-hover:scale-x-100" />
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1 lg:ml-0">
            <button onClick={() => dispatch(abrirBuscador())} className="grid h-11 w-11 place-items-center rounded-full hover:bg-black/10" aria-label="Buscar productos">
              <svg viewBox="0 0 24 24" className="h-[22px] w-[22px] fill-none stroke-current stroke-[1.6]"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
            </button>
            <button onClick={() => dispatch(abrirCarrito())} className="relative grid h-11 w-11 place-items-center rounded-full hover:bg-black/10" aria-label={`Abrir carrito (${cantidad} productos)`}>
              <svg viewBox="0 0 24 24" className="h-[22px] w-[22px] fill-none stroke-current stroke-[1.6]"><path d="M5 8h14l-1.2 12H6.2z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>
              {cantidad > 0 && <span className="absolute right-0.5 top-1 min-w-[18px] rounded-full bg-camel px-1.5 text-center text-[11px] font-semibold leading-[18px] text-white">{cantidad}</span>}
            </button>
            <button onClick={() => dispatch(alternarMenu())} className="grid h-11 w-11 place-items-center rounded-full hover:bg-black/10 lg:hidden" aria-label="Abrir menú" aria-expanded={menu}>
              <svg viewBox="0 0 24 24" className="h-[22px] w-[22px] fill-none stroke-current stroke-[1.6]"><path d="M3 8h18M3 16h18" /></svg>
            </button>
          </div>
        </div>
      </header>

      <div className={`fixed inset-0 z-50 flex flex-col bg-ink px-4 pb-8 pt-4 text-paper transition-[clip-path] duration-500 ease-suave ${menu ? '[clip-path:inset(0_0_0_0)]' : 'pointer-events-none [clip-path:inset(0_0_100%_0)]'}`} aria-hidden={!menu}>
        <div className="flex h-14 items-center justify-between">
          <span className="font-display text-[28px] font-black">ASTUTODN</span>
          <button onClick={() => dispatch(alternarMenu(false))} className="grid h-11 w-11 place-items-center" aria-label="Cerrar menú">
            <svg viewBox="0 0 24 24" className="h-[22px] w-[22px] fill-none stroke-current stroke-[1.6]"><path d="M5 5l14 14M19 5 5 19" /></svg>
          </button>
        </div>
        <nav className="mt-6 flex flex-col border-t border-white/15" aria-label="Menú móvil">
          {[{ href: '/#catalogo', texto: 'Todo' }, ...nav].map((n, i) => (
            <Link key={n.href} href={n.href} onClick={() => dispatch(alternarMenu(false))}
              style={{ transitionDelay: menu ? `${120 + i * 45}ms` : '0ms' }}
              className={`group flex items-center justify-between border-b border-white/15 py-[clamp(12px,2.2vh,18px)] no-underline transition-all duration-500 ease-suave ${menu ? 'translate-y-0 opacity-100' : 'translate-y-3 opacity-0'}`}>
              <span className="flex items-baseline gap-4">
                <span className="w-6 font-mono text-[11px] opacity-40">{String(i + 1).padStart(2, '0')}</span>
                <span className={`titulo text-[clamp(30px,8.5vw,44px)] leading-none tracking-[.01em] transition-colors group-hover:text-camelhi ${n.texto === 'Ofertas' ? 'text-camelhi' : ''}`}>{n.texto}</span>
              </span>
              <span className="text-xl opacity-40 transition-transform group-hover:translate-x-1" aria-hidden="true">→</span>
            </Link>
          ))}
        </nav>
        <p className="etiqueta mt-auto opacity-60">Federación, Entre Ríos · @astutodn</p>
      </div>
    </>
  );
}
