'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { cambiarVisible, cargarLista, eliminarProducto } from '@/store/productosSlice';
import { avisar } from '@/store/uiSlice';
import { pesos } from '@/lib/formato';
import type { Producto } from '@/lib/types';

function Pastilla({ p }: { p: Producto }) {
  if (p.stockTotal === 0) return <span className="pastilla bg-ink text-paper">Sin stock</span>;
  if (p.estadoStock === 'ULTIMAS') return <span className="pastilla bg-warnbg text-warn">{p.stockTotal} u.</span>;
  return <span className="pastilla bg-okbg text-ok">{p.stockTotal} u.</span>;
}

export default function Productos() {
  const dispatch = useAppDispatch();
  const { lista, estadoLista, error } = useAppSelector((s) => s.productos);
  const [q, setQ] = useState('');
  const [filtro, setFiltro] = useState<'todos' | 'bajo' | 'sin' | 'ocultos'>('todos');

  const [sel, setSel] = useState<Set<number>>(new Set());
  const [borrando, setBorrando] = useState(false);

  useEffect(() => { dispatch(cargarLista()); }, [dispatch]);

  const visibles = useMemo(() => {
    const n = q.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    return lista.filter((p) =>
      (!n || (p.nombre + ' ' + p.categoria).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().includes(n)) &&
      (filtro === 'todos' || (filtro === 'bajo' && p.estadoStock === 'ULTIMAS') || (filtro === 'sin' && p.stockTotal === 0) || (filtro === 'ocultos' && !p.visible)));
  }, [lista, q, filtro]);

  const idsVisibles = visibles.map((p) => p.id);
  const todosMarcados = idsVisibles.length > 0 && idsVisibles.every((id) => sel.has(id));
  const marcar = (id: number) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const marcarTodos = () => setSel((s) => { const n = new Set(s); idsVisibles.forEach((id) => (todosMarcados ? n.delete(id) : n.add(id))); return n; });

  const borrarSeleccion = async () => {
    const ids = [...sel];
    if (!ids.length) return;
    if (!window.confirm(`¿Borrar ${ids.length} producto${ids.length > 1 ? 's' : ''}? Se eliminan con sus fotos y stock. No se puede deshacer.`)) return;
    setBorrando(true);
    let ok = 0; let fallo = '';
    for (const id of ids) {
      const r = await dispatch(eliminarProducto(id));
      if (eliminarProducto.fulfilled.match(r)) ok++; else fallo = String(r.payload);
    }
    setBorrando(false);
    setSel(new Set());
    dispatch(avisar(fallo ? { texto: `Se borraron ${ok}. Error: ${fallo}`, tipo: 'error' } : { texto: `${ok} producto${ok > 1 ? 's' : ''} borrado${ok > 1 ? 's' : ''}` }));
  };

  const alternar = async (p: Producto) => {
    const r = await dispatch(cambiarVisible({ id: p.id, visible: !p.visible }));
    dispatch(avisar(cambiarVisible.fulfilled.match(r) ? { texto: p.visible ? 'Oculto en la tienda' : 'Visible en la tienda' } : { texto: String(r.payload), tipo: 'error' }));
  };

  return (
    <div className="flex max-w-[1200px] flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="titulo text-5xl md:text-6xl">Productos y stock</h1>
        <Link href="/productos/nuevo" className="btn-solid">+ Nuevo producto</Link>
      </div>
      <div className="flex flex-wrap gap-2.5">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar producto…" className="input max-w-sm flex-1" aria-label="Buscar producto" />
        {([['todos', 'Todos'], ['bajo', 'Últimas unidades'], ['sin', 'Sin stock'], ['ocultos', 'Ocultos']] as const).map(([k, t]) => (
          <button key={k} onClick={() => setFiltro(k)} className={`btn ${filtro === k ? 'border-ink bg-ink text-paper' : 'border-ink/25'}`}>{t}</button>
        ))}
      </div>
      {sel.size > 0 && (
        <div className="sticky top-2 z-20 flex flex-wrap items-center justify-between gap-3 border border-ink bg-ink px-4 py-3 text-paper">
          <span className="text-sm"><b>{sel.size}</b> seleccionado{sel.size > 1 ? 's' : ''}</span>
          <div className="flex gap-2">
            <button onClick={() => setSel(new Set())} className="btn border-paper/40 text-paper">Cancelar</button>
            <button onClick={borrarSeleccion} disabled={borrando} className="btn border-sale bg-sale text-paper">{borrando ? 'Borrando…' : 'Borrar seleccionados'}</button>
          </div>
        </div>
      )}
      {estadoLista === 'error' && <p className="text-sale">{error}</p>}
      <div className="overflow-x-auto border border-chalk2 bg-white">
        <table className="w-full min-w-[720px] border-collapse text-sm">
          <thead>
            <tr className="etiqueta border-b border-chalk2 text-left opacity-70">
              <th className="w-10 p-3"><input type="checkbox" checked={todosMarcados} onChange={marcarTodos} className="h-[18px] w-[18px] cursor-pointer accent-ink" aria-label="Seleccionar todos" /></th>
              <th className="p-3 font-medium">Producto</th><th className="p-3 font-medium">Categoría</th><th className="p-3 font-medium">Precio</th>
              <th className="p-3 font-medium">Stock</th><th className="p-3 font-medium">Ingreso</th><th className="p-3 font-medium">Visible</th><th className="p-3" />
            </tr>
          </thead>
          <tbody>
            {estadoLista === 'cargando' && lista.length === 0 && <tr><td colSpan={8} className="p-6 text-center opacity-60">Cargando…</td></tr>}
            {estadoLista === 'listo' && visibles.length === 0 && <tr><td colSpan={8} className="p-6 text-center opacity-60">No hay productos con ese filtro.</td></tr>}
            {visibles.map((p) => {
              const f = p.colores[0]?.fotos[0];
              return (
                <tr key={p.id} className={`border-b border-chalk2 last:border-0 hover:bg-paper ${sel.has(p.id) ? 'bg-paper' : ''} ${p.visible ? '' : 'opacity-60'}`}>
                  <td className="p-3"><input type="checkbox" checked={sel.has(p.id)} onChange={() => marcar(p.id)} className="h-[18px] w-[18px] cursor-pointer accent-ink" aria-label={`Seleccionar ${p.nombre}`} /></td>
                  <td className="p-2.5">
                    <Link href={`/productos/${p.id}`} className="flex items-center gap-3">
                      {f ? <img src={f.url} alt="" className="h-[62px] w-12 object-cover" style={{ objectPosition: f.encuadre }} /> : <div className="grid h-[62px] w-12 place-items-center bg-chalk2 text-[10px]">Sin foto</div>}
                      <span><b className="block">{p.nombre}</b><span className="text-xs opacity-60">{p.colores.map((c) => c.nombre).join(' · ')}</span></span>
                    </Link>
                  </td>
                  <td className="p-3">{p.categoria}</td>
                  <td className="p-3 font-mono tabular-nums">{p.precioOferta ? <><s className="mr-1 opacity-50">{pesos(p.precio)}</s>{pesos(p.precioOferta)}</> : pesos(p.precio)}</td>
                  <td className="p-3"><Pastilla p={p} /></td>
                  <td className="p-3 font-mono text-xs">{p.fechaIngreso.split('-').reverse().join('/')}</td>
                  <td className="p-3">
                    <label className="inline-flex cursor-pointer items-center gap-2">
                      <input type="checkbox" checked={p.visible} onChange={() => alternar(p)} className="h-[18px] w-[18px] accent-camel" aria-label={`Visible: ${p.nombre}`} />
                    </label>
                  </td>
                  <td className="p-3 text-right"><Link href={`/productos/${p.id}`} className="underline underline-offset-4">Editar</Link></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
