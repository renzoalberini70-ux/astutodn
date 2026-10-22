'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  cargarCategorias, cargarProducto, eliminarFoto, eliminarProducto, guardarProducto, hacerPrincipal, limpiarActual, subirFotos,
} from '@/store/productosSlice';
import { avisar } from '@/store/uiSlice';
import { FAMILIAS, TIENDA_URL, hoyISO, pesos } from '@/lib/formato';
import type { Producto, ProductoRequest } from '@/lib/types';

interface ColorBorrador { clave: string; id: number | null; nombre: string; hex: string; familia: string; stock: Record<string, string> }
interface Borrador {
  nombre: string; categoriaId: number | null; descripcion: string; detalles: string;
  precio: string; precioOferta: string; destacado: boolean; visible: boolean; fechaIngreso: string;
  colores: ColorBorrador[];
}

const nuevaClave = () => Math.random().toString(36).slice(2);
const colorVacio = (): ColorBorrador => ({ clave: nuevaClave(), id: null, nombre: '', hex: '#1B1A19', familia: 'negro', stock: {} });

const vacio = (): Borrador => ({
  nombre: '', categoriaId: null, descripcion: '', detalles: '', precio: '', precioOferta: '',
  destacado: false, visible: true, fechaIngreso: hoyISO(), colores: [{ ...colorVacio(), nombre: 'Negro' }],
});

const desdeProducto = (p: Producto): Borrador => ({
  nombre: p.nombre, categoriaId: p.categoriaId, descripcion: p.descripcion ?? '', detalles: p.detalles.join('\n'),
  precio: String(p.precio), precioOferta: p.precioOferta ? String(p.precioOferta) : '',
  destacado: p.destacado, visible: p.visible, fechaIngreso: p.fechaIngreso,
  colores: p.colores.map((c) => ({
    clave: String(c.id), id: c.id, nombre: c.nombre, hex: c.hex, familia: c.familia,
    stock: Object.fromEntries(Object.entries(c.stock).map(([t, n]) => [t, String(n)])),
  })),
});

const soloNumero = (s: string) => s.replace(/\D/g, '');

