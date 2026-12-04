import { useEffect } from 'react';

const DESKTOP = '(min-width: 900px) and (min-height: 560px)';

/**
 * Inicio en PC: las secciones `.home-screen` ocupan la ventana y la rueda del mouse salta de una a otra
 * (desde una de ellas a lo que sigue, o hasta una de ellas cuando asoma). En el resto, el desplazamiento es normal.
 */
export function useScreenJump() {
  useEffect(() => {
    const desktop = window.matchMedia(DESKTOP);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let busyUntil = 0;

    const onWheel = (e) => {
      if (!desktop.matches || e.ctrlKey || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
      if (Date.now() < busyUntil) return e.preventDefault();
      const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--navbar-h')) || 0;
      const y = window.scrollY;
      const vh = window.innerHeight - nav;
      const screens = [...document.querySelectorAll('.home-screen')].map((el) => {
        const r = el.getBoundingClientRect();
        return { top: r.top + y - nav, bottom: r.bottom + y - nav };
      });
      let target = null;
      if (e.deltaY > 0) {
        const inside = screens.find((s) => y >= s.top - 2 && y < s.bottom - 2);
        const coming = screens.find((s) => s.top - y > 2 && s.top - y < vh * 0.6);
        if (inside) target = inside.bottom;
        else if (coming) target = coming.top;
      } else if (e.deltaY < 0) {
        const inside = screens.find((s) => y > s.top + 2 && y <= s.bottom + 2);
        if (inside) target = inside.top;
      }
      if (target === null) return;
      e.preventDefault();
      busyUntil = Date.now() + 750;
      // Se lanza fuera del evento de la rueda: dentro de él, el navegador cancela el desplazamiento suave.
      const top = Math.max(0, Math.round(target));
      setTimeout(() => window.scrollTo({ top, behavior: reduced.matches ? 'auto' : 'smooth' }), 0);
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    return () => window.removeEventListener('wheel', onWheel);
  }, []);
}
