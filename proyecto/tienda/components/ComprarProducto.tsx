'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { agregar } from '@/store/carritoSlice';
import { abrirCarrito, avisar } from '@/store/uiSlice';
import { colorInicial, precioFinal } from '@/lib/formato';
import type { ColorProducto, Producto } from '@/lib/types';

/** Selector de color, talle y cantidad + "Agregar al carrito". Lo usan la ficha y la vista rápida. */
export default function ComprarProducto({ p, onColor, alAgregar }: {
  p: Producto;
  onColor?: (c: ColorProducto) => void;
  alAgregar?: () => void;
}) {
  const dispatch = useAppDispatch();
  const enCarrito = useAppSelector((s) => s.carrito.items);
  const [colorId, setColorId] = useState<number | null>(colorInicial(p)?.id ?? null);
  const [talle, setTalle] = useState<string | null>(null);
  const [cantidad, setCantidad] = useState(1);
  const [error, setError] = useState('');
  const [sacudir, setSacudir] = useState(0);

  // Accesorios: solo se muestran los talles que realmente tiene (ej. gorra = "Único"), y si hay uno solo se elige solo
  const accesorio = p.categoriaSlug === 'accesorios';
  const talles = useMemo(() => (accesorio ? p.talles.filter((t) => p.colores.some((c) => (c.stock[t] ?? 0) > 0)) : p.talles), [p, accesorio]);
  const talleUnico = accesorio && talles.length === 1 ? talles[0] : null;

  useEffect(() => { setColorId(colorInicial(p)?.id ?? null); setTalle(talleUnico); setCantidad(1); setError(''); }, [p, talleUnico]);

  const color = useMemo(() => p.colores.find((c) => c.id === colorId) ?? colorInicial(p), [p, colorId]);
  useEffect(() => { if (color) onColor?.(color); }, [color, onColor]);
  if (!color) return null;

  const yaEnCarrito = (t: string) => enCarrito.filter((i) => i.productoId === p.id && i.colorId === color.id && i.talle === t).reduce((a, i) => a + i.cantidad, 0);
  const disponible = talle ? (color.stock[talle] ?? 0) - yaEnCarrito(talle) : 0;
  const agotado = p.estadoStock === 'AGOTADO';

  const sumar = () => {
    if (!talle) { setError('Elegí un talle para agregarlo al carrito.'); setSacudir((n) => n + 1); return; }
    if (cantidad > disponible) { setError(disponible > 0 ? `Solo quedan ${disponible} en este talle.` : 'Ya tenés en el carrito todas las unidades de este talle.'); return; }
    dispatch(agregar({
      clave: `${p.id}|${color.id}|${talle}`, productoId: p.id, slug: p.slug, nombre: p.nombre,
      colorId: color.id, color: color.nombre, talle, cantidad, precio: precioFinal(p),
      foto: color.fotos[0]?.url ?? null, encuadre: color.fotos[0]?.encuadre ?? '50% 35%', maximo: color.stock[talle] ?? 0,
    }));
    dispatch(avisar({ texto: `${p.nombre} · ${color.nombre} · talle ${talle} agregado`, foto: color.fotos[0]?.url ?? null }));
    alAgregar?.();
    dispatch(abrirCarrito());
    setCantidad(1);
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <div className="flex flex-wrap gap-2.5">
          {p.colores.map((c) => (
            <button key={c.id} onClick={() => { setColorId(c.id); setTalle(null); setError(''); }} title={c.nombre} aria-label={c.nombre} aria-pressed={c.id === color.id}
              className={`h-9 w-9 rounded-full border border-black/20 transition-transform hover:scale-110 ${c.id === color.id ? 'ring-[1.5px] ring-ink ring-offset-2 ring-offset-paper' : ''}`} style={{ background: c.hex }} />
          ))}
        </div>
      </div>

      {agotado ? (
        <div className="bg-ink px-4 py-3 text-sm text-paper">Esta prenda está sin stock por ahora. Consultanos por Instagram si vuelve a entrar.</div>
      ) : (
        <>
          <div>
            <div key={sacudir} className={`flex flex-wrap gap-1.5 ${sacudir ? 'animate-[sacudir_.45s]' : ''}`}>
              {talles.map((t) => (
                <button key={t} className="talle h-12 min-w-[54px]" aria-pressed={talle === t} disabled={(color.stock[t] ?? 0) <= 0}
                  aria-label={(color.stock[t] ?? 0) <= 0 ? `Talle ${t} sin stock` : `Talle ${t}`}
                  onClick={() => { setTalle(t); setCantidad(1); setError(''); }}>{t}</button>
              ))}
            </div>
            <p className="mt-2 min-h-[1em] text-sm opacity-75">{talle && disponible > 0 && disponible <= 3 ? `Quedan ${disponible} en este talle.` : talle && disponible <= 0 ? 'Ya tenés en el carrito todas las unidades de este talle.' : ''}</p>
            {error && <p className="m-0 text-sm text-sale" role="alert">{error}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center border-[1.5px] border-chalk2">
              <button className="h-12 w-11 text-lg" onClick={() => setCantidad((c) => Math.max(1, c - 1))} aria-label="Restar">−</button>
              <span className="min-w-[30px] text-center font-mono">{cantidad}</span>
              <button className="h-12 w-11 text-lg" onClick={() => setCantidad((c) => Math.min(9, talle ? Math.max(1, Math.min(c + 1, disponible)) : c + 1))} aria-label="Sumar">+</button>
            </div>
            <button onClick={sumar} className="btn-solid flex-1">Agregar al carrito</button>
          </div>
        </>
      )}
    </div>
  );
}
