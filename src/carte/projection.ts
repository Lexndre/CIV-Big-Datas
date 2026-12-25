import type { Point, Rue } from '../data/types';

/** Coin nord-ouest de la carte, et échelle : un degré de latitude vaut 1 000 unités. */
const OUEST = -4.42;
const NORD = 5.72;
const PAR_DEGRE = 1000;
const RESSERRE = Math.cos((5.36 * Math.PI) / 180);

/** Une si petite zone se projette à plat sans erreur visible. */
export const projeter = (lon: number, lat: number): Point => [(lon - OUEST) * RESSERRE * PAR_DEGRE, (NORD - lat) * PAR_DEGRE];

const lettre = (i: number) => (i ? 'L' : 'M');

export const chemin = (traces: readonly (readonly Point[])[], ferme = true): string =>
  traces
    .map((t) => t.map(([lon, lat], i) => lettre(i) + projeter(lon, lat).map((v) => v.toFixed(2)).join(' ')).join('') + (ferme ? 'z' : ''))
    .join('');

export interface Cadre {
  x: number;
  y: number;
  l: number;
  h: number;
}

export function cadre(trace: readonly Point[]): Cadre {
  const points = trace.map(([lon, lat]) => projeter(lon, lat));
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, l: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

/** Les rues restent en entiers dans le tracé ; ECHELLE_RUES les ramène à la carte. */
export const ECHELLE_RUES = `translate(${-OUEST * RESSERRE * PAR_DEGRE} ${NORD * PAR_DEGRE}) scale(${(RESSERRE * PAR_DEGRE) / 1e5} ${-PAR_DEGRE / 1e5})`;
export const cheminRues = (rues: readonly Rue[]): string => rues.map(([x, y, ...suite]) => `M${x} ${y}l${suite.join(' ')}`).join('');

/** Dans la surface dessinée par plusieurs contours, trous compris ? */
export const dedansTout = (p: Point, contours: readonly (readonly Point[])[]): boolean => contours.filter((c) => dedans(p, c)).length % 2 === 1;

/** Le point (déjà projeté) est-il dans le contour ? */
export function dedans([x, y]: Point, contour: readonly Point[]): boolean {
  let r = false;
  for (let i = 0, j = contour.length - 1; i < contour.length; j = i++) {
    const [x1, y1] = contour[i]!;
    const [x2, y2] = contour[j]!;
    if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) r = !r;
  }
  return r;
}
