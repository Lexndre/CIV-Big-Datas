import { useEffect, useRef, useState, type PointerEvent, type RefObject } from 'react';
import { K_MAX, type Taille, type Vue } from './useVue';

interface Doigt {
  x: number;
  y: number;
}

/** Glisser, pincer, et Ctrl + molette. La molette seule fait défiler la page, comme d'habitude. */
export function useGestes(
  zone: RefObject<HTMLDivElement | null>,
  taille: Taille,
  poser: (f: (v: Vue) => Vue) => void,
  toucher: (x: number, y: number) => void,
) {
  const doigts = useRef(new Map<number, Doigt>());
  const parcours = useRef(0);
  const [attrape, setAttrape] = useState(false);

  const autour = (px: number, py: number, facteur: number) =>
    poser((v) => {
      const k = Math.max(0.5, Math.min(K_MAX, v.k * facteur));
      const [dx, dy] = [px - taille.l / 2, py - taille.h / 2];
      return { x: v.x + dx / v.k - dx / k, y: v.y + dy / v.k - dy / k, k };
    });
  const molette = useRef(autour);
  molette.current = autour;

  useEffect(() => {
    const e = zone.current;
    if (!e) return;
    const rouler = (ev: WheelEvent) => {
      if (!ev.ctrlKey && !ev.metaKey) return;
      ev.preventDefault();
      const r = e.getBoundingClientRect();
      molette.current(ev.clientX - r.left, ev.clientY - r.top, Math.exp(-ev.deltaY * 0.01));
    };
    e.addEventListener('wheel', rouler, { passive: false });
    return () => e.removeEventListener('wheel', rouler);
  }, [zone]);

  const lacher = (e: PointerEvent<HTMLDivElement>) => {
    doigts.current.delete(e.pointerId);
    if (!doigts.current.size) setAttrape(false);
  };

  return {
    attrape,
    gestes: {
      onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
        if (e.button) return;
        if (!doigts.current.size) parcours.current = 0;
        doigts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      },
      onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
        const avant = doigts.current.get(e.pointerId);
        if (!avant) return;
        const ici = { x: e.clientX, y: e.clientY };
        const [dx, dy] = [ici.x - avant.x, ici.y - avant.y];
        parcours.current += Math.hypot(dx, dy);
        // Un clic qui tremble reste un clic.
        if (parcours.current < 5) return;
        if (!attrape) {
          e.currentTarget.setPointerCapture(e.pointerId);
          setAttrape(true);
        }
        const autre = [...doigts.current].find(([id]) => id !== e.pointerId)?.[1];
        doigts.current.set(e.pointerId, ici);
        if (autre) {
          const r = e.currentTarget.getBoundingClientRect();
          const facteur = Math.hypot(ici.x - autre.x, ici.y - autre.y) / Math.max(1, Math.hypot(avant.x - autre.x, avant.y - autre.y));
          autour((ici.x + autre.x) / 2 - r.left, (ici.y + autre.y) / 2 - r.top, facteur);
        } else poser((v) => ({ ...v, x: v.x - dx / v.k, y: v.y - dy / v.k }));
      },
      onPointerUp: (e: PointerEvent<HTMLDivElement>) => {
        if (doigts.current.size === 1 && doigts.current.has(e.pointerId) && parcours.current < 5) {
          const r = e.currentTarget.getBoundingClientRect();
          toucher(e.clientX - r.left, e.clientY - r.top);
        }
        lacher(e);
      },
      onPointerCancel: lacher,
    },
  };
}
