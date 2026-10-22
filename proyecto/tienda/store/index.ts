import { configureStore } from '@reduxjs/toolkit';
import catalogo from './catalogoSlice';
import carrito from './carritoSlice';
import ui from './uiSlice';

export const crearStore = () => configureStore({ reducer: { catalogo, carrito, ui } });

export type AppStore = ReturnType<typeof crearStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];

export const selectCantidadCarrito = (s: RootState) => s.carrito.items.reduce((a, i) => a + i.cantidad, 0);
export const selectSubtotal = (s: RootState) => s.carrito.items.reduce((a, i) => a + i.cantidad * i.precio, 0);
