import Link from 'next/link';

/** Plantilla de las páginas legales: título, fecha y texto legible. */
export default function Legal({ titulo, actualizado, children }: { titulo: string; actualizado: string; children: React.ReactNode }) {
  return (
    <section className="wrap py-[clamp(40px,6vw,88px)]">
      <div className="mx-auto max-w-[760px]">
        <span className="etiqueta opacity-60">Información legal</span>
        <h1 className="titulo mt-3 text-[clamp(44px,6vw,84px)]">{titulo}</h1>
        <p className="mt-3 text-sm opacity-60">Última actualización: {actualizado}</p>
        <div className="legal mt-8 flex flex-col gap-4 text-[16px] leading-relaxed [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-6 [&_h2]:text-xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-1.5">
          {children}
        </div>
        <div className="mt-12 flex flex-wrap gap-x-5 gap-y-2 border-t border-chalk2 pt-6 text-sm">
          <Link href="/terminos">Términos y condiciones</Link>
          <Link href="/cambios-y-devoluciones">Cambios y devoluciones</Link>
          <Link href="/privacidad">Privacidad</Link>
          <Link href="/arrepentimiento" className="font-semibold">Botón de arrepentimiento</Link>
        </div>
      </div>
    </section>
  );
}
