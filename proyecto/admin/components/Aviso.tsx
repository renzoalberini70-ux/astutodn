'use client';

import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { cerrarAviso } from '@/store/uiSlice';

export default function Aviso() {
  const aviso = useAppSelector((s) => s.ui.aviso);
  const dispatch = useAppDispatch();
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => dispatch(cerrarAviso()), 3500);
    return () => clearTimeout(t);
  }, [aviso, dispatch]);
  return (
    <div role="status" aria-live="polite"
      className={`fixed bottom-5 left-1/2 z-50 max-w-[calc(100%-32px)] -translate-x-1/2 px-4 py-3 text-sm shadow-2xl transition-all duration-300 ${aviso?.tipo === 'error' ? 'bg-sale text-white' : 'bg-ink text-paper'} ${aviso ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-[140%] opacity-0'}`}>
      {aviso?.texto}
    </div>
  );
}
