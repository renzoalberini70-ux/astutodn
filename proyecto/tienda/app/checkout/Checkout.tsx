'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAppSelector } from '@/store/hooks';
import { selectSubtotal } from '@/store';
import { tiendaApi, mensajeError } from '@/lib/api';
import { pesos, LOCAL } from '@/lib/formato';
import { CP_AYUDA, PROVINCIAS, TRANSPORTES } from '@/lib/envios';
import { BarraEnvioGratis, LogoEnvio } from '@/components/Envios';
import type { CotizacionEnvio, DatosTransferencia, Entrega, MetodoPago, Modalidad, TransporteId } from '@/lib/types';

const CLAVE_DATOS = 'astutodn-datos-comprador';
const input = 'h-12 w-full border-[1.5px] border-ink/20 bg-paper px-3.5 text-[16px] outline-none transition-colors placeholder:text-ink/40 focus:border-ink';

const vacio = { nombre: '', telefono: '', email: '', entrega: 'RETIRO' as Entrega, direccion: '', nota: '', dni: '', provincia: '', ciudad: '', codigoPostal: '' };

export default function Checkout() {
  const items = useAppSelector((s) => s.carrito.items);
  const subtotal = useAppSelector(selectSubtotal);
  const unidades = items.reduce((a, i) => a + i.cantidad, 0);
  const [listo, setListo] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [datos, setDatos] = useState(vacio);
  const [metodo, setMetodo] = useState<MetodoPago>('MERCADOPAGO');
  const [transf, setTransf] = useState<DatosTransferencia | null>(null);
  const [cotizacion, setCotizacion] = useState<CotizacionEnvio | null>(null);
  const [cotizando, setCotizando] = useState(false);
  const [errorCp, setErrorCp] = useState('');
  const [modalidad, setModalidad] = useState<Modalidad | null>(null);
  const [transporte, setTransporte] = useState<TransporteId | null>(null);

  // Si el local tiene alias configurado, se ofrece pagar por transferencia con descuento
  useEffect(() => {
    tiendaApi.transferencia().then(setTransf).catch(() => setTransf(null));
  }, []);

  // Recordamos los datos del comprador en este navegador para la próxima compra
  useEffect(() => {
    try {
      const g = JSON.parse(localStorage.getItem(CLAVE_DATOS) || 'null');
      if (g && typeof g === 'object') setDatos((d) => ({ ...d, ...g, nota: '' }));
    } catch { /* sin almacenamiento */ }
    const t = setTimeout(() => setListo(true), 60);
    return () => clearTimeout(t);
  }, []);

  const envio = datos.entrega === 'ENVIO';
  // Precio según cantidad de prendas, igual para todo el país; gratis desde cierto monto.
  // Lo calcula el backend (y lo vuelve a calcular al crear el pedido).
  const opcionDe = (m: Modalidad) => cotizacion?.opciones.find((o) => o.modalidad === m);
  const envioGratis = !!cotizacion?.gratis;
  const precioDe = (m: Modalidad) => opcionDe(m)?.precio ?? 0;
  const costoEnvio = envio && modalidad ? precioDe(modalidad) : 0;
  const descuento = metodo === 'TRANSFERENCIA' && transf ? Math.round((subtotal * transf.descuento) / 100) : 0;
  const total = subtotal - descuento + costoEnvio;

  const set = (k: keyof typeof datos) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setDatos((d) => ({ ...d, [k]: e.target.value }));

  const cotizar = async (cp = datos.codigoPostal) => {
    if (cp.trim().length < 4) return;
    setCotizando(true); setErrorCp('');
    try {
      setCotizacion(await tiendaApi.cotizarEnvio(cp.trim(), subtotal, unidades));
      setModalidad((m) => m ?? 'SUCURSAL');
    } catch (e) {
      setCotizacion(null); setModalidad(null); setErrorCp(mensajeError(e));
    } finally {
      setCotizando(false);
    }
  };

  // Las opciones de envío aparecen solas apenas el código postal es válido (sin botón "Calcular")
  useEffect(() => {
    if (!envio) return;
    const cp = datos.codigoPostal.trim().replace(/\s+/g, '');
    if (!/^[A-Za-z]?\d{4}([A-Za-z]{3})?$/.test(cp)) { setCotizacion(null); setErrorCp(''); return; }
    const t = setTimeout(() => cotizar(cp), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [envio, datos.codigoPostal]);

  const pagar = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!datos.nombre.trim()) return setError('Poné tu nombre');
    if (datos.telefono.replace(/\D/g, '').length < 6) return setError('Poné un WhatsApp o teléfono válido');
    if (envio) {
      if (datos.dni.replace(/\D/g, '').length < 7) return setError('Poné el DNI de quien recibe (lo pide el transporte)');
      if (!datos.provincia || !datos.ciudad.trim()) return setError('Completá provincia y ciudad');
      if (!cotizacion || !modalidad) return setError('Poné tu código postal y elegí cómo te llega');
      if (!transporte) return setError('Elegí con qué empresa querés que te lo enviemos');
      if (modalidad === 'DOMICILIO' && !datos.direccion.trim()) return setError('Poné la dirección de entrega');
    }
    setEnviando(true);
    try {
      const { nombre, telefono, email, entrega, direccion, dni, provincia, ciudad, codigoPostal } = datos;
      try { localStorage.setItem(CLAVE_DATOS, JSON.stringify({ nombre, telefono, email, entrega, direccion, dni, provincia, ciudad, codigoPostal })); } catch { /* ignorar */ }
      const r = await tiendaApi.crearPedido({
        ...datos,
        metodo,
        ...(envio && modalidad ? { modalidad, transporte: transporte ?? undefined } : { dni: '', provincia: '', ciudad: '', codigoPostal: '' }),
        items: items.map((i) => ({ productoId: i.productoId, colorId: i.colorId, talle: i.talle, cantidad: i.cantidad })),
      });
      try { localStorage.setItem('astutodn-ultimo-pedido', r.codigo); } catch { /* ignorar */ }
      window.location.href = r.urlPago ?? `/checkout/resultado?pedido=${encodeURIComponent(r.codigo)}`;
    } catch (err) {
      setError(mensajeError(err));
      setEnviando(false);
    }
  };

  if (!items.length) {
    return (
      <section className="wrap flex min-h-[50vh] flex-col items-start justify-center gap-4 py-16">
        {listo && (
          <>
            <b className="titulo text-[clamp(44px,6vw,80px)]">Tu carrito está vacío</b>
            <Link href="/#catalogo" className="btn-solid">Ver catálogo</Link>
          </>
        )}
      </section>
    );
  }

  return (
    <section className="wrap py-8 lg:py-14">
      <h1 className="titulo mb-8 text-[clamp(44px,6vw,88px)]">Finalizar compra</h1>
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        <form onSubmit={pagar} className="flex flex-col gap-6" noValidate>
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-3 text-lg font-semibold">Tus datos</legend>
            <input className={input} placeholder="Nombre y apellido" autoComplete="name" value={datos.nombre} onChange={set('nombre')} required />
            <input className={input} placeholder="WhatsApp (ej: 3456 123456)" type="tel" inputMode="tel" autoComplete="tel" value={datos.telefono} onChange={set('telefono')} required />
            <input className={input} placeholder="Email (opcional, para avisarte del envío)" type="email" autoComplete="email" value={datos.email} onChange={set('email')} />
          </fieldset>

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-3 text-lg font-semibold">¿Cómo lo recibís?</legend>
            {([
              ['RETIRO', 'Retiro en el local', `${LOCAL} · sin costo`],
              ['ENVIO', 'Envío a todo el país', 'A sucursal o a domicilio · precio fijo a todo el país'],
            ] as const).map(([valor, titulo, detalle]) => (
              <label key={valor} className={`flex cursor-pointer items-start gap-3 border-[1.5px] p-4 transition-colors ${datos.entrega === valor ? 'border-ink bg-paper' : 'border-ink/15 hover:border-ink/40'}`}>
                <input type="radio" name="entrega" value={valor} checked={datos.entrega === valor} onChange={() => setDatos((d) => ({ ...d, entrega: valor }))} className="mt-1 h-4 w-4 accent-ink" />
                <span><b className="block font-semibold">{titulo}</b><span className="text-sm opacity-70">{detalle}</span></span>
              </label>
            ))}

            {envio && (
              <div className="flex animate-subir flex-col gap-3 border-l-2 border-ink/15 pl-4">
                <input className={input} placeholder="DNI de quien recibe" inputMode="numeric" value={datos.dni} onChange={set('dni')} />
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <select className={input} value={datos.provincia} onChange={set('provincia')} aria-label="Provincia">
                    <option value="">Provincia</option>
                    {PROVINCIAS.map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                  <input className={input} placeholder="Ciudad / localidad" autoComplete="address-level2" value={datos.ciudad} onChange={set('ciudad')} />
                </div>
                <div className="relative">
                  <input className={input} placeholder="Código postal (ej: 3000)" autoComplete="postal-code" value={datos.codigoPostal} onChange={set('codigoPostal')} />
                  {cotizando && <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs opacity-60">Buscando envíos…</span>}
                </div>
                <a href={CP_AYUDA} target="_blank" rel="noopener noreferrer" className="-mt-1 self-start text-xs underline underline-offset-4 opacity-70">No sé mi código postal</a>
                {errorCp && <p className="m-0 text-sm text-sale">{errorCp}</p>}

                {cotizacion && (
                  <div className="flex animate-subir flex-col gap-2">
                    <span className="text-sm opacity-70">Envío para {unidades} {unidades === 1 ? 'prenda' : 'prendas'}:</span>
                    {([
                      ['SUCURSAL', 'Envío a sucursal', 'Lo retirás en la sucursal más cercana de la empresa que elijas'],
                      ['DOMICILIO', 'Envío a domicilio', 'Te lo llevamos a tu casa'],
                    ] as [Modalidad, string, string][]).map(([m, titulo, detalle]) => (
                      <label key={m} className={`flex cursor-pointer items-center gap-3 border-[1.5px] p-3.5 text-sm transition-colors ${modalidad === m ? 'border-ink bg-white' : 'border-ink/15 hover:border-ink/40'}`}>
                        <input type="radio" name="modalidad" checked={modalidad === m} onChange={() => setModalidad(m)} className="h-4 w-4 accent-ink" />
                        <span className="flex-1"><b className="block">{titulo}</b><span className="text-xs opacity-65">{detalle} · 3 a 7 días hábiles</span></span>
                        {envioGratis
                          ? <span className="text-right"><s className="block font-mono text-xs opacity-50">{pesos(opcionDe(m)?.precioNormal ?? 0)}</s><b className="text-[#18502C]">Gratis</b></span>
                          : <b className="font-mono">{pesos(precioDe(m))}</b>}
                      </label>
                    ))}
                    <span className="mt-2 text-sm font-semibold">¿Con qué empresa?</span>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {TRANSPORTES.map((t) => (
                        <label key={t.id} className={`flex cursor-pointer items-center gap-2.5 border-[1.5px] p-2.5 text-sm transition-colors ${transporte === t.id ? 'border-ink bg-white' : 'border-ink/15 hover:border-ink/40'}`}>
                          <input type="radio" name="transporte" checked={transporte === t.id} onChange={() => setTransporte(t.id)} className="h-4 w-4 shrink-0 accent-ink" />
                          <LogoEnvio archivo={t.logo} nombre={t.nombre} />
                          <span className="font-semibold sm:sr-only">{t.nombre}</span>
                        </label>
                      ))}
                    </div>
                    <span className="text-xs opacity-60">Mismo precio con cualquiera de las tres.</span>
                    <BarraEnvioGratis subtotal={subtotal} className="mt-1" />
                  </div>
                )}

                {cotizacion && modalidad && (
                  <input className={`${input} animate-subir`} autoComplete="street-address"
                    placeholder={modalidad === 'DOMICILIO' ? 'Dirección: calle, número, piso/depto' : 'Sucursal preferida (opcional, ej: terminal de ómnibus)'}
                    value={datos.direccion} onChange={set('direccion')} />
                )}
              </div>
            )}
            <textarea className={`${input} h-auto min-h-[84px] py-3`} placeholder="Nota para el local (opcional)" maxLength={500} value={datos.nota} onChange={set('nota')} />
          </fieldset>

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-3 text-lg font-semibold">¿Cómo pagás?</legend>
            {([
              ['MERCADOPAGO', 'Mercado Pago', 'Tarjeta de crédito o débito, o dinero en cuenta.', null],
              ...(transf ? [['TRANSFERENCIA', 'Transferencia bancaria', 'Desde cualquier banco o billetera (Cuenta DNI, MODO, Ualá…). Te mostramos el alias al confirmar.', `${transf.descuento}% OFF`]] : []),
            ] as [MetodoPago, string, string, string | null][]).map(([valor, titulo, detalle, etiqueta]) => (
              <label key={valor} className={`flex cursor-pointer items-start gap-3 border-[1.5px] p-4 transition-colors ${metodo === valor ? 'border-ink bg-paper' : 'border-ink/15 hover:border-ink/40'}`}>
                <input type="radio" name="metodo" value={valor} checked={metodo === valor} onChange={() => setMetodo(valor)} className="mt-1 h-4 w-4 accent-ink" />
                <span className="flex-1">
                  <b className="flex flex-wrap items-center gap-2 font-semibold">{titulo}{etiqueta && <span className="bg-ink px-1.5 py-0.5 font-mono text-[11px] font-normal text-paper">{etiqueta}</span>}</b>
                  <span className="text-sm opacity-70">{detalle}</span>
                </span>
              </label>
            ))}
          </fieldset>

          {error && <p className="m-0 bg-sale/10 px-4 py-3 text-sm text-sale" role="alert">{error}</p>}

          <button type="submit" disabled={enviando} className="btn-solid w-full disabled:cursor-wait disabled:opacity-70">
            {metodo === 'TRANSFERENCIA'
              ? (enviando ? 'Reservando tu pedido…' : `Confirmar pedido · ${pesos(total)}`)
              : (enviando ? 'Conectando con Mercado Pago…' : `Pagar ${pesos(total)} con Mercado Pago`)}
          </button>
          <p className="-mt-2 m-0 text-sm opacity-65">
            {metodo === 'TRANSFERENCIA'
              ? 'Te mostramos el alias para transferir. Mandás el comprobante por WhatsApp y, cuando lo confirmamos, tu compra queda lista.'
              : 'Vas a pagar en Mercado Pago con tarjeta, débito o dinero en cuenta. Después volvés acá.'}
          </p>
        </form>

        <aside className="h-fit bg-paper p-5 lg:sticky lg:top-24 lg:p-7">
          <b className="mb-4 block text-lg font-semibold">Tu pedido</b>
          <ul className="m-0 flex list-none flex-col gap-4 p-0">
            {items.map((i) => (
              <li key={i.clave} className="grid grid-cols-[64px_1fr_auto] items-center gap-3.5">
                {i.foto ? <img src={i.foto.startsWith('/api/fotos/') ? `${i.foto}?w=480` : i.foto} alt="" className="aspect-[3/4] w-16 object-cover" style={{ objectPosition: i.encuadre }} /> : <div className="aspect-[3/4] w-16 bg-chalk2" />}
                <div className="min-w-0">
                  <div className="truncate font-semibold">{i.nombre}</div>
                  <div className="text-sm opacity-65">{i.color} · Talle {i.talle} · ×{i.cantidad}</div>
                </div>
                <span className="font-mono text-sm tabular-nums">{pesos(i.precio * i.cantidad)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex flex-col gap-1.5 border-t-[1.5px] border-chalk2 pt-4 text-sm">
            <div className="flex justify-between"><span className="opacity-70">Subtotal</span><span className="font-mono tabular-nums">{pesos(subtotal)}</span></div>
            {descuento > 0 && (
              <div className="flex justify-between text-[#18502C]"><span>Descuento transferencia bancaria ({transf?.descuento}%)</span><span className="font-mono tabular-nums">− {pesos(descuento)}</span></div>
            )}
            <div className="flex justify-between">
              <span className="opacity-70">Envío{envio && modalidad ? (modalidad === 'SUCURSAL' ? ' a sucursal' : ' a domicilio') : ''}{envio && transporte ? ` · ${TRANSPORTES.find((t) => t.id === transporte)?.nombre}` : ''}</span>
              <span className={`font-mono tabular-nums ${envio && modalidad && costoEnvio === 0 ? 'text-[#18502C]' : ''}`}>{!envio ? 'Gratis (retiro)' : !modalidad || !cotizacion ? '—' : costoEnvio === 0 ? 'Gratis' : pesos(costoEnvio)}</span>
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between pt-1 font-semibold">
            <span>Total</span><span className="font-mono text-2xl tabular-nums">{pesos(total)}</span>
          </div>
        </aside>
      </div>
    </section>
  );
}
