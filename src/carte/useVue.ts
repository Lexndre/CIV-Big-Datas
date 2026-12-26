import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import type { Cadre } from './projection';

/** Centre de la vue en unités de carte, et nombre de pixels par unité. */
export interface Vue {
  x: number;
  y: number;
  k: number;
}

export interface Taille {
  l: number;
  h: number;
}

export const K_MAX = 60;
const DUREE = 450;

export const vueSur = (c: Cadre, { l, h }: Taille, marge = 0.9): Vue => ({
  x: c.x + c.l / 2,
  y: c.y + c.h / 2,
  k: Math.min(K_MAX, Math.min((l * marge) / Math.max(c.l, 0.01), (h * marge) / Math.max(c.h, 0.01))),
});

export function useTaille(ref: RefObject<Element | null>): Taille {
  const [taille, setTaille] = useState<Taille>({ l: 760, h: 620 });
  // Avant l'affichage : un voyage demandé dès l'ouverture doit connaître la vraie taille.
  useLayoutEffect(() => {
    if (!ref.current) return;
    // Une page masquée un instant mesure 0 : on garde alors la dernière vraie taille.
    const noter = (l: number, h: number) => l > 0 && h > 0 && setTaille({ l, h });
    const r = ref.current.getBoundingClientRect();
    noter(r.width, r.height);
    const guet = new ResizeObserver(([e]) => e && noter(e.contentRect.width, e.contentRect.height));
    guet.observe(ref.current);
    return () => guet.disconnect();
  }, [ref]);
  return taille;
}

/** La vue de la carte : déplacement direct, ou voyage en douceur vers un endroit. */
export function useVue(depart: Cadre, tout: Cadre, taille: Taille) {
  const [vue, setVue] = useState<Vue | null>(null);
  const image = useRef(0);
  const actuelle = vue ?? vueSur(depart, taille);
  const derniere = useRef(actuelle);
  derniere.current = actuelle;
  const kMin = vueSur(tout, taille).k;

  const borner = useCallback(
    (v: Vue): Vue => ({
      x: Math.min(tout.x + tout.l, Math.max(tout.x, v.x)),
      y: Math.min(tout.y + tout.h, Math.max(tout.y, v.y)),
      k: Math.min(K_MAX, Math.max(kMin, v.k)),
    }),
    [tout, kMin],
  );

  const poser = useCallback(
    (v: Vue | ((v: Vue) => Vue)) => {
      cancelAnimationFrame(image.current);
      setVue((avant) => borner(typeof v === 'function' ? v(avant ?? derniere.current) : v));
    },
    [borner],
  );

  const aller = useCallback(
    (arrivee: Vue) => {
      const fin = borner(arrivee);
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return poser(fin);
      cancelAnimationFrame(image.current);
      const debut = derniere.current;
      const t0 = performance.now();
      const pas = (t: number) => {
        const p = Math.min(1, Math.max(0, (t - t0) / DUREE));
        const e = 1 - (1 - p) ** 3;
        const k = debut.k * (fin.k / debut.k) ** e;
        // Le point visé avance au rythme du zoom, sinon la carte part de travers.
        const f = Math.abs(fin.k - debut.k) < 1e-6 ? e : (1 / debut.k - 1 / k) / (1 / debut.k - 1 / fin.k);
        setVue({ x: debut.x + (fin.x - debut.x) * f, y: debut.y + (fin.y - debut.y) * f, k });
        if (p < 1) image.current = requestAnimationFrame(pas);
      };
      image.current = requestAnimationFrame(pas);
    },
    [borner, poser],
  );

  useEffect(() => () => cancelAnimationFrame(image.current), []);

  return { vue: actuelle, kMin, poser, aller };
}
