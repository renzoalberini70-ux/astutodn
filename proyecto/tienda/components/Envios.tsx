'use client';

import { useEffect, useState } from 'react';
import { LOCAL, pesos } from '@/lib/formato';
import { tiendaApi, mensajeError } from '@/lib/api';
import { CP_AYUDA, TRANSPORTES } from '@/lib/envios';
import type { ConfigEnvio, CotizacionEnvio } from '@/lib/types';

/** Logo de transporte desde public/envios/ (svg o png); si no está, muestra el nombre. */
export function LogoEnvio({ archivo, nombre, claro = false }: { archivo: string; nombre: string; claro?: boolean }) {
  const [falla, setFalla] = useState(!archivo);
  if (falla) {
    return <span className={`inline-flex h-9 items-center border px-2.5 text-[11px] font-bold uppercase tracking-wide ${claro ? 'border-white/25 text-paper' : 'border-ink/15 bg-paper text-ink'}`}>{nombre}</span>;
  }
  return (
    <span className="inline-flex h-9 w-[92px] items-center justify-center border border-ink/10 bg-white px-1.5" title={nombre}>
      <img src={`/envios/${archivo}`} alt={nombre} className="max-h-6 max-w-full object-contain" onError={() => setFalla(true)} />
    </span>
  );
}

export function LogosEnvio({ claro = false }: { claro?: boolean }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {TRANSPORTES.map((t) => <LogoEnvio key={t.id} archivo={t.logo} nombre={t.nombre} claro={claro} />)}
    </div>
  );
}

function Icono({ d }: { d: string }) {
  return <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0 fill-none stroke-current stroke-[1.8]" aria-hidden="true"><path d={d} strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

/** Precios de envío y monto para envío gratis (se piden una sola vez). */
let configCache: Promise<ConfigEnvio | null> | null = null;
export function useConfigEnvio() {
  const [cfg, setCfg] = useState<ConfigEnvio | null>(null);
  useEffect(() => {
    configCache ??= tiendaApi.configEnvio().catch(() => { configCache = null; return null; });
    let vivo = true;
    configCache.then((c) => { if (vivo) setCfg(c); });
    return () => { vivo = false; };
  }, []);
  return cfg;
}

/** Etiquetas rojas para la portada: envío gratis desde $X + envíos a todo el país. */
export function EtiquetasEnvio({ className = '' }: { className?: string }) {
  const cfg = useConfigEnvio();
  const camion = <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-none stroke-current stroke-2" aria-hidden="true"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" strokeLinecap="round" strokeLinejoin="round" /></svg>;
  return (
    <div className={`flex animate-subir flex-wrap gap-2 ${className}`}>
      {cfg && cfg.gratisDesde > 0 && (
        <span className="inline-flex items-center gap-2 bg-[#E1251B] px-3 py-2 text-[12px] font-extrabold uppercase tracking-wide text-white shadow-[0_6px_18px_-6px_rgba(225,37,27,.7)] sm:text-[13px]">
          {camion}Envío gratis desde {pesos(cfg.gratisDesde)}
        </span>
      )}
      <span className="inline-flex items-center gap-2 border-2 border-[#E1251B] bg-white px-3 py-1.5 text-[12px] font-extrabold uppercase tracking-wide text-[#E1251B] sm:text-[13px]">
        Envíos a todo el país
      </span>
    </div>
  );
}

/** "Te faltan $X para el envío gratis" con barra de progreso. */
export function BarraEnvioGratis({ subtotal, className = '' }: { subtotal: number; className?: string }) {
  const cfg = useConfigEnvio();
  if (!cfg || cfg.gratisDesde <= 0) return null;
  const falta = Math.max(0, cfg.gratisDesde - subtotal);
  const pct = Math.min(100, Math.round((subtotal / cfg.gratisDesde) * 100));
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <p className="m-0 text-sm">
        {falta === 0
          ? <b className="text-[#18502C]">¡Tenés envío gratis!</b>
          : <>Te faltan <b>{pesos(falta)}</b> para el <b className="text-[#18502C]">envío gratis</b></>}
      </p>
      <span className="block h-1.5 w-full overflow-hidden bg-ink/10" aria-hidden="true">
        <span className="block h-full bg-[#18502C] transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </span>
    </div>
  );
}

