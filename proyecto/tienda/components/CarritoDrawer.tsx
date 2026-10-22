'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { selectSubtotal } from '@/store';
import { BarraEnvioGratis } from '@/components/Envios';
import { cambiarCantidad, quitar } from '@/store/carritoSlice';
import { cerrarCarrito } from '@/store/uiSlice';
import { INSTAGRAM, LOCAL, WHATSAPP, pesos } from '@/lib/formato';

export default function CarritoDrawer() {
  const dispatch = useAppDispatch();
  const abierto = useAppSelector((s) => s.ui.carritoAbierto);
  const items = useAppSelector((s) => s.carrito.items);
  const subtotal = useAppSelector(selectSubtotal);
  const [mostrarPedido, setMostrarPedido] = useState(false);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    document.body.style.overflow = abierto ? 'hidden' : '';
    if (!abierto) { setMostrarPedido(false); setCopiado(false); }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') dispatch(cerrarCarrito()); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [abierto, dispatch]);

  const pedido = useMemo(() =>
    'Hola ASTUTODN, quiero consultar este pedido:\n' +
    items.map((i) => `• ${i.cantidad} × ${i.nombre} (${i.color}, talle ${i.talle}) — ${pesos(i.precio * i.cantidad)}`).join('\n') +
    `\nSubtotal: ${pesos(subtotal)}`, [items, subtotal]);

  const copiar = async () => {
    try { await navigator.clipboard.writeText(pedido); setCopiado(true); } catch { setCopiado(false); }
  };

  return (
    <>
      <div onClick={() => dispatch(cerrarCarrito())} className={`fixed inset-0 z-50 bg-ink/50 transition-opacity duration-500 ${abierto ? 'opacity-100' : 'pointer-events-none opacity-0'}`} />
      <aside aria-label="Carrito" aria-hidden={!abierto}
        className={`fixed bottom-0 right-0 top-0 z-[55] flex w-full max-w-[460px] flex-col bg-paper text-ink transition-transform duration-500 ease-suave ${abierto ? 'translate-x-0' : 'invisible translate-x-full'}`}>
        <div className="flex items-center justify-between border-b-[1.5px] border-chalk2 px-5 py-4">
          <b className="titulo text-3xl">Tu carrito</b>
          <button onClick={() => dispatch(cerrarCarrito())} className="grid h-11 w-11 place-items-center rounded-full hover:bg-ink/10" aria-label="Cerrar carrito">
            <svg viewBox="0 0 24 24" className="h-[22px] w-[22px] fill-none stroke-current stroke-[1.6]"><path d="M5 5l14 14M19 5 5 19" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5">
          {items.length === 0 ? (
            <div className="flex flex-col items-start gap-4 pt-10">
              <b className="titulo text-5xl">Todavía está vacío</b>
              <p className="opacity-75">Elegí una prenda, su talle y sumala acá.</p>
              <Link href="/catalogo" onClick={() => dispatch(cerrarCarrito())} className="btn-ghost">Ir al catálogo</Link>
            </div>
          ) : items.map((i) => (
            <div key={i.clave} className="grid animate-subir grid-cols-[84px_1fr_auto] gap-3.5 border-b border-chalk2 py-4">
              {i.foto ? <img src={i.foto.startsWith('/api/fotos/') ? `${i.foto}?w=480` : i.foto} alt="" className="aspect-[3/4] w-[84px] object-cover" style={{ objectPosition: i.encuadre }} /> : <div className="aspect-[3/4] w-[84px] bg-chalk2" />}
              <div>
                <Link href={`/producto/${i.slug}`} onClick={() => dispatch(cerrarCarrito())} className="font-semibold no-underline">{i.nombre}</Link>
                <div className="etiqueta mt-1 text-[11px] opacity-65">{i.color} · Talle {i.talle}</div>
                <div className="mt-2.5 inline-flex items-center border-[1.5px] border-chalk2">
                  <button className="h-9 w-9 text-lg" onClick={() => dispatch(cambiarCantidad({ clave: i.clave, delta: -1 }))} aria-label="Restar uno">−</button>
                  <span className="min-w-[28px] text-center font-mono text-sm">{i.cantidad}</span>
                  <button className="h-9 w-9 text-lg disabled:opacity-30" disabled={i.cantidad >= i.maximo} onClick={() => dispatch(cambiarCantidad({ clave: i.clave, delta: 1 }))} aria-label="Sumar uno">+</button>
                </div>
                <button onClick={() => dispatch(quitar(i.clave))} className="mt-2 block text-xs underline opacity-60">Quitar</button>
              </div>
              <span className="font-mono text-sm tabular-nums">{pesos(i.precio * i.cantidad)}</span>
            </div>
          ))}
        </div>

        {items.length > 0 && (
          <div className="flex flex-col gap-3 border-t-[1.5px] border-chalk2 px-5 py-4">
            <div className="flex items-baseline justify-between font-semibold"><span>Subtotal</span><span className="font-mono text-xl">{pesos(subtotal)}</span></div>
            <BarraEnvioGratis subtotal={subtotal} />
            <Link href="/checkout" onClick={() => dispatch(cerrarCarrito())} className="btn-solid w-full">Finalizar compra →</Link>
            {!mostrarPedido ? (
              <button onClick={() => setMostrarPedido(true)} className="self-center text-sm underline opacity-70 hover:opacity-100">o consultá por mensaje</button>
            ) : (
              <div className="flex flex-col gap-2.5">
                <pre className="max-h-44 overflow-auto whitespace-pre-wrap bg-chalk p-3.5 font-mono text-xs">{pedido}</pre>
                <div className="flex flex-wrap gap-2">
                  <button onClick={copiar} className="btn-ghost flex-1">{copiado ? 'Pedido copiado' : 'Copiar pedido'}</button>
                  {WHATSAPP ? (
                    <a href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(pedido)}`} target="_blank" rel="noopener noreferrer" className="btn-solid flex-1">WhatsApp ↗</a>
                  ) : (
                    <a href={`https://www.instagram.com/${INSTAGRAM}/`} target="_blank" rel="noopener noreferrer" className="btn-solid flex-1">Instagram ↗</a>
                  )}
                </div>
              </div>
            )}
            <p className="m-0 text-xs opacity-65">Pagás con Mercado Pago o por transferencia bancaria con 10% OFF. Retiro en el local ({LOCAL}) o envío.</p>
          </div>
        )}
      </aside>
    </>
  );
}
