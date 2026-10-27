'use client';

import Link from 'next/link';
import type { Producto } from '@/lib/types';
import { colorInicial, pesos, fotoSet } from '@/lib/formato';
import { useTransferencia } from '@/components/MediosPago';

/** Versión liviana de la foto (480 px) para la grilla: carga y scrollea mucho más fluido. */
const miniatura = (url: string) => (url.startsWith('/api/fotos/') ? `${url}?w=480` : url);

/** Tarjeta de producto. Un clic abre la vista rápida; Ctrl/Cmd+clic abre la ficha en otra pestaña. */
export default function TarjetaProducto({ p, indice = 0 }: { p: Producto; indice?: number }) {
  const color = colorInicial(p);
  const foto = color?.fotos[0];
  const foto2 = color?.fotos[1];
  const agotado = p.estadoStock === 'AGOTADO';
  const transf = useTransferencia();
  const precio = p.precioOferta ?? p.precio;

  return (
    <article className={`group flex min-w-0 animate-subir flex-col gap-3 ${indice >= 8 ? 'tarjeta-lejana' : ''}`} style={{ animationDelay: `${Math.min(indice, 12) * 45}ms` }}>
      <div className="tarjeta-img relative aspect-[3/4] overflow-hidden bg-chalk2">
        <Link prefetch={false} href={`/producto/${p.slug}`} className="absolute inset-0 block" aria-label={`Ver ${p.nombre}`}>
          {foto && (
            <img src={miniatura(foto.url)} srcSet={fotoSet(foto.url, [480, 800, 1080])} sizes="(min-width: 1024px) 25vw, 50vw" alt={`${p.nombre}, color ${color?.nombre}`} loading="lazy" decoding="async" style={{ objectPosition: foto.encuadre }}
              className={`absolute inset-0 h-full w-full object-cover transition-transform duration-1000 ease-suave group-hover:scale-[1.045] ${agotado ? 'opacity-60 grayscale' : ''}`} />
          )}
          {foto2 && !agotado && (
            <img src={miniatura(foto2.url)} srcSet={fotoSet(foto2.url, [480, 800, 1080])} sizes="(min-width: 1024px) 25vw, 50vw" alt="" loading="lazy" decoding="async" style={{ objectPosition: foto2.encuadre }}
              className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
          )}
        </Link>
        <div className="pointer-events-none absolute left-2.5 top-2.5 z-[1] flex flex-wrap gap-1.5">
          {agotado ? <Etiqueta clase="bg-ink text-paper">Sin stock</Etiqueta> : (
            <>
              {p.nuevo && <Etiqueta clase="bg-camel text-white">Nuevo</Etiqueta>}
              {p.estadoStock === 'ULTIMAS' && <Etiqueta clase="bg-[#F2C14E] text-ink">Últimas unidades</Etiqueta>}
              {p.precioOferta ? <Etiqueta clase="bg-sale text-white">−{p.descuento}%</Etiqueta>
                : p.destacado && p.estadoStock !== 'ULTIMAS' ? <Etiqueta clase="bg-paper text-ink">Destacado</Etiqueta> : null}
            </>
          )}
        </div>
      </div>
      <div className="grid grid-cols-1 items-baseline gap-x-3 gap-y-0.5 sm:grid-cols-[1fr_auto]">
        <Link prefetch={false} href={`/producto/${p.slug}`} className="text-[15px] font-semibold leading-tight no-underline">{p.nombre}</Link>
        <span className="whitespace-nowrap font-mono text-sm tabular-nums sm:text-right">
          {p.precioOferta ? (<><s className="mr-1.5 text-xs opacity-50">{pesos(p.precio)}</s><span className="text-sale">{pesos(p.precioOferta)}</span></>) : pesos(p.precio)}
        </span>
        {transf && (
          <span className="text-[13px] font-semibold text-[#E4362B] sm:col-span-2">
            {pesos(Math.round(precio * (100 - transf.descuento) / 100))} <span className="font-normal">con transferencia bancaria</span>
          </span>
        )}
        <span className="etiqueta text-[11px] opacity-60">{p.categoria}</span>
        <span className="flex gap-1.5 sm:justify-end">
          {p.colores.map((c) => <i key={c.id} title={c.nombre} className="h-3 w-3 rounded-full border border-black/20" style={{ background: c.hex }} />)}
        </span>
      </div>
    </article>
  );
}

function Etiqueta({ children, clase }: { children: React.ReactNode; clase: string }) {
  return <span className={`font-mono text-[10px] uppercase tracking-[.12em] px-[7px] py-[5px] ${clase}`}>{children}</span>;
}
