'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { cerrarSesion, restaurar } from '@/store/authSlice';
import { TIENDA_URL } from '@/lib/formato';

const LINKS = [
  { href: '/', texto: 'Resumen' },
  { href: '/pedidos', texto: 'Pedidos' },
  { href: '/productos', texto: 'Productos y stock' },
  { href: '/productos/nuevo', texto: '+ Nuevo producto' },
  { href: '/importar', texto: 'Importar stock' },
  { href: '/fotos', texto: 'Fotos masivas' },
  { href: '/secciones', texto: 'Secciones' },
  { href: '/arrepentimientos', texto: 'Arrepentimientos' },
];

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const ruta = usePathname();
  const { sesion, lista } = useAppSelector((s) => s.auth);

  useEffect(() => { dispatch(restaurar()); }, [dispatch]);
  useEffect(() => { if (lista && !sesion) router.replace('/login'); }, [lista, sesion, router]);

  if (!lista || !sesion) return <div className="grid min-h-screen place-items-center text-sm opacity-60">Cargando…</div>;

  return (
    <div className="min-h-screen md:grid md:grid-cols-[240px_1fr]">
      <aside className="flex flex-col gap-1 bg-ink p-4 text-paper md:sticky md:top-0 md:h-screen md:p-6">
        <div className="mb-4 flex items-center justify-between md:block">
          <div>
            <b className="titulo text-3xl">ASTUTODN</b>
            <span className="etiqueta block opacity-60">Panel del local</span>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto md:flex-col" aria-label="Panel">
          {LINKS.map((l) => {
            const activo = l.href === '/' ? ruta === '/' : ruta === l.href || (l.href === '/productos' && ruta.startsWith('/productos/') && ruta !== '/productos/nuevo');
            return (
              <Link key={l.href} href={l.href} className={`whitespace-nowrap px-3 py-2.5 text-sm font-semibold transition-colors ${activo ? 'bg-paper text-ink' : 'hover:bg-white/10'}`}>{l.texto}</Link>
            );
          })}
        </nav>
        <div className="mt-auto hidden flex-col gap-3 pt-6 text-sm md:flex">
          <a href={TIENDA_URL} target="_blank" rel="noopener noreferrer" className="opacity-80 hover:opacity-100">Ver la tienda ↗</a>
          <span className="opacity-60">{sesion.nombre}</span>
          <button onClick={() => { dispatch(cerrarSesion()); router.replace('/login'); }} className="self-start underline underline-offset-4 opacity-80 hover:opacity-100">Cerrar sesión</button>
        </div>
      </aside>
      <main className="min-w-0 p-4 md:p-10">{children}</main>
    </div>
  );
}