/** Calculadora de envío por código postal + garantías. Va en la ficha de cada prenda. */
export default function EnvioYGarantias({ precio = 0 }: { precio?: number }) {
  const [cp, setCp] = useState('');
  const [cot, setCot] = useState<CotizacionEnvio | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const cfg = useConfigEnvio();

  const calcular = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cp.trim().length < 4) { setError('Revisá el código postal (ej: 3000 o S3000ABC).'); return; }
    setCargando(true); setError('');
    try { setCot(await tiendaApi.cotizarEnvio(cp.trim(), precio)); }
    catch (err) { setCot(null); setError(mensajeError(err)); }
    finally { setCargando(false); }
  };

  return (
    <div className="flex flex-col gap-5 border-t border-ink/10 pt-5">
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center gap-2.5 font-semibold">
          <Icono d="M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
          Medios de envío
        </div>
        <p className="m-0 flex flex-wrap items-center gap-2 text-sm"><b>Envíos a todo el país</b>{cfg && cfg.gratisDesde > 0 && <span className="bg-[#E1251B] px-2 py-1 text-[11px] font-extrabold uppercase tracking-wide text-white">Envío gratis desde {pesos(cfg.gratisDesde)}</span>}</p>
        <LogosEnvio />
        <form onSubmit={calcular} className="mt-1 flex gap-2">
          <input value={cp} onChange={(e) => setCp(e.target.value)} placeholder="Tu código postal" inputMode="text" autoComplete="postal-code"
            className="h-11 min-w-0 flex-1 border-[1.5px] border-ink/20 bg-paper px-3 text-[16px] outline-none focus:border-ink" aria-label="Código postal" />
          <button type="submit" disabled={cargando} className="h-11 border-[1.5px] border-ink px-4 font-mono text-xs uppercase tracking-[.14em] transition-colors hover:bg-ink hover:text-paper">{cargando ? '…' : 'Calcular'}</button>
        </form>
        <a href={CP_AYUDA} target="_blank" rel="noopener noreferrer" className="self-start text-xs underline underline-offset-4 opacity-70 hover:opacity-100">No sé mi código postal</a>
        {error && <p className="m-0 text-sm text-sale">{error}</p>}
        {cot && (
          <ul className="m-0 flex animate-subir list-none flex-col divide-y divide-ink/10 border border-ink/10 bg-paper p-0 text-sm">
            {cot.opciones.map((o) => (
              <li key={o.modalidad} className="flex items-center justify-between gap-3 px-3.5 py-3">
                <span>
                  <b>{o.modalidad === 'SUCURSAL' ? 'Envío a sucursal' : 'Envío a domicilio'}</b>{cot.config.tramos.length > 1 && <span className="text-xs opacity-65"> · 1 prenda</span>}
                  <span className="block text-xs opacity-65">{o.modalidad === 'SUCURSAL' ? 'Lo retirás en la sucursal más cercana' : 'Te lo llevamos a tu casa'} · 3 a 7 días hábiles</span>
                </span>
                {o.precio === 0
                  ? <span className="text-right"><s className="block font-mono text-xs opacity-50">{pesos(o.precioNormal)}</s><b className="text-[#18502C]">Gratis</b></span>
                  : <b className="font-mono">{pesos(o.precio)}</b>}
              </li>
            ))}
            <li className="flex items-center justify-between gap-3 px-3.5 py-3">
              <span><b>Retiro en el local</b><span className="block text-xs opacity-65">{LOCAL}</span></span>
              <b className="text-[#18502C]">Gratis</b>
            </li>
            {cot.config.tramos.length > 1 && (
              <li className="px-3.5 py-3">
                <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide opacity-70">Según cuántas prendas compres</span>
                <table className="w-full text-xs">
                  <thead><tr className="text-left opacity-60"><th className="py-1 font-normal">Prendas</th><th className="py-1 text-right font-normal">Sucursal</th><th className="py-1 text-right font-normal">Domicilio</th></tr></thead>
                  <tbody>
                    {cot.config.tramos.map((t, i) => (
                      <tr key={t.desde} className="border-t border-ink/10">
                        <td className="py-1.5">{i === cot.config.tramos.length - 1 ? `${t.desde} o más` : t.desde === t.hasta ? t.desde : `${t.desde} a ${t.hasta}`}</td>
                        <td className="py-1.5 text-right font-mono">{pesos(t.sucursal)}</td>
                        <td className="py-1.5 text-right font-mono">{pesos(t.domicilio)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </li>
            )}
            {!cot.gratis && cot.config.gratisDesde > 0 && (
              <li className="px-3.5 py-2.5 text-xs">Sumando <b>{pesos(cot.faltaParaGratis)}</b> más, el envío es <b className="text-[#18502C]">gratis</b>.</li>
            )}
          </ul>
        )}
      </div>

      <div className="flex flex-col gap-3.5">
        <div className="flex gap-3">
          <Icono d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z" />
          <div><b className="block text-sm">Compra protegida</b><span className="text-sm opacity-75">Tus datos cuidados durante toda la compra.</span></div>
        </div>
        <div className="flex gap-3">
          <Icono d="M20 12a8 8 0 0 1-14.3 4.9M4 12A8 8 0 0 1 18.3 7.1M18 3v4.5h-4.5M6 21v-4.5h4.5" />
          <div><b className="block text-sm">Cambios y devoluciones</b><span className="text-sm opacity-75">Si no te gusta, podés cambiarlo por otro o devolverlo.</span></div>
        </div>
      </div>
    </div>
  );
}
