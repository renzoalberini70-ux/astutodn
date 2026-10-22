'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useAppDispatch } from '@/store/hooks';
import { vaciar } from '@/store/carritoSlice';
import { tiendaApi, mensajeError } from '@/lib/api';
import { INSTAGRAM, LOCAL, WHATSAPP, pesos } from '@/lib/formato';
import type { PedidoPublico } from '@/lib/types';

/** "Chomba Texturada Contraste", "2 × Jean Mom Negro" o "3 prendas" */
function resumenPrendas(p: PedidoPublico) {
  const unidades = p.items.reduce((a, i) => a + i.cantidad, 0);
  if (p.items.length === 1) return `${p.items[0].cantidad > 1 ? p.items[0].cantidad + ' × ' : ''}${p.items[0].nombre}`;
  return `${unidades} prendas`;
}

/** Mercado Pago vuelve acá con ?external_reference=CODIGO&payment_id=123&status=approved */
export default function Resultado() {
  const params = useSearchParams();
  const dispatch = useAppDispatch();
  const codigo = params.get('external_reference') || params.get('pedido') || (typeof window !== 'undefined' ? localStorage.getItem('astutodn-ultimo-pedido') : null);
  const pagoId = params.get('payment_id') || params.get('collection_id');
  const statusMp = params.get('status') || params.get('collection_status');

  const [pedido, setPedido] = useState<PedidoPublico | null>(null);
  const [error, setError] = useState('');
  const intentos = useRef(0);

  useEffect(() => {
    if (!codigo) { setError('No encontramos tu pedido.'); return; }
    let vivo = true;
    let timer: ReturnType<typeof setTimeout>;
    const consultar = async () => {
      try {
        const p = await tiendaApi.pedido(codigo, pagoId && pagoId !== 'null' ? pagoId : null);
        if (!vivo) return;
        setPedido(p);
        if (p.metodo === 'TRANSFERENCIA' && p.estado !== 'CANCELADO') {
          // Por transferencia el pedido ya quedó registrado: se vacía el carrito y no hace falta reconsultar
          dispatch(vaciar());
        } else if (p.estado === 'PAGADO' || p.estado === 'ENTREGADO') {
          dispatch(vaciar());
          try { localStorage.removeItem('astutodn-ultimo-pedido'); } catch { /* ignorar */ }
        } else if (p.estado === 'PENDIENTE' && intentos.current < 8) {
          // A veces Mercado Pago tarda unos segundos en confirmar: volvemos a preguntar
          intentos.current += 1;
          timer = setTimeout(consultar, 4000);
        }
      } catch (e) {
        if (vivo) setError(mensajeError(e));
      }
    };
    consultar();
    return () => { vivo = false; clearTimeout(timer); };
  }, [codigo, pagoId, dispatch]);

  const contacto = WHATSAPP
    ? { href: `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(pedido ? `Hola ASTUTODN, hice una compra en la web: ${resumenPrendas(pedido)}.` : 'Hola ASTUTODN, hice una compra en la web.')}`, texto: 'Escribinos por WhatsApp ↗' }
    : { href: `https://www.instagram.com/${INSTAGRAM}/`, texto: 'Escribinos por Instagram ↗' };

  if (error) {
    return (
      <Marco titulo="No pudimos ver tu pedido" texto={error}>
        <a href={contacto.href} target="_blank" rel="noopener noreferrer" className="btn-solid">{contacto.texto}</a>
        <Link href="/" className="btn-ghost">Volver a la tienda</Link>
      </Marco>
    );
  }

  if (!pedido) {
    return <Marco titulo="Confirmando tu pago…" texto="Esto tarda unos segundos." cargando />;
  }

  const pagado = pedido.estado === 'PAGADO' || pedido.estado === 'ENTREGADO';

  if (pedido.metodo === 'TRANSFERENCIA' && pedido.estado === 'PENDIENTE' && pedido.transferencia) {
    return <Transferir pedido={pedido} contacto={contacto} />;
  }

  const rechazado = pedido.estado === 'RECHAZADO' || pedido.estado === 'CANCELADO' || (pedido.metodo !== 'TRANSFERENCIA' && (statusMp === 'rejected' || statusMp === 'null'));

  return (
    <Marco
      titulo={pagado ? '¡Gracias por tu compra!' : rechazado ? 'El pago no se completó' : 'Tu pago está en proceso'}
      texto={pagado
        ? pedido.entrega === 'RETIRO'
          ? 'Ya registramos tu pago. Te escribimos por WhatsApp cuando esté listo para retirar en el local (' + LOCAL + ').'
          : 'Ya registramos tu pago. Cuando lo despachemos te mandamos el número de seguimiento por WhatsApp.'
        : rechazado
          ? 'No se hizo ningún cobro. Tu carrito sigue guardado para que pruebes con otro medio de pago.'
          : 'Mercado Pago todavía no confirmó el pago (pasa con efectivo o algunas tarjetas). Te avisamos apenas se acredite.'}
      tono={pagado ? 'ok' : rechazado ? 'error' : 'espera'}
    >
      <div className="w-full max-w-md bg-paper p-5">
        <div className="mb-3 flex justify-between gap-3 text-sm"><span className="opacity-65">Pedido</span><b className="text-right">{resumenPrendas(pedido)}</b></div>
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0 text-sm">
          {pedido.items.map((i, n) => (
            <li key={n} className="flex justify-between gap-3"><span>{i.cantidad} × {i.nombre} <span className="opacity-60">({i.color}, {i.talle})</span></span><span className="font-mono tabular-nums">{pesos(i.precioUnitario * i.cantidad)}</span></li>
          ))}
        </ul>
        {pedido.envio && (
          <div className="mt-3 flex justify-between border-t border-chalk2 pt-3 text-sm"><span className="opacity-65">Envío {pedido.envio.modalidad === 'SUCURSAL' ? 'a sucursal' : 'a domicilio'}</span><span className="font-mono">{pedido.envio.costo === null ? 'A cotizar' : pedido.envio.costo === 0 ? 'Gratis' : pesos(pedido.envio.costo)}</span></div>
        )}
        <div className="mt-3 flex justify-between border-t border-chalk2 pt-3 font-semibold"><span>Total</span><span className="font-mono">{pesos(pedido.total)}</span></div>
      </div>
      <Link href={`/pedido/${pedido.codigo}`} className="text-sm underline underline-offset-4">Ver el estado de tu pedido{pedido.envio ? ' y el seguimiento del envío' : ''} →</Link>
      {rechazado ? (
        <Link href="/checkout" className="btn-solid">Intentar de nuevo</Link>
      ) : (
        <Link href="/" className="btn-solid">Seguir mirando</Link>
      )}
      <a href={contacto.href} target="_blank" rel="noopener noreferrer" className="btn-ghost">{contacto.texto}</a>
    </Marco>
  );
}

