import { memo } from 'react';
import type { ServiceCarte } from '../data/types';
import type { Service } from './abidjan';
import { Dessin } from './Dessins';

export const COULEURS_POINTS: Partial<Record<ServiceCarte['type'], string>> = {
  pharmacie: '#0f7a4c',
  banque: '#8a5a00',
  magasin: '#c43f18',
  clinique: '#1f57a4',
  ecole: '#5b3f94',
  marche: '#b4450f',
  arret: '#0f6a47',
};

/** Vus de loin : un seul tracé pour des centaines de points, donc la carte reste fluide. */
export const PointsDeLoin = memo(function PointsDeLoin({ points, k }: { points: readonly Service[]; k: number }) {
  if (!points.length) return null;
  const d = points.map(({ p }) => `M${(p[0] * k).toFixed(1)} ${(p[1] * k).toFixed(1)}h0`).join('');
  const taille = k < 3 ? 5 : 7;
  return (
    <g fill="none" strokeLinecap="round" data-points={points[0]!.type}>
      <path d={d} stroke="#ffffff" strokeWidth={taille + 3} />
      <path d={d} stroke={COULEURS_POINTS[points[0]!.type]} strokeWidth={taille} />
    </g>
  );
});

/** Vus de près : un rond avec son signe. */
export const PointDePres = memo(function PointDePres({ s, x, y, echelle }: { s: Service; x: number; y: number; echelle: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${echelle})`} data-service={s.type}>
      <Dessin nom={s.type} />
    </g>
  );
});
