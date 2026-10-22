'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAppDispatch } from '@/store/hooks';
import { avisar } from '@/store/uiSlice';
import { adminApi, mensajeError } from '@/lib/api';
import type { Arrepentimiento, EstadoArrepentimiento } from '@/lib/types';

const ESTADOS: Record<EstadoArrepentimiento, { texto: string; clase: string }> = {
  NUEVO: { texto: 'Nuevo · contactar', clase: 'bg-sale/10 text-sale' },
  EN_CURSO: { texto: 'En curso', clase: 'bg-warnbg text-warn' },
  RESUELTO: { texto: 'Resuelto', clase: 'bg-okbg text-ok' },
};

const fecha = (iso: string) => new Date(iso).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });

const numeroWa = (tel: string) => {
  let n = tel.replace(/\D/g, '');
  if (n.startsWith('0')) n = n.slice(1);
  if (!n.startsWith('54')) n = '549' + n;
  return n;
};

/** Solicitudes del Botón de arrepentimiento (la ley pide responder rápido: contactá al cliente en el día). */
export default function Arrepentimientos() {
  const dispatch = useAppDispatch();
  const [lista, setLista] = useState<Arrepentimiento[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    try { setLista(await adminApi.arrepentimientos()); setError(''); }
    catch (e) { setError(mensajeError(e)); }
    finally { setCargando(false); }
  }, []);

  useEffect(() => {
    cargar();
    const t = setInterval(cargar, 30000);
    return () => clearInterval(t);
  }, [cargar]);

  const cambiar = async (a: Arrepentimiento, estado: EstadoArrepentimiento) => {
    try { await adminApi.estadoArrepentimiento(a.id, estado); dispatch(avisar({ texto: `Solicitud ${a.codigo}: ${ESTADOS[estado].texto}` })); cargar(); }
    catch (e) { dispatch(avisar({ texto: mensajeError(e), tipo: 'error' })); }
  };

  const nuevos = lista.filter((a) => a.estado === 'NUEVO').length;

  return (
    <div className="flex max-w-[1100px] flex-col gap-6">
      <div>
        <h1 className="titulo text-5xl md:text-6xl">Arrepentimientos</h1>
        <p className="mt-3 max-w-[64ch] opacity-75">Clientes que usaron el Botón de arrepentimiento de la web. Tienen 10 días desde que recibieron la compra. Contactalos, coordiná la devolución (sin costo para ellos) y reintegrá el dinero por el mismo medio de pago. Si el pedido estaba pago, cancelalo en <b>Pedidos</b> para que vuelva el stock.</p>
      </div>
      {nuevos > 0 && <p className="m-0 bg-sale/10 px-4 py-3 text-sm font-semibold text-sale">Tenés {nuevos} {nuevos === 1 ? 'solicitud nueva' : 'solicitudes nuevas'} para contactar.</p>}
      {error && <p className="m-0 bg-sale/10 px-4 py-3 text-sm text-sale">{error}</p>}
      {cargando ? <p className="opacity-60">Cargando…</p> : lista.length === 0 ? (
        <p className="border border-chalk2 bg-white p-6 opacity-70">Todavía no hay solicitudes.</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {lista.map((a) => {
            const texto = `Hola ${a.nombre.trim().split(/\s+/)[0]}! Te escribimos de ASTUTODN por tu solicitud de arrepentimiento (código ${a.codigo}${a.pedido ? `, pedido ${a.pedido}` : ''}). Coordinemos la devolución de la prenda y el reintegro.`;
            return (
              <li key={a.id} className="grid gap-4 border border-chalk2 bg-white p-5 md:grid-cols-[1fr_auto]">
                <div className="flex flex-col gap-1.5 text-sm">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <b className="font-mono text-base tracking-wider">{a.codigo}</b>
                    <span className={`pastilla ${ESTADOS[a.estado].clase}`}>{ESTADOS[a.estado].texto}</span>
                    <span className="opacity-60">{fecha(a.creadoEn)}</span>
                  </div>
                  <b className="text-base">{a.nombre}</b>
                  <span className="opacity-80">DNI {a.dni} · {a.telefono}{a.email ? ` · ${a.email}` : ''}</span>
                  <span>Pedido: {a.pedido ? <b className="font-mono">{a.pedido}</b> : <span className="opacity-60">no indicado</span>}{a.pedido && !a.pedidoId && <span className="ml-2 text-xs text-sale">(no existe en el sistema)</span>}</span>
                  {a.motivo && <p className="m-0 mt-1 bg-paper px-3 py-2">{a.motivo}</p>}
                </div>
                <div className="flex flex-wrap items-start gap-2 md:flex-col md:items-stretch">
                  <a href={`https://wa.me/${numeroWa(a.telefono)}?text=${encodeURIComponent(texto)}`} target="_blank" rel="noopener noreferrer" className="btn-solid">WhatsApp al cliente ↗</a>
                  {a.estado !== 'EN_CURSO' && a.estado !== 'RESUELTO' && <button onClick={() => cambiar(a, 'EN_CURSO')} className="btn-ghost">Marcar en curso</button>}
                  {a.estado !== 'RESUELTO' && <button onClick={() => cambiar(a, 'RESUELTO')} className="btn-ghost">Marcar resuelto</button>}
                  {a.estado === 'RESUELTO' && <button onClick={() => cambiar(a, 'EN_CURSO')} className="btn-ghost">Reabrir</button>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
