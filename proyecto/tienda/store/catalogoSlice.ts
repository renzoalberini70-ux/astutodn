import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { mensajeError, tiendaApi } from '@/lib/api';
import type { Categoria, Filtros, Producto } from '@/lib/types';

type Estado = 'inicial' | 'cargando' | 'listo' | 'error';

export const filtrosVacios: Filtros = {
  categoria: '',
  q: '',
  talles: [],
  familias: [],
  precioMax: null,
  oferta: false,
  orden: 'nuevo',
};

interface CatalogoState {
  categorias: Categoria[];
  estadoCategorias: Estado;
  productos: Producto[];
  estado: Estado;
  error: string | null;
  filtros: Filtros;
  novedades: Producto[];
  estadoNovedades: Estado;
  detalle: Producto | null;
  estadoDetalle: Estado;
  errorDetalle: string | null;
}

const initialState: CatalogoState = {
  categorias: [],
  estadoCategorias: 'inicial',
  productos: [],
  estado: 'inicial',
  error: null,
  filtros: filtrosVacios,
  novedades: [],
  estadoNovedades: 'inicial',
  detalle: null,
  estadoDetalle: 'inicial',
  errorDetalle: null,
};

export const cargarCategorias = createAsyncThunk('catalogo/categorias', async (_, { rejectWithValue }) => {
  try { return await tiendaApi.categorias(); } catch (e) { return rejectWithValue(mensajeError(e)); }
});

export const cargarNovedades = createAsyncThunk('catalogo/novedades', async (limite: number | undefined, { rejectWithValue }) => {
  try { return await tiendaApi.novedades(limite); } catch (e) { return rejectWithValue(mensajeError(e)); }
});

export const cargarProductos = createAsyncThunk('catalogo/productos', async (filtros: Filtros, { rejectWithValue }) => {
  try { return await tiendaApi.catalogo(filtros); } catch (e) { return rejectWithValue(mensajeError(e)); }
});

export const cargarProducto = createAsyncThunk('catalogo/detalle', async (slug: string, { rejectWithValue }) => {
  try { return await tiendaApi.producto(slug); } catch (e) { return rejectWithValue(mensajeError(e)); }
});

const catalogoSlice = createSlice({
  name: 'catalogo',
  initialState,
  reducers: {
    setFiltros(state, action: PayloadAction<Partial<Filtros>>) {
      state.filtros = { ...state.filtros, ...action.payload };
    },
    alternarTalle(state, action: PayloadAction<string>) {
      const t = action.payload;
      state.filtros.talles = state.filtros.talles.includes(t) ? state.filtros.talles.filter((x) => x !== t) : [...state.filtros.talles, t];
    },
    alternarFamilia(state, action: PayloadAction<string>) {
      const f = action.payload;
      state.filtros.familias = state.filtros.familias.includes(f) ? state.filtros.familias.filter((x) => x !== f) : [...state.filtros.familias, f];
    },
    limpiarFiltros(state) {
      state.filtros = { ...filtrosVacios, orden: state.filtros.orden };
    },
  },
  extraReducers: (b) => {
    b.addCase(cargarCategorias.pending, (s) => { s.estadoCategorias = 'cargando'; })
     .addCase(cargarCategorias.fulfilled, (s, a) => { s.categorias = a.payload; s.estadoCategorias = 'listo'; })
     .addCase(cargarCategorias.rejected, (s) => { s.estadoCategorias = 'error'; })
     .addCase(cargarNovedades.pending, (s) => { s.estadoNovedades = 'cargando'; })
     .addCase(cargarNovedades.fulfilled, (s, a) => { s.novedades = a.payload; s.estadoNovedades = 'listo'; })
     .addCase(cargarNovedades.rejected, (s) => { s.estadoNovedades = 'error'; })
     .addCase(cargarProductos.pending, (s) => { s.estado = 'cargando'; s.error = null; })
     .addCase(cargarProductos.fulfilled, (s, a) => { s.productos = a.payload; s.estado = 'listo'; })
     .addCase(cargarProductos.rejected, (s, a) => { s.estado = 'error'; s.error = (a.payload as string) ?? 'Error'; })
     .addCase(cargarProducto.pending, (s) => { s.estadoDetalle = 'cargando'; s.errorDetalle = null; })
     .addCase(cargarProducto.fulfilled, (s, a) => { s.detalle = a.payload; s.estadoDetalle = 'listo'; })
     .addCase(cargarProducto.rejected, (s, a) => { s.estadoDetalle = 'error'; s.errorDetalle = (a.payload as string) ?? 'Error'; s.detalle = null; });
  },
});

export const { setFiltros, alternarTalle, alternarFamilia, limpiarFiltros } = catalogoSlice.actions;
export default catalogoSlice.reducer;
