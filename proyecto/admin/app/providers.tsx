'use client';

import { useRef } from 'react';
import { Provider } from 'react-redux';
import { crearStore, type AppStore } from '@/store';

export default function Providers({ children }: { children: React.ReactNode }) {
  const ref = useRef<AppStore>();
  if (!ref.current) ref.current = crearStore();
  return <Provider store={ref.current}>{children}</Provider>;
}
