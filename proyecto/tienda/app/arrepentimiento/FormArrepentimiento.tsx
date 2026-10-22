'use client';

import Link from 'next/link';
import { useState } from 'react';
import { tiendaApi, mensajeError } from '@/lib/api';
import { LOCAL, WHATSAPP } from '@/lib/formato';
import type { ArrepentimientoCreado } from '@/lib/types';

const input = 'h-12 w-full border-[1.5px] border-ink/20 bg-paper px-3.5 text-[16px] outline-none transition-colors placeholder:text-ink/40 focus:border-ink';
const vacio = { nombre: '', dni: '', telefono: '', email: '', pedido: '', motivo: '' };

/** Botón de arrepentimiento (Res. 424/2020): revocar la compra dentro de los 10 días, sin registrarse. */
export default function FormArrepentimiento() {
  const [d, setD] = useState(vacio);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [hecho, setHecho] = useState<ArrepentimientoCreado | null>(null);
  const set = (k: keyof typeof vacio) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setD((x) => ({ ...x, [k]: e.target.value }));

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!d.nombre.trim()) return setError('Poné tu nombre y apellido');
    if (d.dni.replace(/\D/g, '').length < 7) return setError('Revisá el DNI');
    if (d.telefono.replace(/\D/g, '').length < 6) return setError('Poné un teléfono o WhatsApp válido');
    setEnviando(true);
    try {
      setHecho(await tiendaApi.arrepentimiento(d));
    } catch (err) {
      setError(mensajeError(err));
    } finally {
      setEnviando(false);
    }
  };

  if (hecho) {
    const fecha = new Date(hecho.creadoEn).toLocaleString('es-AR', { dateStyle: 'long', timeStyle: 'short' });
    const wa = WHATSAPP && `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(`Hola ASTUTODN! Hice una solicitud de arrepentimiento. Código: ${hecho.codigo}${d.pedido ? ` · Pedido ${d.pedido.toUpperCase()}` : ''}.`)}`;
    return (
      <section className="wrap py-[clamp(40px,6vw,88px)]">
        <div className="mx-auto flex max-w-[640px] flex-col items-start gap-5">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-ink text-xl text-paper">✓</span>
          <h1 className="titulo text-[clamp(40px,5.5vw,72px)]">Recibimos tu solicitud</h1>
          <div className="w-full border-[1.5px] border-ink bg-paper p-5">
            <span className="etiqueta opacity-60">Código de identificación</span>
            <b className="mt-1 block font-mono text-3xl tracking-[.12em]">{hecho.codigo}</b>
            <span className="mt-2 block text-sm opacity-70">{fecha}</span>
          </div>
          <p className="m-0 opacity-85">Guardá este código: es el comprobante de que pediste revocar la compra. Te vamos a contactar al teléfono que dejaste para coordinar la devolución de la prenda y el reintegro del dinero. La devolución no tiene costo para vos.</p>
          {!hecho.pedidoEncontrado && d.pedido && <p className="m-0 bg-[#F6E2A8]/70 px-3 py-2 text-sm">No encontramos el número de pedido que pusiste, pero tu solicitud quedó registrada igual. Lo revisamos con vos.</p>}
          <div className="flex flex-wrap gap-2.5">
            {wa && <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-solid">Avisar por WhatsApp ↗</a>}
            <Link href="/" className="btn-ghost">Volver a la tienda</Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="wrap py-[clamp(40px,6vw,88px)]">
      <div className="mx-auto grid max-w-[1040px] gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
        <div>
          <span className="etiqueta opacity-60">Información legal</span>
          <h1 className="titulo mt-3 text-[clamp(44px,6vw,84px)]">Botón de arrepentimiento</h1>
          <div className="mt-6 flex flex-col gap-3 opacity-85">
            <p className="m-0">Si compraste en nuestra web, tenés <b>10 días corridos</b> para arrepentirte de la compra, contados desde que recibiste la prenda (o desde la compra, lo que ocurra último). No tenés que dar explicaciones.</p>
            <p className="m-0">Completá el formulario y al instante te damos un <b>código de identificación</b> de tu solicitud. La devolución no tiene costo para vos y te reintegramos el dinero por el mismo medio de pago. También podés acercar la prenda al local: {LOCAL}.</p>
            <p className="m-0 text-sm opacity-80">La prenda tiene que estar sin uso, con sus etiquetas. Ley 24.240 de Defensa del Consumidor (art. 34), Código Civil y Comercial (arts. 1110 a 1116) y Resolución 424/2020.</p>
            <p className="m-0 text-sm"><Link href="/cambios-y-devoluciones" className="underline underline-offset-4">Ver la política de cambios y devoluciones</Link></p>
          </div>
        </div>

        <form onSubmit={enviar} noValidate className="flex flex-col gap-3 border border-chalk2 bg-white/60 p-5 lg:p-7">
          <input className={input} placeholder="Nombre y apellido" autoComplete="name" value={d.nombre} onChange={set('nombre')} />
          <div className="grid gap-3 sm:grid-cols-2">
            <input className={input} placeholder="DNI" inputMode="numeric" value={d.dni} onChange={set('dni')} />
            <input className={input} placeholder="WhatsApp o teléfono" type="tel" inputMode="tel" autoComplete="tel" value={d.telefono} onChange={set('telefono')} />
          </div>
          <input className={input} placeholder="Email (opcional)" type="email" autoComplete="email" value={d.email} onChange={set('email')} />
          <input className={`${input} uppercase placeholder:normal-case`} placeholder="Número de pedido (si lo tenés)" value={d.pedido} onChange={set('pedido')} />
          <textarea className={`${input} h-auto min-h-[96px] py-3`} placeholder="Comentario (opcional)" maxLength={1000} value={d.motivo} onChange={set('motivo')} />
          {error && <p className="m-0 bg-sale/10 px-4 py-3 text-sm text-sale" role="alert">{error}</p>}
          <button type="submit" disabled={enviando} className="btn-solid w-full disabled:opacity-70">{enviando ? 'Enviando…' : 'Quiero arrepentirme de mi compra'}</button>
          <p className="m-0 text-xs opacity-60">No hace falta registrarte. Usamos estos datos solo para gestionar tu solicitud.</p>
        </form>
      </div>
    </section>
  );
}
