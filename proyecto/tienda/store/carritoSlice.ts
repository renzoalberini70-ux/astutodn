import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface ItemCarrito {
  clave: string;          // productoId|colorId|talle
  productoId: number;
  slug: string;
  nombre: string;
  colorId: number;
  color: string;
  talle: string;
  cantidad: number;
  precio: number;         // precio unitario final
  foto: string | null;
  encuadre: string;
  maximo: number;         // stock disponible al agregarlo
}

interface CarritoState {
  items: ItemCarrito[];
}

const initialState: CarritoState = { items: [] };

const carritoSlice = createSlice({
  name: 'carrito',
  initialState,
  reducers: {
    hidratar(state, action: PayloadAction<ItemCarrito[]>) {
      state.items = action.payload;
    },
    agregar(state, action: PayloadAction<ItemCarrito>) {
      const nuevo = action.payload;
      const existente = state.items.find((i) => i.clave === nuevo.clave);
      if (existente) {
        existente.maximo = nuevo.maximo;
        existente.precio = nuevo.precio;
        existente.cantidad = Math.min(existente.cantidad + nuevo.cantidad, nuevo.maximo, 9);
      } else {
        state.items.push({ ...nuevo, cantidad: Math.min(nuevo.cantidad, nuevo.maximo, 9) });
      }
    },
    cambiarCantidad(state, action: PayloadAction<{ clave: string; delta: number }>) {
      const item = state.items.find((i) => i.clave === action.payload.clave);
      if (!item) return;
      item.cantidad = Math.min(item.cantidad + action.payload.delta, item.maximo, 9);
      if (item.cantidad < 1) state.items = state.items.filter((i) => i !== item);
    },
    quitar(state, action: PayloadAction<string>) {
      state.items = state.items.filter((i) => i.clave !== action.payload);
    },
    vaciar(state) {
      state.items = [];
    },
  },
});

export const { hidratar, agregar, cambiarCantidad, quitar, vaciar } = carritoSlice.actions;
export default carritoSlice.reducer;
