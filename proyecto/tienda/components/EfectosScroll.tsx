'use client';

import { useEffect } from 'react';

/**
 * Efectos de la demo: el fondo cambia de color según la sección visible ([data-tono]),
 * los elementos .rv aparecen al scrollear y las fotos [data-speed] tienen parallax suave.
 */
export default function EfectosScroll() {
  useEffect(() => {
    const reducir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.body.dataset.tono = 'chalk';

    const tonos = new IntersectionObserver(
      (es) => es.forEach((e) => { if (e.isIntersecting) document.body.dataset.tono = (e.target as HTMLElement).dataset.tono || 'chalk'; }),
      { rootMargin: '-45% 0px -55% 0px' },
    );
    document.querySelectorAll<HTMLElement>('[data-tono]').forEach((s) => tonos.observe(s));

    let revelar: IntersectionObserver | null = null;
    if (!reducir) {
      revelar = new IntersectionObserver(
        (es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.remove('pre'); revelar?.unobserve(e.target); } }),
        { rootMargin: '0px 0px -10% 0px' },
      );
      document.querySelectorAll<HTMLElement>('.rv').forEach((el) => {
        if (el.getBoundingClientRect().top > window.innerHeight * 0.95) { el.classList.add('pre'); revelar!.observe(el); }
      });
    }

    let pendiente = false;
    const parallax = () => {
      pendiente = false;
      if (reducir || window.innerWidth <= 900) return;
      document.querySelectorAll<HTMLElement>('[data-speed]').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) return;
        const d = (r.top + r.height / 2 - window.innerHeight / 2) * Number(el.dataset.speed);
        const img = el.querySelector('img');
        if (img) img.style.transform = `translateY(${d.toFixed(1)}px) scale(${el.dataset.scale || 1.08})`;
      });
    };
    const onScroll = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(parallax); } };
    window.addEventListener('scroll', onScroll, { passive: true });
    parallax();

    return () => {
      tonos.disconnect();
      revelar?.disconnect();
      window.removeEventListener('scroll', onScroll);
      document.body.dataset.tono = 'chalk';
    };
  }, []);

  return null;
}
