'use client';

import { useEffect, useRef } from 'react';
import { Provider } from 'react-redux';
import { crearStore, type AppStore } from '@/store';
import { hidratar, type ItemCarrito } from '@/store/carritoSlice';

const CLAVE = 'astutodn-carrito';

export default function Providers({ children }: { children: React.ReactNode }) {
  const storeRef = useRef<AppStore>();
  if (!storeRef.current) storeRef.current = crearStore();

  // El carrito se guarda en el navegador para que no se pierda al recargar
  useEffect(() => {
    const store = storeRef.current!;
    try {
      const guardado = JSON.parse(localStorage.getItem(CLAVE) || '[]') as ItemCarrito[];
      if (Array.isArray(guardado)) store.dispatch(hidratar(guardado));
    } catch { /* sin almacenamiento disponible */ }
    let anterior = store.getState().carrito.items;
    return store.subscribe(() => {
      const items = store.getState().carrito.items;
      if (items === anterior) return;
      anterior = items;
      try { localStorage.setItem(CLAVE, JSON.stringify(items)); } catch { /* ignorar */ }
    });
  }, []);

  return <Provider store={storeRef.current}>{children}</Provider>;
}
