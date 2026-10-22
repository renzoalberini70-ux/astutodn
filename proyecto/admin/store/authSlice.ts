import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { adminApi, CLAVE_SESION, leerSesion, mensajeError } from '@/lib/api';
import type { Sesion } from '@/lib/types';

interface AuthState { sesion: Sesion | null; lista: boolean; cargando: boolean; error: string | null }
const initialState: AuthState = { sesion: null, lista: false, cargando: false, error: null };

export const iniciarSesion = createAsyncThunk('auth/login', async ({ email, password }: { email: string; password: string }, { rejectWithValue }) => {
  try {
    const s = await adminApi.login(email, password);
    try { localStorage.setItem(CLAVE_SESION, JSON.stringify(s)); } catch { /* ignorar */ }
    return s;
  } catch (e) {
    return rejectWithValue(mensajeError(e));
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    restaurar(s) { s.sesion = leerSesion(); s.lista = true; },
    cerrarSesion(s) {
      s.sesion = null;
      try { localStorage.removeItem(CLAVE_SESION); } catch { /* ignorar */ }
    },
  },
  extraReducers: (b) => {
    b.addCase(iniciarSesion.pending, (s) => { s.cargando = true; s.error = null; })
     .addCase(iniciarSesion.fulfilled, (s, a) => { s.cargando = false; s.sesion = a.payload; s.lista = true; })
     .addCase(iniciarSesion.rejected, (s, a) => { s.cargando = false; s.error = (a.payload as string) ?? 'Error'; });
  },
});

export const { restaurar, cerrarSesion } = authSlice.actions;
export default authSlice.reducer;
