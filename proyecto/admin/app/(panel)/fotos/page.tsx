'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useAppDispatch } from '@/store/hooks';
import { avisar } from '@/store/uiSlice';
import { adminApi, mensajeError } from '@/lib/api';
import type { Producto } from '@/lib/types';

/**
 * Carga masiva de fotos: se arrastra UNA carpeta con una subcarpeta por prenda y color
 * ("Buzo Frizado GU - Negro"). Cada subcarpeta se asigna sola a su prenda/color.
 * También sirven fotos sueltas llamadas "Buzo Frizado GU - Negro 1.jpg".
 */

type Grupo = { clave: string; titulo: string; archivos: File[]; destino: { producto: Producto; colorId: number; color: string } | null };

const EXT = /\.(jpe?g|png|webp)$/i;
const LIMITE_LOTE = 40 * 1024 * 1024; // el servidor acepta hasta 60 MB por envío

const normalizar = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[_\-–—]+/g, ' ').replace(/\s+/g, ' ').trim();

/** "Buzo Frizado GU - Negro 2" / "buzo-frizado-gu_negro_2" → clave sin el número final */
const sinNumero = (s: string) => s.replace(/\.[^.]+$/, '').replace(/[\s_\-]*\(?\d{1,3}\)?$/, '');

const ordenNatural = (a: File, b: File) => a.name.localeCompare(b.name, 'es', { numeric: true, sensitivity: 'base' });

// Recorre carpetas arrastradas (Chrome/Edge)
async function leerEntrada(entrada: any, ruta: string, out: { file: File; ruta: string }[]) {
  if (entrada.isFile) {
    const file: File = await new Promise((ok, mal) => entrada.file(ok, mal));
    out.push({ file, ruta: ruta + file.name });
  } else if (entrada.isDirectory) {
    const lector = entrada.createReader();
    let lote: any[];
    do {
      lote = await new Promise((ok, mal) => lector.readEntries(ok, mal));
      for (const e of lote) await leerEntrada(e, ruta + entrada.name + '/', out);
    } while (lote.length);
  }
}

