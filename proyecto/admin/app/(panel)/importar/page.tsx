'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { useAppDispatch } from '@/store/hooks';
import { avisar } from '@/store/uiSlice';
import { adminApi, mensajeError } from '@/lib/api';
import type { FilaImportacion, ModoImportacion, ResultadoImportacion } from '@/lib/types';

const ACCIONES: Record<FilaImportacion['accion'], { texto: string; clase: string }> = {
  PRODUCTO_NUEVO: { texto: 'Prenda nueva', clase: 'bg-okbg text-ok' },
  COLOR_NUEVO: { texto: 'Color nuevo', clase: 'bg-okbg text-ok' },
  ACTUALIZAR: { texto: 'Actualiza stock', clase: 'bg-chalk2 text-ink' },
  ERROR: { texto: 'Error', clase: 'bg-sale/10 text-sale' },
};

export default function Importar() {
  const dispatch = useAppDispatch();
  const input = useRef<HTMLInputElement>(null);
  const [archivo, setArchivo] = useState<File | null>(null);
  const [modo, setModo] = useState<ModoImportacion>('SUMAR');
  const [arrastrando, setArrastrando] = useState(false);
  const [cargando, setCargando] = useState<'' | 'previa' | 'aplicar' | 'plantilla'>('');
  const [previa, setPrevia] = useState<ResultadoImportacion | null>(null);
  const [hecho, setHecho] = useState<ResultadoImportacion | null>(null);
  const [error, setError] = useState('');

  const elegir = (f: File | undefined | null) => {
    if (!f) return;
    if (!/\.(xlsx|xls|xlsm|csv|txt)$/i.test(f.name)) {
      setError('Subí un archivo Excel (.xlsx) o CSV. Si tenés un PDF, pasalo primero a Excel.');
      return;
    }
    setArchivo(f); setPrevia(null); setHecho(null); setError('');
    revisar(f, modo);
  };

  const revisar = async (f: File, m: ModoImportacion) => {
    setCargando('previa'); setError('');
    try {
      setPrevia(await adminApi.importar(f, m, false));
    } catch (e) {
      setPrevia(null); setError(mensajeError(e));
    } finally {
      setCargando('');
    }
  };

  const cambiarModo = (m: ModoImportacion) => {
    setModo(m);
    if (archivo) revisar(archivo, m);
  };

  const confirmar = async () => {
    if (!archivo || !previa) return;
    setCargando('aplicar'); setError('');
    try {
      const r = await adminApi.importar(archivo, modo, true);
      setHecho(r); setPrevia(null); setArchivo(null);
      dispatch(avisar({ texto: `Listo: ${r.unidades} unidades cargadas` }));
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setCargando('');
    }
  };

  const descargarPlantilla = async () => {
    setCargando('plantilla');
    try {
      const blob = await adminApi.plantilla();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'planilla-stock-astutodn.xlsx';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setCargando('');
    }
  };

  const reiniciar = () => { setArchivo(null); setPrevia(null); setHecho(null); setError(''); if (input.current) input.current.value = ''; };

  return (
    <div className="flex max-w-[1100px] flex-col gap-7">
      <div>
        <h1 className="titulo text-5xl md:text-6xl">Importar stock</h1>
        <p className="mt-3 max-w-[62ch] opacity-75">Cargá muchas prendas de una vez desde una planilla de Excel. Primero ves qué va a cambiar y recién se guarda cuando confirmás.</p>
      </div>

      {hecho ? (
        <section className="flex flex-col items-start gap-4 border border-chalk2 bg-white p-6 md:p-8">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-ink text-xl text-paper">✓</span>
          <h2 className="titulo text-4xl">Stock cargado</h2>
          <Resumen r={hecho} />
          {hecho.productosNuevos > 0 && (
            <p className="m-0 max-w-[62ch] bg-warnbg px-4 py-3 text-sm text-warn">
              Las <b>{hecho.productosNuevos} prendas nuevas</b> quedaron <b>ocultas</b> porque todavía no tienen foto. Entrá a cada una en <b>Productos y stock</b>, subí la foto y activá <b>Visible</b>.
            </p>
          )}
          <div className="flex flex-wrap gap-2.5">
            <Link href="/fotos" className="btn-solid">Cargar las fotos (carpeta)</Link>
            <Link href="/productos" className="btn-ghost">Ver productos y stock</Link>
            <button onClick={reiniciar} className="btn-ghost">Importar otra planilla</button>
          </div>
        </section>
      ) : (
        <>
          <section className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-3 border border-chalk2 bg-white p-5">
              <b className="etiqueta opacity-60">Paso 1</b>
              <h2 className="text-lg font-semibold">Descargá la planilla modelo</h2>
              <p className="m-0 text-sm opacity-75">Una fila por prenda y color, con las unidades de cada talle. Adentro tiene ejemplos y una hoja con instrucciones.</p>
              <button onClick={descargarPlantilla} disabled={cargando === 'plantilla'} className="btn-ghost mt-auto self-start">
                {cargando === 'plantilla' ? 'Descargando…' : '↓ Descargar planilla Excel'}
              </button>
            </div>
            <div className="flex flex-col gap-3 border border-chalk2 bg-white p-5">
              <b className="etiqueta opacity-60">Paso 2</b>
              <h2 className="text-lg font-semibold">¿Qué hacemos con los números?</h2>
              {([
                ['SUMAR', 'Sumar al stock actual', 'Entró mercadería nueva: se suma a lo que ya hay.'],
                ['REEMPLAZAR', 'Reemplazar el stock', 'Contaste el local: el número de la planilla pasa a ser el stock.'],
              ] as [ModoImportacion, string, string][]).map(([v, t, d]) => (
                <label key={v} className={`flex cursor-pointer items-start gap-3 border-[1.5px] p-3 transition-colors ${modo === v ? 'border-ink' : 'border-chalk2 hover:border-ink/40'}`}>
                  <input type="radio" name="modo" checked={modo === v} onChange={() => cambiarModo(v)} className="mt-1 accent-ink" />
                  <span><b className="block text-sm">{t}</b><span className="text-xs opacity-70">{d}</span></span>
                </label>
              ))}
            </div>
          </section>

          <section
            onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
            onDragLeave={() => setArrastrando(false)}
            onDrop={(e) => { e.preventDefault(); setArrastrando(false); elegir(e.dataTransfer.files?.[0]); }}
            onClick={() => input.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed p-10 text-center transition-colors ${arrastrando ? 'border-camel bg-camel/10' : 'border-ink/25 bg-white hover:border-ink/50'}`}
          >
            <b className="etiqueta opacity-60">Paso 3</b>
            <span className="text-3xl" aria-hidden="true">⇪</span>
            <b className="text-lg">{archivo ? archivo.name : 'Arrastrá la planilla acá'}</b>
            <span className="text-sm opacity-65">{archivo ? 'Tocá para elegir otra' : 'o tocá para elegirla · Excel (.xlsx) o CSV'}</span>
            <input ref={input} type="file" accept=".xlsx,.xls,.xlsm,.csv" className="hidden" onChange={(e) => elegir(e.target.files?.[0])} />
          </section>

          {error && <p className="m-0 bg-sale/10 px-4 py-3 text-sm text-sale" role="alert">{error}</p>}
          {cargando === 'previa' && <p className="m-0 opacity-60">Leyendo la planilla…</p>}

          {previa && (
            <section className="flex flex-col gap-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 className="titulo text-3xl">Vista previa</h2>
                <span className="text-sm opacity-60">Todavía no se guardó nada</span>
              </div>
              <Resumen r={previa} />
              {previa.productosNuevos > 0 && (
                <p className="m-0 bg-warnbg px-4 py-3 text-sm text-warn">Las prendas nuevas se crean <b>ocultas</b> hasta que les subas una foto.</p>
              )}
              <div className="overflow-x-auto border border-chalk2 bg-white">
                <table className="w-full min-w-[640px] border-collapse text-sm">
                  <thead>
                    <tr className="etiqueta border-b border-chalk2 text-left opacity-70">
                      <th className="p-3 font-medium">Fila</th><th className="p-3 font-medium">Prenda</th><th className="p-3 font-medium">Color</th>
                      <th className="p-3 font-medium">Unidades</th><th className="p-3 font-medium">Qué pasa</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previa.filas.map((f) => (
                      <tr key={f.fila} className={`border-b border-chalk2 last:border-0 ${f.error ? 'bg-sale/5' : ''}`}>
                        <td className="p-3 font-mono text-xs opacity-60">{f.fila}</td>
                        <td className="p-3 font-semibold">{f.producto}</td>
                        <td className="p-3">{f.color}</td>
                        <td className="p-3 font-mono">{modo === 'SUMAR' && !f.error ? `+${f.unidades}` : f.unidades}</td>
                        <td className="p-3">
                          <span className={`pastilla ${ACCIONES[f.accion].clase}`}>{ACCIONES[f.accion].texto}</span>
                          {f.error && <div className="mt-1.5 text-xs text-sale">{f.error}</div>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button onClick={confirmar} disabled={cargando === 'aplicar' || previa.filasValidas === 0} className="btn-solid">
                  {cargando === 'aplicar' ? 'Guardando…' : `Confirmar e importar ${previa.filasValidas} ${previa.filasValidas === 1 ? 'fila' : 'filas'}`}
                </button>
                <button onClick={reiniciar} className="btn-ghost">Cancelar</button>
                {previa.filasConError > 0 && (
                  <span className="text-sm text-sale">Se van a saltear {previa.filasConError} {previa.filasConError === 1 ? 'fila' : 'filas'} con error. Podés corregirlas y volver a subir la planilla.</span>
                )}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function Resumen({ r }: { r: ResultadoImportacion }) {
  const datos: [string, number][] = [
    ['Prendas nuevas', r.productosNuevos],
    ['Prendas actualizadas', r.productosActualizados],
    ['Colores nuevos', r.coloresNuevos],
    [r.modo === 'SUMAR' ? 'Unidades que entran' : 'Unidades en total', r.unidades],
  ];
  return (
    <div className="grid w-full grid-cols-2 gap-2.5 md:grid-cols-4">
      {datos.map(([t, n]) => (
        <div key={t} className="border border-chalk2 bg-white p-4">
          <div className="font-mono text-3xl tabular-nums">{n}</div>
          <div className="text-xs opacity-65">{t}</div>
        </div>
      ))}
    </div>
  );
}
