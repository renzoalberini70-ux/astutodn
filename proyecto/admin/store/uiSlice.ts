import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface UiState { aviso: { id: number; texto: string; tipo: 'ok' | 'error' } | null }
const initialState: UiState = { aviso: null };

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    avisar(s, a: PayloadAction<{ texto: string; tipo?: 'ok' | 'error' }>) { s.aviso = { id: Date.now(), texto: a.payload.texto, tipo: a.payload.tipo ?? 'ok' }; },
    cerrarAviso(s) { s.aviso = null; },
  },
});

export const { avisar, cerrarAviso } = uiSlice.actions;
export default uiSlice.reducer;