export default function FotosMasivas() {
  const dispatch = useAppDispatch();
  const input = useRef<HTMLInputElement>(null);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [grupos, setGrupos] = useState<Grupo[]>([]);
  const [arrastrando, setArrastrando] = useState(false);
  const [publicar, setPublicar] = useState(true);
  const [estado, setEstado] = useState<'' | 'leyendo' | 'subiendo' | 'listo'>('');
  const [progreso, setProgreso] = useState({ hechos: 0, total: 0 });
  const [error, setError] = useState('');

  useEffect(() => { adminApi.productos().then(setProductos).catch((e) => setError(mensajeError(e))); }, []);

  // "prenda - color" normalizado → destino
  const indice = useMemo(() => {
    const m = new Map<string, Grupo['destino']>();
    for (const p of productos) for (const c of p.colores) {
      const d = { producto: p, colorId: c.id, color: c.nombre };
      m.set(normalizar(`${p.nombre} ${c.nombre}`), d);
      if (p.colores.length === 1) m.set(normalizar(p.nombre), d); // prenda de un solo color: alcanza con el nombre
    }
    return m;
  }, [productos]);

  const armar = (lista: { file: File; ruta: string }[]) => {
    const porClave = new Map<string, Grupo>();
    for (const { file, ruta } of lista) {
      if (!EXT.test(file.name)) continue;
      const partes = ruta.split('/').filter(Boolean);
      const carpeta = partes.length >= 2 ? partes[partes.length - 2] : '';
      // Si la foto está dentro de una subcarpeta, manda el nombre de la carpeta; si no, el del archivo
      const base = carpeta && partes.length >= 3 ? carpeta : carpeta && !indice.has(normalizar(sinNumero(file.name))) ? carpeta : sinNumero(file.name);
      const clave = normalizar(base);
      if (!porClave.has(clave)) porClave.set(clave, { clave, titulo: base, archivos: [], destino: indice.get(clave) ?? null });
      porClave.get(clave)!.archivos.push(file);
    }
    const gs = [...porClave.values()].map((g) => ({ ...g, archivos: g.archivos.sort(ordenNatural) }));
    gs.sort((a, b) => Number(!!b.destino) - Number(!!a.destino) || a.titulo.localeCompare(b.titulo));
    setGrupos(gs); setEstado(''); setError(gs.length ? '' : 'No encontramos fotos (JPG, PNG o WebP) en lo que arrastraste.');
  };

  const soltar = async (e: React.DragEvent) => {
    e.preventDefault(); setArrastrando(false); setEstado('leyendo');
    const out: { file: File; ruta: string }[] = [];
    const items = [...e.dataTransfer.items];
    const entradas = items.map((i) => (i as any).webkitGetAsEntry?.()).filter(Boolean);
    if (entradas.length) { for (const en of entradas) await leerEntrada(en, '', out); }
    else [...e.dataTransfer.files].forEach((f) => out.push({ file: f, ruta: f.name }));
    if (out.some((o) => /\.zip$/i.test(o.file.name)) && !out.some((o) => EXT.test(o.file.name))) {
      setEstado(''); setError('Los ZIP hay que descomprimirlos primero: clic derecho en el ZIP → "Extraer todo" y arrastrá la carpeta.'); return;
    }
    armar(out);
  };

  const elegir = (files: FileList | null) => {
    if (!files) return;
    armar([...files].map((f) => ({ file: f, ruta: (f as any).webkitRelativePath || f.name })));
  };

  const asignados = grupos.filter((g) => g.destino);
  const sinAsignar = grupos.filter((g) => !g.destino);
  const totalFotos = asignados.reduce((a, g) => a + g.archivos.length, 0);

  const subir = async () => {
    setEstado('subiendo'); setError('');
    setProgreso({ hechos: 0, total: totalFotos });
    const publicables = new Set<number>();
    let hechos = 0;
    try {
      for (const g of asignados) {
        // en lotes chicos para no pasar el límite del servidor
        let lote: File[] = []; let peso = 0;
        const enviar = async () => { if (!lote.length) return; await adminApi.subirFotos(g.destino!.colorId, lote); hechos += lote.length; setProgreso({ hechos, total: totalFotos }); lote = []; peso = 0; };
        for (const f of g.archivos) {
          if (peso + f.size > LIMITE_LOTE) await enviar();
          lote.push(f); peso += f.size;
        }
        await enviar();
        if (!g.destino!.producto.visible) publicables.add(g.destino!.producto.id);
      }
      if (publicar) for (const id of publicables) await adminApi.visible(id, true);
      setEstado('listo');
      dispatch(avisar({ texto: `Listo: ${hechos} fotos cargadas${publicar && publicables.size ? ` · ${publicables.size} prendas publicadas` : ''}` }));
      setProductos(await adminApi.productos());
    } catch (e) {
      setEstado(''); setError(`Se cortó a mitad de camino (${hechos} fotos ya se cargaron): ${mensajeError(e)}`);
    }
  };

  return (
    <div className="flex max-w-[1100px] flex-col gap-6">
      <div>
        <h1 className="titulo text-5xl md:text-6xl">Fotos masivas</h1>
        <p className="mt-3 max-w-[66ch] opacity-75">
          Arrastrá <b>una carpeta</b> que tenga <b>una subcarpeta por prenda y color</b>, con el mismo nombre que en el Excel:
          <span className="mt-2 block font-mono text-sm">Fotos / Buzo Frizado GU - Negro / foto1.jpg, foto2.jpg…</span>
          El orden de las fotos es el orden alfabético (la primera es la principal). Las fotos se achican solas al subirlas.
        </p>
      </div>

      {estado === 'listo' ? (
        <section className="flex flex-col items-start gap-4 border border-chalk2 bg-white p-6">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-ink text-xl text-paper">✓</span>
          <h2 className="titulo text-4xl">Fotos cargadas</h2>
          <p className="m-0 opacity-75">{progreso.hechos} fotos en {asignados.length} prendas/colores.{publicar ? ' Las prendas que estaban ocultas ya se ven en la tienda.' : ''}</p>
          <button onClick={() => { setGrupos([]); setEstado(''); if (input.current) input.current.value = ''; }} className="btn-solid">Cargar otra carpeta</button>
        </section>
      ) : (
        <>
          <section
            onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
            onDragLeave={() => setArrastrando(false)}
            onDrop={soltar}
            onClick={() => input.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed p-10 text-center transition-colors ${arrastrando ? 'border-camel bg-camel/10' : 'border-ink/25 bg-white hover:border-ink/50'}`}>
            <span className="text-3xl" aria-hidden="true">⇪</span>
            <b className="text-lg">{estado === 'leyendo' ? 'Leyendo carpeta…' : 'Arrastrá la carpeta de fotos acá'}</b>
            <span className="text-sm opacity-65">o tocá para elegirla · si tenés un ZIP, primero "Extraer todo"</span>
            {/* @ts-expect-error: atributo de Chrome/Edge para elegir carpetas */}
            <input ref={input} type="file" webkitdirectory="" multiple className="hidden" onChange={(e) => elegir(e.target.files)} />
          </section>

          {error && <p className="m-0 bg-sale/10 px-4 py-3 text-sm text-sale" role="alert">{error}</p>}

          {grupos.length > 0 && (
            <section className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3">
                <div className="border border-chalk2 bg-white p-4"><div className="font-mono text-3xl">{asignados.length}</div><div className="text-xs opacity-65">Prendas/colores encontrados</div></div>
                <div className="border border-chalk2 bg-white p-4"><div className="font-mono text-3xl">{totalFotos}</div><div className="text-xs opacity-65">Fotos para cargar</div></div>
                <div className="border border-chalk2 bg-white p-4"><div className={`font-mono text-3xl ${sinAsignar.length ? 'text-sale' : ''}`}>{sinAsignar.length}</div><div className="text-xs opacity-65">Carpetas sin prenda</div></div>
              </div>

              <div className="overflow-x-auto border border-chalk2 bg-white">
                <table className="w-full min-w-[620px] border-collapse text-sm">
                  <thead><tr className="etiqueta border-b border-chalk2 text-left opacity-70">
                    <th className="p-3 font-medium">Carpeta</th><th className="p-3 font-medium">Va a</th><th className="p-3 font-medium">Fotos</th>
                  </tr></thead>
                  <tbody>
                    {grupos.map((g) => (
                      <tr key={g.clave} className={`border-b border-chalk2 last:border-0 ${g.destino ? '' : 'bg-sale/5'}`}>
                        <td className="p-3 font-semibold">{g.titulo}</td>
                        <td className="p-3">{g.destino
                          ? <>{g.destino.producto.nombre} · {g.destino.color}{!g.destino.producto.visible && <span className="ml-2 text-xs opacity-60">(oculta)</span>}</>
                          : <span className="text-sale">No coincide con ninguna prenda. Revisá que el nombre sea "Prenda - Color" igual que en el Excel.</span>}</td>
                        <td className="p-3 font-mono">{g.archivos.length}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <label className="flex items-center gap-2.5 text-sm">
                <input type="checkbox" checked={publicar} onChange={(e) => setPublicar(e.target.checked)} className="h-4 w-4 accent-ink" />
                Publicar en la tienda las prendas ocultas que reciban fotos
              </label>

              <div className="flex flex-wrap items-center gap-3">
                <button onClick={subir} disabled={!asignados.length || estado === 'subiendo'} className="btn-solid">
                  {estado === 'subiendo' ? `Subiendo… ${progreso.hechos}/${progreso.total}` : `Cargar ${totalFotos} fotos`}
                </button>
                <button onClick={() => { setGrupos([]); setError(''); if (input.current) input.current.value = ''; }} disabled={estado === 'subiendo'} className="btn-ghost">Cancelar</button>
                {estado === 'subiendo' && <span className="text-sm opacity-70">No cierres esta pestaña hasta que termine.</span>}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
