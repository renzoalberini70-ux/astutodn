'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { tiendaApi, mensajeError } from '@/lib/api';
import { INSTAGRAM, LOCAL, WHATSAPP, pesos } from '@/lib/formato';
import type { PedidoPublico } from '@/lib/types';

const fecha = (iso: string | null | undefined) =>
  iso ? new Date(iso).toLocaleString('es-AR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';

/** Página que el comprador guarda para ver en qué anda su pedido y seguir el envío. */
export default function EstadoPedido({ codigo }: { codigo: string }) {
  const [p, setP] = useState<PedidoPublico | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let vivo = true;
    const cargar = () => tiendaApi.pedido(codigo).then((r) => vivo && setP(r)).catch((e) => vivo && setError(mensajeError(e)));
    cargar();
    const t = setInterval(cargar, 60000); // se actualiza sola cada minuto
    return () => { vivo = false; clearInterval(t); };
  }, [codigo]);

  if (error) {
    return (
      <section className="wrap flex min-h-[50vh] flex-col items-start justify-center gap-4 py-16">
        <h1 className="titulo m-0 text-[clamp(40px,6vw,80px)]">No encontramos el pedido</h1>
        <p className="m-0 opacity-75">{error}</p>
        <Link href="/" className="btn-ghost">Volver a la tienda</Link>
      </section>
    );
  }
  if (!p) return <section className="wrap min-h-[50vh] py-16 opacity-60">Cargando…</section>;

  const envio = p.entrega === 'ENVIO' && p.envio;
  const orden = ['PENDIENTE', 'PAGADO', 'DESPACHADO', 'ENTREGADO'];
  const nivel = orden.indexOf(p.estado);
  const pasos = envio
    ? [
        { t: 'Pedido recibido', d: fecha(p.creadoEn) },
        { t: 'Pago confirmado', d: '' },
        { t: 'Despachado', d: p.envio?.despachadoEn ? `${fecha(p.envio.despachadoEn)} · ${p.envio.transporteNombre ?? ''}` : 'Lo preparamos y lo llevamos al transporte' },
        { t: p.envio?.modalidad === 'SUCURSAL' ? 'Retirado en sucursal' : 'Entregado', d: '' },
      ]
    : [
        { t: 'Pedido recibido', d: fecha(p.creadoEn) },
        { t: 'Pago confirmado', d: '' },
        { t: 'Retirado en el local', d: LOCAL },
      ];
  const actual = envio ? nivel : (p.estado === 'ENTREGADO' ? 2 : nivel);
  const cancelado = p.estado === 'CANCELADO' || p.estado === 'RECHAZADO';
  const contacto = WHATSAPP
    ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hola ASTUTODN! Consulto por mi pedido ${p.codigo}.`)}`
    : `https://www.instagram.com/${INSTAGRAM}/`;

  return (
    <section className="wrap flex flex-col gap-8 py-10 lg:py-16">
      <div>
        <span className="text-sm opacity-60">Pedido {p.codigo}</span>
        <h1 className="titulo m-0 mt-1 text-[clamp(40px,6vw,84px)]">{cancelado ? 'Pedido cancelado' : 'Estado de tu pedido'}</h1>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col gap-6">
          {!cancelado && (
            <ol className="m-0 flex list-none flex-col p-0">
              {pasos.map((s, i) => {
                const hecho = i <= actual;
                return (
                  <li key={s.t} className="relative flex gap-4 pb-6 last:pb-0">
                    {i < pasos.length - 1 && <span className={`absolute left-[11px] top-6 h-full w-0.5 ${i < actual ? 'bg-ink' : 'bg-ink/15'}`} />}
                    <span className={`relative z-[1] grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] ${hecho ? 'bg-ink text-paper' : 'border-2 border-ink/20 bg-chalk'}`}>{hecho ? '✓' : ''}</span>
                    <div>
                      <b className={hecho ? '' : 'opacity-50'}>{s.t}</b>
                      {s.d && <div className="text-sm opacity-65">{s.d}</div>}
                    </div>
                  </li>
                );
              })}
            </ol>
          )}

          {envio && p.envio?.seguimiento && (
            <div className="flex flex-col gap-3 border-[1.5px] border-ink p-5">
              <span className="text-sm opacity-70">Número de seguimiento · {p.envio.transporteNombre}</span>
              <b className="break-all font-mono text-2xl">{p.envio.seguimiento}</b>
              <div className="flex flex-wrap gap-2.5">
                <button onClick={() => navigator.clipboard?.writeText(p.envio!.seguimiento!)} className="btn-ghost">Copiar número</button>
                {p.envio.seguimientoUrl && <a href={p.envio.seguimientoUrl} target="_blank" rel="noopener noreferrer" className="btn-solid">Seguir envío ↗</a>}
              </div>
              <p className="m-0 text-sm opacity-70">
                {p.envio.modalidad === 'SUCURSAL'
                  ? 'Para retirarlo en la sucursal llevá tu DNI y este número.'
                  : 'Con este número podés ver en qué anda tu paquete en la web del transporte.'}
              </p>
            </div>
          )}
          <a href={contacto} target="_blank" rel="noopener noreferrer" className="btn-ghost self-start">¿Dudas? Escribinos ↗</a>
        </div>

        <aside className="h-fit bg-paper p-5">
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-sm">
            {p.items.map((i, n) => (
              <li key={n} className="flex justify-between gap-3"><span>{i.cantidad} × {i.nombre} <span className="opacity-60">({i.color}, {i.talle})</span></span><span className="font-mono">{pesos(i.precioUnitario * i.cantidad)}</span></li>
            ))}
          </ul>
          {envio && p.envio && (
            <div className="mt-3 border-t border-chalk2 pt-3 text-sm">
              <div className="flex justify-between"><span className="opacity-70">Envío {p.envio.modalidad === 'SUCURSAL' ? 'a sucursal' : 'a domicilio'}{p.envio.transporteNombre ? ` · ${p.envio.transporteNombre}` : ''}</span><span className="font-mono">{p.envio.costo === null ? 'A cotizar' : p.envio.costo === 0 ? 'Gratis' : pesos(p.envio.costo)}</span></div>
              <div className="mt-1 opacity-70">{[p.envio.ciudad, p.envio.provincia, p.envio.codigoPostal].filter(Boolean).join(', ')}</div>
            </div>
          )}
          <div className="mt-3 flex justify-between border-t border-chalk2 pt-3 font-semibold"><span>Total</span><span className="font-mono">{pesos(p.total)}</span></div>
        </aside>
      </div>
    </section>
  );
}
