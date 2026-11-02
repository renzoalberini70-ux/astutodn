'use client';

import Link from 'next/link';
import { DEFENSA_CONSUMIDOR, HORARIOS, INSTAGRAM, LOCAL, LOCAL_MAPA, WHATSAPP } from '@/lib/formato';
import { Insignias } from '@/components/MediosPago';
import { LogosEnvio } from '@/components/Envios';
import CreditoSoftech from '@/components/CreditoSoftech';
import { useAjustes, visible } from '@/components/useAjustes';

export default function Footer() {
  const ajustes = useAjustes();
  return (
    <footer className="bg-ink pb-28 pt-16 sm:pb-32 text-[#ECE8E1]">
      <div className="wrap">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
          <div>
            <h4 className="etiqueta mb-3.5 opacity-60">Tienda</h4>
            <ul className="flex flex-col gap-2">
              {['remeras', 'chombas', 'camisas', 'buzos', 'camperas', 'pantalones', 'bermudas', 'accesorios'].filter((c) => visible(ajustes, c)).map((c) => (
                <li key={c}><Link href={`/?categoria=${c}#catalogo`} className="capitalize underline decoration-[#ECE8E1]/40 decoration-1 underline-offset-[5px] transition-colors hover:decoration-[#ECE8E1]">{c}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="etiqueta mb-3.5 opacity-60">Navegación</h4>
            <ul className="flex flex-col gap-2">
              <li><Link href="/#catalogo" className="underline decoration-[#ECE8E1]/40 decoration-1 underline-offset-[5px] transition-colors hover:decoration-[#ECE8E1]">Ver todo</Link></li>
                            <li><Link href="/?oferta=1#catalogo" className="underline decoration-[#ECE8E1]/40 decoration-1 underline-offset-[5px] transition-colors hover:decoration-[#ECE8E1]">Ofertas</Link></li>
              <li><a href="https://www.instagram.com/astutodn/" target="_blank" rel="noopener noreferrer" className="underline decoration-[#ECE8E1]/40 decoration-1 underline-offset-[5px] transition-colors hover:decoration-[#ECE8E1]">Instagram</a></li>
            </ul>
          </div>
          <div>
            <h4 className="etiqueta mb-3.5 opacity-60">Horarios</h4>
            <ul className="flex flex-col gap-2">{HORARIOS.map((h) => <li key={h.dia}>{h.dia} · {h.hora}</li>)}</ul>
          </div>
          <div>
            <h4 className="etiqueta mb-3.5 opacity-60">Contacto</h4>
            <ul className="flex flex-col gap-2">
              {WHATSAPP && (
                <li>
                  <a href={`https://wa.me/${WHATSAPP}?text=${encodeURIComponent('Hola ASTUTODN! Quería hacerles una consulta.')}`} target="_blank" rel="noopener noreferrer" className="underline decoration-[#ECE8E1]/40 decoration-1 underline-offset-[5px] transition-colors hover:decoration-[#ECE8E1]">
                    WhatsApp {WHATSAPP.replace(/^549(\d{4})(\d{2})(\d{4})$/, '$1 $2-$3')} ↗︎
                  </a>
                </li>
              )}
              <li><a href={`https://www.instagram.com/${INSTAGRAM}/`} target="_blank" rel="noopener noreferrer" className="underline decoration-[#ECE8E1]/40 decoration-1 underline-offset-[5px] transition-colors hover:decoration-[#ECE8E1]">Instagram @{INSTAGRAM} ↗︎</a></li>
              <li><a href={LOCAL_MAPA} target="_blank" rel="noopener noreferrer" className="underline decoration-[#ECE8E1]/40 decoration-1 underline-offset-[5px] transition-colors hover:decoration-[#ECE8E1]">Local: {LOCAL} ↗︎</a></li>
            </ul>
          </div>
        </div>
        <div className="mt-12 grid gap-8 border-t border-white/15 pt-8 md:grid-cols-2">
          <div>
            <h4 className="etiqueta mb-3.5 opacity-60">Medios de pago</h4>
            <Insignias claro />
          </div>
          <div>
            <h4 className="etiqueta mb-3.5 opacity-60">Formas de entrega</h4>
            <LogosEnvio claro />
          </div>
        </div>
        {/* Marca: tipografía en sus proporciones reales (sin estirar), ocupando el ancho */}
        <div className="mt-14 select-none" aria-hidden="true">
          <div className="flex items-center gap-4 text-[10px] uppercase tracking-[.4em] text-[#ECE8E1]/55 sm:text-[11px]">
            <span>Astuto Urbano</span><span className="h-px flex-1 bg-white/15" /><span>Moda urbana</span>
          </div>
          <div className="mt-3 whitespace-nowrap text-center font-display font-black uppercase leading-[.78] tracking-[.02em] text-[#ECE8E1]" style={{ fontSize: 'min(calc((100vw - 64px) / 4), 352px)' }}>
            Astutodn
          </div>
        </div>
        <div className="mt-8 flex flex-col gap-4 border-t border-white/15 pt-6 md:flex-row md:items-center md:justify-between">
          <Link href="/arrepentimiento" className="inline-flex items-center justify-center gap-2 self-start border-[1.5px] border-[#ECE8E1] px-5 py-3 text-sm font-bold uppercase tracking-[.12em] no-underline transition-colors hover:bg-[#ECE8E1] hover:text-ink">
            Botón de arrepentimiento
          </Link>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm opacity-80">
            <li><Link href="/terminos" className="underline decoration-[#ECE8E1]/40 decoration-1 underline-offset-[5px] transition-colors hover:decoration-[#ECE8E1]">Términos y condiciones</Link></li>
            <li><Link href="/cambios-y-devoluciones" className="underline decoration-[#ECE8E1]/40 decoration-1 underline-offset-[5px] transition-colors hover:decoration-[#ECE8E1]">Cambios y devoluciones</Link></li>
            <li><Link href="/privacidad" className="underline decoration-[#ECE8E1]/40 decoration-1 underline-offset-[5px] transition-colors hover:decoration-[#ECE8E1]">Privacidad</Link></li>
            <li><a href={DEFENSA_CONSUMIDOR} target="_blank" rel="noopener noreferrer" className="underline decoration-[#ECE8E1]/40 decoration-1 underline-offset-[5px] transition-colors hover:decoration-[#ECE8E1]">Defensa de las y los consumidores. Para reclamos ingresá acá ↗︎</a></li>
          </ul>
        </div>
        <div className="mt-8 flex flex-col items-center gap-4 border-t border-white/15 pt-5 sm:flex-row sm:justify-between">
          <span className="etiqueta opacity-70">© {new Date().getFullYear()} ASTUTODN · Astuto Urbano</span>
          <CreditoSoftech />
        </div>
      </div>
    </footer>
  );
}
