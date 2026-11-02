'use client';

import { useEffect, useState } from 'react';
import { useAppDispatch } from '@/store/hooks';
import { avisar } from '@/store/uiSlice';
import { api, mensajeError } from '@/lib/api';

interface CategoriaVisible { slug: string; nombre: string; visible: boolean }
interface AjustesAdmin { categorias: CategoriaVisible[]; bannerCombo: boolean }

function Interruptor({ activo, onClick, texto, detalle }: { activo: boolean; onClick: () => void; texto: string; detalle?: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={activo}
      className="flex w-full items-center justify-between gap-4 border-b border-chalk2 px-4 py-3.5 text-left last:border-0 hover:bg-paper">
      <span><b className="block">{texto}</b>{detalle && <span className="text-xs opacity-60">{detalle}</span>}</span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${activo ? 'bg-ok' : 'bg-chalk2'}`}>
        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-[left] ${activo ? 'left-6' : 'left-1'}`} />
      </span>
    </button>
  );
}

/** Mostrar u ocultar secciones (categorías) y el banner "Remera + bermuda" en la tienda. */
export default function Secciones() {
  const dispatch = useAppDispatch();
  const [a, setA] = useState<AjustesAdmin | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    api.get<AjustesAdmin>('/admin/ajustes').then((r) => setA(r.data)).catch((e) => dispatch(avisar({ texto: mensajeError(e), tipo: 'error' })));
  }, [dispatch]);

  const guardar = async (nuevo: AjustesAdmin) => {
    const anterior = a;
    setA(nuevo); setGuardando(true);
    try {
      const r = await api.put<AjustesAdmin>('/admin/ajustes', {
        categoriasOcultas: nuevo.categorias.filter((c) => !c.visible).map((c) => c.slug),
        bannerCombo: nuevo.bannerCombo,
      });
      setA(r.data);
      dispatch(avisar({ texto: 'Guardado. Ya se ve así en la tienda.' }));
    } catch (e) {
      setA(anterior);
      dispatch(avisar({ texto: mensajeError(e), tipo: 'error' }));
    } finally { setGuardando(false); }
  };

  return (
    <div className="flex max-w-[720px] flex-col gap-6">
      <div>
        <h1 className="titulo text-5xl md:text-6xl">Secciones</h1>
        <p className="mt-2 opacity-70">Prendé o apagá lo que se muestra en la tienda. No se borra nada: lo apagado se oculta y lo podés volver a prender cuando quieras.</p>
      </div>
      {!a ? <p className="opacity-60">Cargando…</p> : (
        <>
          <section>
            <h2 className="etiqueta mb-2 opacity-70">Categorías en el menú y el catálogo</h2>
            <div className={`border border-chalk2 bg-white ${guardando ? 'pointer-events-none opacity-70' : ''}`}>
              {a.categorias.map((c) => (
                <Interruptor key={c.slug} activo={c.visible} texto={c.nombre} detalle={c.visible ? 'Visible' : 'Oculta'}
                  onClick={() => guardar({ ...a, categorias: a.categorias.map((x) => (x.slug === c.slug ? { ...x, visible: !x.visible } : x)) })} />
              ))}
            </div>
          </section>
          <section>
            <h2 className="etiqueta mb-2 opacity-70">Banners del catálogo</h2>
            <div className={`border border-chalk2 bg-white ${guardando ? 'pointer-events-none opacity-70' : ''}`}>
              <Interruptor activo={a.bannerCombo} texto="“Remera + bermuda = combo ganador”" detalle={a.bannerCombo ? 'Visible' : 'Oculto'}
                onClick={() => guardar({ ...a, bannerCombo: !a.bannerCombo })} />
            </div>
          </section>
        </>
      )}
    </div>
  );
}
