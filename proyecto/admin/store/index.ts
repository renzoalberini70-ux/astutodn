import { configureStore } from '@reduxjs/toolkit';
import auth from './authSlice';
import productos from './productosSlice';
import ui from './uiSlice';

export const crearStore = () => configureStore({ reducer: { auth, productos, ui } });

export type AppStore = ReturnType<typeof crearStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
