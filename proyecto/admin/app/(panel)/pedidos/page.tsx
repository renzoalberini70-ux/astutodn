'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAppDispatch } from '@/store/hooks';
import { avisar } from '@/store/uiSlice';
import { adminApi, mensajeError } from '@/lib/api';
import { pesos, TIENDA_URL } from '@/lib/formato';
import type { EstadoPedido, Pedido } from '@/lib/types';

const ESTADOS: Record<EstadoPedido, { texto: string; clase: string }> = {
  PAGADO: { texto: 'Pagado · preparar', clase: 'bg-okbg text-ok' },
  DESPACHADO: { texto: 'Despachado', clase: 'bg-[#DCE8F7] text-[#1F3F75]' },
  PENDIENTE: { texto: 'Esperando pago', clase: 'bg-warnbg text-warn' },
  RECHAZADO: { texto: 'Pago rechazado', clase: 'bg-sale/10 text-sale' },
  ENTREGADO: { texto: 'Entregado', clase: 'bg-chalk2 text-ink' },
  CANCELADO: { texto: 'Cancelado', clase: 'bg-ink text-paper' },
};

const FILTROS: [string, string][] = [['PAGADO', 'Para preparar'], ['PENDIENTE', 'Esperando pago'], ['DESPACHADO', 'Despachados'], ['ENTREGADO', 'Entregados'], ['todos', 'Todos']];

const fecha = (iso: string) =>
  new Date(iso).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

// "Chomba Texturada (Negro, talle S)", "Buzo (Gris, talle M) y Jean (Negro, talle 42)"
const prendas = (p: Pedido) => {
  const l = p.items.map((i) => `${i.cantidad > 1 ? i.cantidad + ' × ' : ''}${i.nombre} (${i.color}, talle ${i.talle})`);
  return l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1] : l[0] ?? '';
};

const numeroWa = (tel: string) => {
  let n = tel.replace(/\D/g, '');
  if (n.startsWith('0')) n = n.slice(1);
  if (!n.startsWith('54')) n = '549' + n;
  return n;
};

const whatsapp = (p: Pedido) => {
  const nombre = p.nombre.trim().split(/\s+/)[0];
  const texto = `Hola ${nombre}! Te escribimos de ASTUTODN por tu compra de ${prendas(p)}.`;
  return `https://wa.me/${numeroWa(p.telefono)}?text=${encodeURIComponent(texto)}`;
};

/** Mensaje de "ya despachamos" con el número de seguimiento y el link al estado del pedido. */
/** El transporte lo elige el local al despachar (el comprador solo elige sucursal o domicilio). */
const TRANSPORTES = [['VIACARGO', 'Vía Cargo'], ['CORREO', 'Correo Argentino'], ['BUSPACK', 'Bus Pack']] as const;

const whatsappDespacho = (p: Pedido) => {
  const nombre = p.nombre.trim().split(/\s+/)[0];
  const e = p.envio!;
  const texto = [
    `Hola ${nombre}! Ya despachamos tu compra de ${prendas(p)}${e.transporteNombre ? ` por ${e.transporteNombre}` : ''}.`,
    `Número de seguimiento: ${e.seguimiento}`,
    e.modalidad === 'SUCURSAL' ? 'Para retirarlo en la sucursal llevá tu DNI y este número.' : '',
    `Seguí tu pedido acá: ${TIENDA_URL.replace(/\/$/, '')}/pedido/${p.codigo}`,
  ].filter(Boolean).join('\n');
  return `https://wa.me/${numeroWa(p.telefono)}?text=${encodeURIComponent(texto)}`;
};

function Despachar({ p, alListo }: { p: Pedido; alListo: () => void }) {
  const dispatch = useAppDispatch();
  const [numero, setNumero] = useState(p.envio?.seguimiento ?? '');
  const [transporte, setTransporte] = useState<string>(p.envio?.transporte ?? '');
  const [guardando, setGuardando] = useState(false);
  const guardar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!numero.trim() || !transporte) return;
    setGuardando(true);
    try {
      await adminApi.despachar(p.id, numero.trim(), transporte);
      dispatch(avisar({ texto: `Pedido ${p.codigo} despachado` }));
      alListo();
    } catch (err) {
      dispatch(avisar({ texto: mensajeError(err), tipo: 'error' }));
    } finally {
      setGuardando(false);
    }
  };
  return (
    <form onSubmit={guardar} className="flex w-full flex-wrap items-center gap-2 bg-paper p-3">
      <span className="text-sm font-semibold">Despachar por</span>
      <select value={transporte} onChange={(e) => setTransporte(e.target.value)} className="input w-auto" aria-label="Transporte">
        <option value="">Elegí transporte</option>
        {TRANSPORTES.map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
      </select>
      <input value={numero} onChange={(e) => setNumero(e.target.value)} placeholder="N° de seguimiento / guía" className="input max-w-[260px] flex-1 font-mono" />
      <button disabled={guardando || !numero.trim() || !transporte} className="btn-solid">{guardando ? 'Guardando…' : p.envio?.seguimiento ? 'Corregir número' : 'Marcar despachado'}</button>
    </form>
  );
}