export default function FormularioProducto({ id }: { id: number | null }) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { categorias, actual, estadoActual, guardando, error } = useAppSelector((s) => s.productos);
  const [b, setB] = useState<Borrador>(vacio);
  const [msg, setMsg] = useState<{ texto: string; tipo: 'ok' | 'error' } | null>(null);
  const [subiendo, setSubiendo] = useState<number | null>(null);
  const reiniciar = useRef(true);

  useEffect(() => {
    dispatch(cargarCategorias());
    reiniciar.current = true;
    if (id) dispatch(cargarProducto(id)); else { dispatch(limpiarActual()); setB(vacio()); }
  }, [id, dispatch]);

  // El borrador se rellena con lo que devuelve el servidor solo al cargar o al guardar (no al subir fotos)
  useEffect(() => {
    if (actual && actual.id === id && reiniciar.current) {
      setB(desdeProducto(actual));
      reiniciar.current = false;
    }
  }, [actual, id]);

  useEffect(() => {
    if (!id && b.categoriaId === null && categorias.length) setB((x) => ({ ...x, categoriaId: categorias[0].id }));
  }, [categorias, id, b.categoriaId]);

  const categoria = categorias.find((c) => c.id === b.categoriaId);
  const talles = useMemo(() => categoria?.talles ?? [], [categoria]);
  const totalStock = b.colores.reduce((a, c) => a + talles.reduce((x, t) => x + (parseInt(c.stock[t] || '0', 10) || 0), 0), 0);

  const set = <K extends keyof Borrador>(k: K, v: Borrador[K]) => setB((x) => ({ ...x, [k]: v }));
  const setColor = (clave: string, cambios: Partial<ColorBorrador>) =>
    setB((x) => ({ ...x, colores: x.colores.map((c) => (c.clave === clave ? { ...c, ...cambios } : c)) }));
  const setStock = (clave: string, talle: string, v: string) =>
    setB((x) => ({ ...x, colores: x.colores.map((c) => (c.clave === clave ? { ...c, stock: { ...c.stock, [talle]: soloNumero(v).slice(0, 4) } } : c)) }));

  const validar = (): string | null => {
    if (!b.nombre.trim()) return 'Ponele un nombre al producto.';
    if (!b.categoriaId) return 'Elegí una categoría.';
    const precio = parseInt(b.precio, 10) || 0;
    const oferta = parseInt(b.precioOferta, 10) || 0;
    if (precio <= 0) return 'Poné un precio mayor a 0.';
    if (oferta && oferta >= precio) return 'El precio de oferta tiene que ser menor al precio.';
    if (!b.colores.length) return 'Agregá al menos un color.';
    const nombres = b.colores.map((c) => c.nombre.trim().toLowerCase());
    if (nombres.some((n) => !n)) return 'Cada color necesita un nombre.';
    if (new Set(nombres).size !== nombres.length) return 'Hay dos colores con el mismo nombre.';
    return null;
  };

  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    const problema = validar();
    if (problema) { setMsg({ texto: problema, tipo: 'error' }); return; }
    const data: ProductoRequest = {
      nombre: b.nombre.trim(), categoriaId: b.categoriaId!, descripcion: b.descripcion.trim(),
      detalles: b.detalles.split('\n').map((d) => d.trim()).filter(Boolean),
      precio: parseInt(b.precio, 10), precioOferta: parseInt(b.precioOferta, 10) || null,
      destacado: b.destacado, visible: b.visible, fechaIngreso: b.fechaIngreso || hoyISO(),
      colores: b.colores.map((c) => ({
        id: c.id, nombre: c.nombre.trim(), hex: c.hex.toUpperCase(), familia: c.familia,
        stock: Object.fromEntries(talles.map((t) => [t, parseInt(c.stock[t] || '0', 10) || 0])),
      })),
    };
    reiniciar.current = true;
    const r = await dispatch(guardarProducto({ id, data }));
    if (guardarProducto.fulfilled.match(r)) {
      const p = r.payload as Producto;
      if (!id) {
        dispatch(avisar({ texto: 'Producto creado. Ahora subí las fotos de cada color.' }));
        router.replace(`/productos/${p.id}`);
      } else {
        setMsg({ texto: 'Guardado. La tienda ya muestra los cambios.', tipo: 'ok' });
        dispatch(avisar({ texto: 'Cambios guardados' }));
      }
    } else {
      reiniciar.current = false;
      setMsg({ texto: String(r.payload ?? 'No se pudo guardar'), tipo: 'error' });
    }
  };

  const subir = async (colorId: number, archivos: FileList | null) => {
    if (!id || !archivos?.length) return;
    setSubiendo(colorId);
    const r = await dispatch(subirFotos({ productoId: id, colorId, archivos: Array.from(archivos) }));
    setSubiendo(null);
    dispatch(avisar(subirFotos.fulfilled.match(r) ? { texto: 'Fotos subidas' } : { texto: String(r.payload), tipo: 'error' }));
  };

  const borrarFoto = async (fotoId: number) => {
    if (!id || !window.confirm('¿Eliminar esta foto? No se puede deshacer.')) return;
    const r = await dispatch(eliminarFoto({ productoId: id, fotoId }));
    if (!eliminarFoto.fulfilled.match(r)) dispatch(avisar({ texto: String(r.payload), tipo: 'error' }));
  };

  const principal = (colorId: number, fotoId: number) => {
    if (!id || !actual) return;
    const ids = actual.colores.find((c) => c.id === colorId)?.fotos.map((f) => f.id) ?? [];
    dispatch(hacerPrincipal({ productoId: id, colorId, ids: [fotoId, ...ids.filter((x) => x !== fotoId)] }));
  };

  const borrarProducto = async () => {
    if (!id || !window.confirm(`¿Eliminar “${b.nombre}” con todas sus fotos? No se puede deshacer.`)) return;
    const r = await dispatch(eliminarProducto(id));
    if (eliminarProducto.fulfilled.match(r)) { dispatch(avisar({ texto: 'Producto eliminado' })); router.push('/productos'); }
    else dispatch(avisar({ texto: String(r.payload), tipo: 'error' }));
  };

  if (id && estadoActual === 'error') {
    return <div className="flex flex-col items-start gap-4"><p className="text-sale">{error}</p><Link href="/productos" className="btn-ghost">Volver a productos</Link></div>;
  }
  if (id && (!actual || actual.id !== id) ) return <div className="opacity-60">Cargando producto…</div>;

  const fotosDe = (colorId: number | null) => (colorId && actual ? actual.colores.find((c) => c.id === colorId)?.fotos ?? [] : []);

  return (
    <form onSubmit={guardar} noValidate className="flex max-w-[920px] flex-col gap-9 pb-28">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/productos" className="text-sm underline underline-offset-4">← Productos</Link>
          <span className="etiqueta mt-3 block opacity-60">{id ? 'Editar producto' : 'Producto nuevo'}</span>
          <h1 className="titulo mt-1 text-4xl md:text-6xl">{b.nombre || 'Nuevo producto'}</h1>
        </div>
        {id && actual && <a href={`${TIENDA_URL}/producto/${actual.slug}`} target="_blank" rel="noopener noreferrer" className="btn-ghost">Ver en la tienda ↗</a>}
      </div>

      <Seccion titulo="Datos">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="campo sm:col-span-2"><label htmlFor="nombre">Nombre</label>
            <input id="nombre" className="input" maxLength={120} value={b.nombre} onChange={(e) => set('nombre', e.target.value)} placeholder="Ej: Buzo Oversize Bordado" /></div>
          <div className="campo"><label htmlFor="categoria">Categoría</label>
            <select id="categoria" className="input" value={b.categoriaId ?? ''} onChange={(e) => set('categoriaId', Number(e.target.value))}>
              {categorias.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
            <span className="text-xs opacity-60">Talles: {talles.join(' · ')}</span></div>
          <div className="campo"><label htmlFor="fecha">Fecha de ingreso</label>
            <input id="fecha" type="date" className="input" value={b.fechaIngreso} onChange={(e) => set('fechaIngreso', e.target.value)} />
            <span className="text-xs opacity-60">Lleva la etiqueta “Nuevo” durante 15 días.</span></div>
          <div className="campo sm:col-span-2"><label htmlFor="desc">Descripción</label>
            <textarea id="desc" className="input min-h-[90px] py-2.5" maxLength={2000} value={b.descripcion} onChange={(e) => set('descripcion', e.target.value)} placeholder="Tela, calce, con qué combina…" /></div>
          <div className="campo sm:col-span-2"><label htmlFor="detalles">Detalles (uno por línea)</label>
            <textarea id="detalles" className="input min-h-[90px] py-2.5" value={b.detalles} onChange={(e) => set('detalles', e.target.value)} placeholder={'Algodón frizado\nCapucha con cordón'} /></div>
        </div>
      </Seccion>

      <Seccion titulo="Precio y publicación">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="campo"><label htmlFor="precio">Precio</label>
            <input id="precio" inputMode="numeric" className="input font-mono" value={b.precio} onChange={(e) => set('precio', soloNumero(e.target.value))} placeholder="45900" />
            {b.precio && <span className="text-xs opacity-60">{pesos(parseInt(b.precio, 10))}</span>}</div>
          <div className="campo"><label htmlFor="oferta">Precio de oferta</label>
            <input id="oferta" inputMode="numeric" className="input font-mono" value={b.precioOferta} onChange={(e) => set('precioOferta', soloNumero(e.target.value))} placeholder="Vacío = sin oferta" />
            {b.precioOferta && b.precio && parseInt(b.precioOferta, 10) < parseInt(b.precio, 10) &&
              <span className="text-xs opacity-60">−{Math.round((1 - parseInt(b.precioOferta, 10) / parseInt(b.precio, 10)) * 100)}% de descuento</span>}</div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <label className="flex cursor-pointer items-center gap-2.5 border-[1.5px] border-chalk2 bg-white px-4 py-2.5 text-sm font-semibold">
            <input type="checkbox" className="h-[18px] w-[18px] accent-camel" checked={b.visible} onChange={(e) => set('visible', e.target.checked)} /> Visible en la tienda</label>
          <label className="flex cursor-pointer items-center gap-2.5 border-[1.5px] border-chalk2 bg-white px-4 py-2.5 text-sm font-semibold">
            <input type="checkbox" className="h-[18px] w-[18px] accent-camel" checked={b.destacado} onChange={(e) => set('destacado', e.target.checked)} /> Destacado</label>
        </div>
      </Seccion>

      <Seccion titulo="Colores, stock y fotos" texto="Cada color tiene su stock por talle y sus fotos. La primera foto es la que se ve en el catálogo.">
        <div className="flex flex-col gap-4">
          {b.colores.map((c) => {
            const fotos = fotosDe(c.id);
            const total = talles.reduce((x, t) => x + (parseInt(c.stock[t] || '0', 10) || 0), 0);
            return (
              <div key={c.clave} className="flex flex-col gap-4 border-[1.5px] border-chalk2 bg-white p-4">
                <div className="grid grid-cols-[1fr_64px] items-end gap-3 sm:grid-cols-[1fr_64px_1fr_auto]">
                  <div className="campo"><label htmlFor={`cn-${c.clave}`}>Nombre del color</label>
                    <input id={`cn-${c.clave}`} className="input" maxLength={40} value={c.nombre} onChange={(e) => setColor(c.clave, { nombre: e.target.value })} /></div>
                  <div className="campo"><label htmlFor={`ch-${c.clave}`}>Tono</label>
                    <input id={`ch-${c.clave}`} type="color" className="input h-[46px] p-1" value={c.hex} onChange={(e) => setColor(c.clave, { hex: e.target.value })} /></div>
                  <div className="campo col-span-2 sm:col-span-1"><label htmlFor={`cf-${c.clave}`}>Filtro de color</label>
                    <select id={`cf-${c.clave}`} className="input" value={c.familia} onChange={(e) => setColor(c.clave, { familia: e.target.value })}>
                      {FAMILIAS.map((f) => <option key={f.clave} value={f.clave}>{f.nombre}</option>)}
                    </select></div>
                  {b.colores.length > 1 && (
                    <button type="button" className="text-sm text-sale underline underline-offset-4 sm:mb-3"
                      onClick={() => { if (!c.id || window.confirm(`¿Quitar el color “${c.nombre}” y sus fotos al guardar?`)) setB((x) => ({ ...x, colores: x.colores.filter((y) => y.clave !== c.clave) })); }}>Quitar</button>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="border-collapse text-center text-sm">
                    <thead><tr>{talles.map((t) => <th key={t} className="etiqueta px-1 pb-1.5 font-medium">{t}</th>)}<th className="etiqueta px-3 pb-1.5 font-medium">Total</th></tr></thead>
                    <tbody><tr>
                      {talles.map((t) => (
                        <td key={t} className="px-1">
                          <input inputMode="numeric" aria-label={`Stock ${c.nombre} talle ${t}`} value={c.stock[t] ?? ''} placeholder="0"
                            onChange={(e) => setStock(c.clave, t, e.target.value)}
                            className={`h-11 w-14 border-[1.5px] text-center font-mono outline-none focus:border-ink ${c.stock[t] === '0' ? 'border-sale/40 bg-sale/5' : 'border-chalk2'}`} />
                        </td>
                      ))}
                      <td className="px-3 font-mono">{total}</td>
                    </tr></tbody>
                  </table>
                </div>

                <div>
                  <span className="etiqueta mb-2 block opacity-75">Fotos</span>
                  {!c.id ? (
                    <p className="m-0 text-sm opacity-70">Guardá el producto para subir fotos de este color.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {fotos.map((f, i) => (
                        <div key={f.id} className="group relative aspect-[3/4] w-[88px] bg-chalk2">
                          <img src={f.url} alt={`Foto ${i + 1} de ${c.nombre}`} className="h-full w-full object-cover" style={{ objectPosition: f.encuadre }} />
                          {i === 0 && <span className="etiqueta absolute bottom-1 left-1 bg-ink px-1 text-[9px] text-paper">Principal</span>}
                          <button type="button" onClick={() => borrarFoto(f.id)} aria-label="Eliminar foto" className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-paper text-sm">×</button>
                          {i > 0 && <button type="button" onClick={() => principal(c.id!, f.id)} className="absolute inset-x-1 bottom-1 bg-paper/90 py-0.5 text-[10px] font-semibold opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100">Hacer principal</button>}
                        </div>
                      ))}
                      <label className={`relative grid aspect-[3/4] w-[88px] cursor-pointer place-items-center border-[1.5px] border-dashed border-ink/40 p-2 text-center text-xs hover:border-ink ${subiendo === c.id ? 'pointer-events-none opacity-60' : ''}`}>
                        {subiendo === c.id ? 'Subiendo…' : '+ Fotos'}
                        <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="absolute inset-0 cursor-pointer opacity-0"
                          onChange={(e) => { subir(c.id!, e.target.files); e.target.value = ''; }} aria-label={`Subir fotos de ${c.nombre}`} />
                      </label>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          <button type="button" className="self-start text-sm underline underline-offset-4" onClick={() => setB((x) => ({ ...x, colores: [...x.colores, colorVacio()] }))}>+ Agregar otro color</button>
        </div>
      </Seccion>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t-[1.5px] border-chalk2 bg-paper/95 px-4 py-3 backdrop-blur md:left-[240px] md:px-10">
        <div className="flex max-w-[920px] flex-wrap items-center gap-3">
          <button type="submit" disabled={guardando} className="btn-solid">{guardando ? 'Guardando…' : id ? 'Guardar cambios' : 'Crear producto'}</button>
          <span className="font-mono text-xs opacity-70">{totalStock} unidades en total</span>
          {id && <button type="button" onClick={borrarProducto} className="ml-auto text-sm text-sale underline underline-offset-4">Eliminar producto</button>}
          {msg && <p role="status" className={`m-0 basis-full text-sm ${msg.tipo === 'error' ? 'text-sale' : 'text-ok'}`}>{msg.texto}</p>}
        </div>
      </div>
    </form>
  );
}

function Seccion({ titulo, texto, children }: { titulo: string; texto?: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="titulo text-3xl">{titulo}</h2>
      {texto && <p className="mb-4 mt-1 text-sm opacity-70">{texto}</p>}
      <div className={texto ? '' : 'mt-4'}>{children}</div>
    </section>
  );
}
