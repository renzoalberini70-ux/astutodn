'use client';

import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { abrirCarrito, cerrarAviso } from '@/store/uiSlice';

export default function Aviso() {
  const avisoActual = useAppSelector((s) => s.ui.aviso);
  const carritoAbierto = useAppSelector((s) => s.ui.carritoAbierto);
  const dispatch = useAppDispatch();
  // Con el carrito abierto el producto ya se ve agregado: el aviso sobra y tapaba el botón de pagar
  const aviso = carritoAbierto ? null : avisoActual;

  useEffect(() => {
    if (carritoAbierto && avisoActual) dispatch(cerrarAviso());
  }, [carritoAbierto, avisoActual, dispatch]);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => dispatch(cerrarAviso()), 3800);
    return () => clearTimeout(t);
  }, [aviso, dispatch]);

  return (
    <div role="status" aria-live="polite"
      className={`fixed inset-x-4 top-[max(12px,env(safe-area-inset-top))] z-[60] flex items-center gap-3 bg-ink p-3 pr-4 text-paper shadow-2xl transition-all duration-500 ease-suave sm:inset-x-auto sm:left-1/2 sm:top-auto sm:bottom-5 sm:w-[min(440px,calc(100%-32px))] sm:-translate-x-1/2 ${aviso ? 'translate-y-0 opacity-100' : 'pointer-events-none -translate-y-[160%] opacity-0 sm:translate-y-[160%]'}`}>
      {aviso?.foto && <img src={aviso.foto} alt="" className="h-[52px] w-10 flex-none object-cover" />}
      <span className="min-w-0 flex-1 text-sm leading-snug">{aviso?.texto}</span>
      {aviso?.foto && (
        <button onClick={() => { dispatch(cerrarAviso()); dispatch(abrirCarrito()); }} className="whitespace-nowrap text-sm underline underline-offset-4">Ver carrito</button>
      )}
    </div>
  );
}