function Copiable({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    try { await navigator.clipboard.writeText(valor); setCopiado(true); setTimeout(() => setCopiado(false), 1800); } catch { /* sin portapapeles */ }
  };
  return (
    <div className="flex items-center justify-between gap-3 border-b border-chalk2 py-3 last:border-0">
      <div className="min-w-0">
        <div className="text-xs opacity-60">{etiqueta}</div>
        <div className="break-all font-mono text-[15px] font-medium">{valor}</div>
      </div>
      <button onClick={copiar} className="shrink-0 border-[1.5px] border-ink/20 px-3 py-2 text-xs font-semibold transition-colors hover:border-ink">
        {copiado ? '¡Copiado!' : 'Copiar'}
      </button>
    </div>
  );
}

function Transferir({ pedido, contacto }: { pedido: PedidoPublico; contacto: { href: string; texto: string } }) {
  const t = pedido.transferencia!;
  const comprobante = WHATSAPP
    ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hola ASTUTODN! Te mando el comprobante de la transferencia de ${pesos(pedido.total)} por mi compra de ${resumenPrendas(pedido)}.`)}`
    : contacto.href;
  return (
    <Marco
      titulo="Último paso: transferí"
      texto={`Transferí ${pesos(pedido.total)} a esta cuenta lo antes posible (las prendas se confirman cuando recibimos el pago) y mandanos el comprobante. Cuando lo confirmemos te escribimos por WhatsApp.`}
      tono="espera"
    >
      <div className="w-full max-w-md bg-paper p-5">
        <div className="mb-1 flex items-baseline justify-between">
          <span className="text-sm opacity-65">Monto a transferir</span>
          <b className="font-mono text-2xl tabular-nums">{pesos(pedido.total)}</b>
        </div>
        {pedido.descuento > 0 && <div className="mb-3 text-right text-xs text-[#18502C]">Ya tiene aplicado el {t.descuento}% OFF (− {pesos(pedido.descuento)})</div>}
        <Copiable etiqueta="Alias" valor={t.alias} />
        {t.cvu && <Copiable etiqueta="CVU / CBU" valor={t.cvu} />}
        <div className="py-3">
          <div className="text-xs opacity-60">Titular</div>
          <div className="font-medium">{t.titular}</div>
        </div>
        <div className="flex justify-between gap-3 border-t border-chalk2 pt-3 text-sm"><span className="opacity-65">Pedido</span><b className="text-right">{resumenPrendas(pedido)}</b></div>
      </div>
      <a href={comprobante} target="_blank" rel="noopener noreferrer" className="btn-solid">
        {WHATSAPP ? 'Enviar comprobante por WhatsApp ↗' : 'Enviar comprobante por Instagram ↗'}
      </a>
      <Link href="/" className="btn-ghost">Seguir mirando</Link>
    </Marco>
  );
}

function Marco({ titulo, texto, tono, cargando, children }: { titulo: string; texto: string; tono?: 'ok' | 'error' | 'espera'; cargando?: boolean; children?: React.ReactNode }) {
  return (
    <section className="wrap flex min-h-[64vh] flex-col items-start justify-center gap-5 py-16">
      {tono && (
        <span className={`grid h-14 w-14 place-items-center rounded-full text-2xl text-paper ${tono === 'ok' ? 'bg-ink' : tono === 'error' ? 'bg-sale' : 'bg-camel'}`} aria-hidden="true">
          {tono === 'ok' ? '✓' : tono === 'error' ? '!' : '…'}
        </span>
      )}
      {cargando && <span className="h-10 w-10 animate-spin rounded-full border-[3px] border-ink/15 border-t-ink" aria-hidden="true" />}
      <h1 className="titulo m-0 text-[clamp(44px,6.5vw,92px)]">{titulo}</h1>
      <p className="m-0 max-w-[52ch] text-lg opacity-80">{texto}</p>
      {children}
    </section>
  );
}
