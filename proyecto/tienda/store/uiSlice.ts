import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { Producto } from '@/lib/types';

interface UiState {
  carritoAbierto: boolean;
  menuAbierto: boolean;
  buscadorAbierto: boolean;
  vistaRapida: Producto | null;
  aviso: { id: number; texto: string; foto?: string | null } | null;
}

const initialState: UiState = { carritoAbierto: false, menuAbierto: false, buscadorAbierto: false, vistaRapida: null, aviso: null };

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    abrirCarrito(s) { s.carritoAbierto = true; s.menuAbierto = false; s.buscadorAbierto = false; s.vistaRapida = null; },
    cerrarCarrito(s) { s.carritoAbierto = false; },
    alternarMenu(s, a: PayloadAction<boolean | undefined>) { s.menuAbierto = a.payload ?? !s.menuAbierto; },
    abrirBuscador(s) { s.buscadorAbierto = true; s.menuAbierto = false; },
    cerrarBuscador(s) { s.buscadorAbierto = false; },
    abrirVista(s, a: PayloadAction<Producto>) { s.vistaRapida = a.payload; s.buscadorAbierto = false; s.menuAbierto = false; },
    cerrarVista(s) { s.vistaRapida = null; },
    avisar(s, a: PayloadAction<{ texto: string; foto?: string | null }>) { s.aviso = { id: Date.now(), ...a.payload }; },
    cerrarAviso(s) { s.aviso = null; },
  },
});

export const { abrirCarrito, cerrarCarrito, alternarMenu, abrirBuscador, cerrarBuscador, abrirVista, cerrarVista, avisar, cerrarAviso } = uiSlice.actions;
export default uiSlice.reducer;
