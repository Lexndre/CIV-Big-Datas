import { useEffect, useState, type RefObject } from 'react';

const SEUIL = 0.15;

/** Vrai dès que 15 % de l'élément est visible, une fois pour toutes. */
export function useDejaVu(ref: RefObject<Element | null>): boolean {
  const [vu, setVu] = useState(() => typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    if (vu || !ref.current) return;
    const guet = new IntersectionObserver(
      (entrees) => {
        // Sur un écran très bas, 15 % de la section peut dépasser la hauteur de l'écran :
        // on accepte aussi une section qui en remplit plus de la moitié.
        const visible = entrees.some(
          (e) => e.intersectionRatio >= SEUIL || (e.rootBounds !== null && e.intersectionRect.height >= e.rootBounds.height * 0.6),
        );
        if (visible) setVu(true);
      },
      { threshold: Array.from({ length: 16 }, (_, i) => i / 100) },
    );
    guet.observe(ref.current);
    return () => guet.disconnect();
  }, [ref, vu]);
  return vu;
}

/** Vrai quand l'élément est hors de l'écran ou que l'onglet est caché. */
export function useEnVeille(ref: RefObject<Element | null>): boolean {
  const [horsEcran, setHorsEcran] = useState(false);
  const [cache, setCache] = useState(false);
  useEffect(() => {
    const suivre = () => setCache(document.hidden);
    suivre();
    document.addEventListener('visibilitychange', suivre);
    return () => document.removeEventListener('visibilitychange', suivre);
  }, []);
  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === 'undefined') return;
    const guet = new IntersectionObserver((entrees) => setHorsEcran(!entrees.at(-1)?.isIntersecting));
    guet.observe(ref.current);
    return () => guet.disconnect();
  }, [ref]);
  return horsEcran || cache;
}
