'use client';

import { useEffect, useRef } from 'react';

/** Nombre de la marca de borde a borde, con entrada letra por letra (igual que la demo). */
export default function Masthead({ texto = 'ASTUTODN', className = '' }: { texto?: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ajustar = () => {
      el.style.fontSize = '';
      const actual = parseFloat(getComputedStyle(el).fontSize);
      const ancho = Array.from(el.children as HTMLCollectionOf<HTMLElement>).reduce<number>((a, c) => a + c.getBoundingClientRect().width, 0);
      if (ancho > 0) el.style.fontSize = Math.floor((actual * el.clientWidth * 0.985) / ancho) + 'px';
    };
    ajustar();
    document.fonts?.ready.then(ajustar);
    window.addEventListener('resize', ajustar);
    return () => window.removeEventListener('resize', ajustar);
  }, []);

  return (
    <p ref={ref} className={`masthead ${className}`} aria-label={texto}>
      {texto.split('').map((l, i) => (
        <span key={i} aria-hidden="true" style={{ animationDelay: `${0.05 + i * 0.05}s` }}>{l}</span>
      ))}
    </p>
  );
}
