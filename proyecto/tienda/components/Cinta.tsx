// Cinta de marca: categorías en tipografía display + datos del local en mono.
// Dos grupos idénticos que se desplazan -50% → loop perfecto, sin saltos.
type Item = { texto: string; tipo: 'cat' | 'info' };

const ITEMS: Item[] = [
  { texto: 'Oversize', tipo: 'cat' },
  { texto: 'Denim mom', tipo: 'cat' },
  { texto: 'Buzos frizados', tipo: 'cat' },
  { texto: 'Camperas', tipo: 'cat' },
  { texto: 'Chombas', tipo: 'cat' },
  { texto: 'Remeras', tipo: 'cat' },
  { texto: 'Pantalones', tipo: 'cat' },
];

function Grupo({ oculto = false }: { oculto?: boolean }) {
  return (
    <ul className="flex shrink-0 items-center" aria-hidden={oculto || undefined}>
      {ITEMS.map((it, i) => (
        <li key={i} className="flex items-center">
          {it.tipo === 'cat' ? (
            <span className="font-display text-[clamp(17px,1.9vw,24px)] font-bold uppercase leading-none tracking-[.04em]">
              {it.texto}
            </span>
          ) : (
            <span className="flex items-center gap-2.5 font-mono text-[10.5px] uppercase leading-none tracking-[.22em] opacity-60 sm:text-[11px]">
              <span className="h-[5px] w-[5px] rounded-full bg-camel" />
              {it.texto}
            </span>
          )}
          <span className="mx-[clamp(22px,3.2vw,44px)] h-3.5 w-px rotate-[20deg] bg-current opacity-25" />
        </li>
      ))}
    </ul>
  );
}

export default function Cinta() {
  return (
    <div
      className="cinta group relative overflow-hidden border-y py-[clamp(14px,1.6vw,20px)]"
      style={{ borderColor: 'color-mix(in srgb, currentColor 14%, transparent)' }}
    >
      <p className="sr-only">Oversize, denim mom, buzos frizados, camperas, chombas, remeras y pantalones.</p>
      <div className="flex w-max animate-cinta group-hover:[animation-play-state:paused]" aria-hidden="true">
        <Grupo />
        <Grupo oculto />
      </div>
    </div>
  );
}