export default function Pedidos() {
  const dispatch = useAppDispatch();
  const [lista, setLista] = useState<Pedido[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [filtro, setFiltro] = useState('PAGADO');
  const [ocupado, setOcupado] = useState<number | null>(null);

  const cargar = useCallback(async () => {
    try {
      setLista(await adminApi.pedidos());
      setError('');
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setCargando(false);
    }
  }, []);


  // Pregunta a Mercado Pago por los pedidos que siguen esperando pago
  const [revisando, setRevisando] = useState(false);
  const revisar = async () => {
    setRevisando(true);
    try {
      setLista(await adminApi.revisarPedidos());
      setError('');
    } catch (e) {
      setError(mensajeError(e));
    } finally {
      setRevisando(false);
    }
  };

  // Automático: al abrir la página y cada 10 segundos revisa los pagos en Mercado Pago y trae los pedidos nuevos.
  // Solo mientras la pestaña está visible, para no consultar de más.
  useEffect(() => {
    let vivo = true;
    const tic = async () => {
      if (document.visibilityState !== 'visible') return;
      try {
        const l = await adminApi.revisarPedidos();
        if (vivo) { setLista(l); setError(''); }
      } catch {
        if (vivo) cargar();
      } finally {
        if (vivo) setCargando(false);
      }
    };
    tic();
    const t = setInterval(tic, 10000);
    const alVolver = () => { if (document.visibilityState === 'visible') tic(); };
    document.addEventListener('visibilitychange', alVolver);
    return () => { vivo = false; clearInterval(t); document.removeEventListener('visibilitychange', alVolver); };
  }, [cargar]);

  const cantidad = useMemo(() => {
    const c: Record<string, number> = { todos: lista.length };
    lista.forEach((p) => { c[p.estado] = (c[p.estado] ?? 0) + 1; });
    return c;
  }, [lista]);

  const visibles = filtro === 'todos' ? lista : lista.filter((p) => p.estado === filtro);

  const cambiar = async (p: Pedido, estado: EstadoPedido, confirmar?: string) => {
    if (confirmar && !window.confirm(confirmar)) return;
    setOcupado(p.id);
    try {
      await adminApi.estadoPedido(p.id, estado);
      dispatch(avisar({ texto: `Pedido ${p.codigo}: ${ESTADOS[estado].texto.toLowerCase()}` }));
      await cargar();
    } catch (e) {
      dispatch(avisar({ texto: mensajeError(e), tipo: 'error' }));
    } finally {
      setOcupado(null);
    }
  };

  return (
    <div className="flex max-w-[1100px] flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="titulo text-5xl md:text-6xl">Pedidos</h1>
        <button onClick={revisar} disabled={revisando} className="btn-ghost">{revisando ? 'Revisando pagos…' : 'Actualizar'}</button>
      </div>

      <div className="flex flex-wrap gap-2.5">
        {FILTROS.map(([k, t]) => (
          <button key={k} onClick={() => setFiltro(k)} className={`btn ${filtro === k ? 'border-ink bg-ink text-paper' : 'border-ink/25'}`}>
            {t}{cantidad[k] ? ` (${cantidad[k]})` : ''}
          </button>
        ))}
      </div>

      {error && <p className="text-sale">{error}</p>}
      {cargando && <p className="opacity-60">Cargando…</p>}
      {!cargando && !error && visibles.length === 0 && (
        <div className="border border-chalk2 bg-white p-8 text-center opacity-70">
          {filtro === 'PAGADO' ? 'No hay pedidos para preparar. Cuando alguien pague en la web, aparece acá.' : 'No hay pedidos en esta sección.'}
        </div>
      )}

      <div className="flex flex-col gap-3">
        {visibles.map((p) => (
          <article key={p.id} className={`border border-chalk2 bg-white p-4 md:p-5 ${p.estado === 'CANCELADO' ? 'opacity-60' : ''}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <b className="font-mono text-base">{p.codigo}</b>
                <span className={`pastilla ${ESTADOS[p.estado].clase}`}>
                  {p.estado === 'PENDIENTE' && p.metodo === 'TRANSFERENCIA' ? 'Esperando transferencia' : ESTADOS[p.estado].texto}
                </span>
                <span className="pastilla border border-ink/20">{p.metodo === 'TRANSFERENCIA' ? 'Transferencia' : 'Mercado Pago'}</span>
                <span className="text-xs opacity-60">{fecha(p.creadoEn)}</span>
              </div>
              <div className="text-right">
                <b className="font-mono text-xl tabular-nums">{pesos(p.total)}</b>
                {p.descuento > 0 && <div className="text-xs opacity-60">incluye − {pesos(p.descuento)} de descuento</div>}
              </div>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-[1fr_1.2fr]">
              <div className="text-sm">
                <b className="block text-base">{p.nombre}</b>
                <a href={whatsapp(p)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{p.telefono} · WhatsApp ↗</a>
                {p.email && <div className="opacity-70">{p.email}</div>}
                {p.entrega === 'RETIRO' || !p.envio ? (
                  <div className="mt-2"><b>Retira en el local</b></div>
                ) : (
                  <div className="mt-2 border-l-2 border-ink/20 pl-3">
                    <b>{p.envio.modalidad === 'SUCURSAL' ? 'Envío a sucursal' : 'Envío a domicilio'}{p.envio.transporteNombre ? ` · ${p.envio.transporteNombre}` : ''}</b>
                    <span className="ml-2 font-mono text-xs">{p.envio.costo === null ? 'A COTIZAR' : p.envio.costo === 0 ? 'GRATIS' : pesos(p.envio.costo)}</span>
                    <div className="opacity-80">{[p.envio.ciudad, p.envio.provincia, p.envio.codigoPostal].filter(Boolean).join(', ')}</div>
                    {p.direccion && <div className="opacity-80">{p.envio.modalidad === 'SUCURSAL' ? 'Sucursal: ' : ''}{p.direccion}</div>}
                    {p.dni && <div className="opacity-80">DNI {p.dni}</div>}
                    {p.envio.seguimiento && <div className="mt-1">Seguimiento: <b className="font-mono">{p.envio.seguimiento}</b></div>}
                  </div>
                )}
                {p.nota && <div className="mt-2 bg-paper p-2.5 italic">“{p.nota}”</div>}
              </div>
              <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-sm">
                {p.items.map((i, n) => (
                  <li key={n} className="flex justify-between gap-3 border-b border-chalk2 pb-1.5 last:border-0">
                    <span><b>{i.cantidad} ×</b> {i.nombre} <span className="opacity-60">· {i.color} · {i.talle}</span></span>
                    <span className="font-mono tabular-nums">{pesos(i.precioUnitario * i.cantidad)}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              {p.entrega === 'ENVIO' && (p.estado === 'PAGADO' || p.estado === 'DESPACHADO') && <Despachar p={p} alListo={cargar} />}
              {p.estado === 'DESPACHADO' && p.envio?.seguimiento && (
                <a href={whatsappDespacho(p)} target="_blank" rel="noopener noreferrer" className="btn-solid">Avisar al cliente por WhatsApp ↗</a>
              )}
              {p.estado === 'PAGADO' && p.entrega === 'RETIRO' && (
                <button disabled={ocupado === p.id} onClick={() => cambiar(p, 'ENTREGADO')} className="btn-solid">Marcar retirado</button>
              )}
              {p.estado === 'DESPACHADO' && (
                <button disabled={ocupado === p.id} onClick={() => cambiar(p, 'ENTREGADO')} className="btn-ghost">Marcar entregado</button>
              )}
              {(p.estado === 'PENDIENTE' || p.estado === 'RECHAZADO') && (
                <button disabled={ocupado === p.id} onClick={() => cambiar(p, 'PAGADO', p.metodo === 'TRANSFERENCIA'
                  ? `¿Ya te llegó la transferencia de ${pesos(p.total)} de ${p.nombre}?`
                  : 'Marcar como pagado descuenta el stock. ¿Ya cobraste este pedido?')} className={p.metodo === 'TRANSFERENCIA' ? 'btn-solid' : 'btn-ghost'}>
                  {p.metodo === 'TRANSFERENCIA' ? 'Llegó la transferencia' : 'Marcar pagado'}
                </button>
              )}
              {p.estado === 'ENTREGADO' && (
                <button disabled={ocupado === p.id} onClick={() => cambiar(p, 'PAGADO')} className="btn-ghost">Volver a “para preparar”</button>
              )}
              {p.estado !== 'CANCELADO' && (
                <button disabled={ocupado === p.id} onClick={() => cambiar(p, 'CANCELADO', p.stockDescontado
                  ? 'Cancelar el pedido devuelve las prendas al stock. Si fue pagado, la devolución del dinero se hace desde Mercado Pago. ¿Cancelar?'
                  : '¿Cancelar este pedido?')} className="text-sm underline underline-offset-4 opacity-60 hover:opacity-100">Cancelar pedido</button>
              )}
              {p.mpPagoId && <span className="ml-auto font-mono text-[11px] opacity-50">Pago MP #{p.mpPagoId}</span>}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
