import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { adminApi, mensajeError } from '@/lib/api';
import type { Categoria, Producto, ProductoRequest, Resumen } from '@/lib/types';

type Estado = 'inicial' | 'cargando' | 'listo' | 'error';

interface ProductosState {
  lista: Producto[];
  estadoLista: Estado;
  categorias: Categoria[];
  resumen: Resumen | null;
  actual: Producto | null;
  estadoActual: Estado;
  guardando: boolean;
  error: string | null;
}

const initialState: ProductosState = {
  lista: [], estadoLista: 'inicial', categorias: [], resumen: null,
  actual: null, estadoActual: 'inicial', guardando: false, error: null,
};

const conError = <A, R>(fn: (arg: A) => Promise<R>) => async (arg: A, { rejectWithValue }: { rejectWithValue: (v: string) => unknown }) => {
  try { return await fn(arg); } catch (e) { return rejectWithValue(mensajeError(e)) as never; }
};

export const cargarLista = createAsyncThunk('productos/lista', conError((_: void) => adminApi.productos()));
export const cargarCategorias = createAsyncThunk('productos/categorias', conError((_: void) => adminApi.categorias()));
export const cargarResumen = createAsyncThunk('productos/resumen', conError((_: void) => adminApi.resumen()));
export const cargarProducto = createAsyncThunk('productos/actual', conError((id: number) => adminApi.producto(id)));
export const guardarProducto = createAsyncThunk('productos/guardar',
  conError(({ id, data }: { id: number | null; data: ProductoRequest }) => (id ? adminApi.actualizar(id, data) : adminApi.crear(data))));
export const cambiarVisible = createAsyncThunk('productos/visible',
  conError(({ id, visible }: { id: number; visible: boolean }) => adminApi.visible(id, visible)));
export const eliminarProducto = createAsyncThunk('productos/eliminar', conError(async (id: number) => { await adminApi.eliminar(id); return id; }));
export const subirFotos = createAsyncThunk('productos/subirFotos',
  conError(async ({ productoId, colorId, archivos }: { productoId: number; colorId: number; archivos: File[] }) => {
    await adminApi.subirFotos(colorId, archivos);
    return adminApi.producto(productoId);
  }));
export const eliminarFoto = createAsyncThunk('productos/eliminarFoto',
  conError(async ({ productoId, fotoId }: { productoId: number; fotoId: number }) => {
    await adminApi.eliminarFoto(fotoId);
    return adminApi.producto(productoId);
  }));
export const hacerPrincipal = createAsyncThunk('productos/principal',
  conError(async ({ productoId, colorId, ids }: { productoId: number; colorId: number; ids: number[] }) => {
    await adminApi.ordenarFotos(colorId, ids);
    return adminApi.producto(productoId);
  }));

const reemplazar = (lista: Producto[], p: Producto) => {
  const i = lista.findIndex((x) => x.id === p.id);
  if (i >= 0) lista[i] = p; else lista.unshift(p);
};

const productosSlice = createSlice({
  name: 'productos',
  initialState,
  reducers: {
    limpiarActual(s) { s.actual = null; s.estadoActual = 'inicial'; s.error = null; },
  },
  extraReducers: (b) => {
    b.addCase(cargarLista.pending, (s) => { s.estadoLista = 'cargando'; })
     .addCase(cargarLista.fulfilled, (s, a) => { s.lista = a.payload as Producto[]; s.estadoLista = 'listo'; })
     .addCase(cargarLista.rejected, (s, a) => { s.estadoLista = 'error'; s.error = a.payload as string; })
     .addCase(cargarCategorias.fulfilled, (s, a) => { s.categorias = a.payload as Categoria[]; })
     .addCase(cargarResumen.fulfilled, (s, a) => { s.resumen = a.payload as Resumen; })
     .addCase(cargarProducto.pending, (s) => { s.estadoActual = 'cargando'; s.error = null; })
     .addCase(cargarProducto.fulfilled, (s, a) => { s.actual = a.payload as Producto; s.estadoActual = 'listo'; })
     .addCase(cargarProducto.rejected, (s, a) => { s.estadoActual = 'error'; s.error = a.payload as string; });

    for (const thunk of [guardarProducto, subirFotos, eliminarFoto, hacerPrincipal]) {
      b.addCase(thunk.pending, (s) => { s.guardando = true; s.error = null; })
       .addCase(thunk.fulfilled, (s, a) => {
         const p = a.payload as Producto;
         s.guardando = false; s.actual = p; s.estadoActual = 'listo'; reemplazar(s.lista, p);
       })
       .addCase(thunk.rejected, (s, a) => { s.guardando = false; s.error = a.payload as string; });
    }
    b.addCase(cambiarVisible.fulfilled, (s, a) => { reemplazar(s.lista, a.payload as Producto); })
     .addCase(eliminarProducto.fulfilled, (s, a) => { s.lista = s.lista.filter((p) => p.id !== a.payload); s.actual = null; });
  },
});

export const { limpiarActual } = productosSlice.actions;
export default productosSlice.reducer;
