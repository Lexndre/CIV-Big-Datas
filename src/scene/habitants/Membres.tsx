import { Rect } from '../formes';
import { melanger } from '../geometrie';

/** Teintes de peau. */
export const PEAU = { ebene: '#4f3019', brun: '#6b4226', caramel: '#8a5a3a' } as const;

export interface Allure {
  /** Décalage de la marche, en secondes, pour que personne ne marche au même pas. */
  pas?: number;
  /** Debout sans bouger. */
  immobile?: boolean;
  peau?: string;
}

/** Les deux membres de sens opposé : ja avance quand jb recule. za et zb sont les poses fixes. */
const classe = (sens: 'a' | 'b', immobile: boolean) => `${immobile ? 'z' : 'j'}${sens}`;

const origine = (y: number, pas: number) => ({
  transformOrigin: `0px ${y}px`,
  animationDelay: `${(-pas).toFixed(2)}s`,
});

interface JambeProps extends Required<Allure> {
  c: string;
  h?: number;
  largeur?: number;
  /** Jambe du fond, un peu plus sombre. */
  fond?: boolean;
}

export function Jambe({ c, peau, pas, immobile, h = 32, largeur = 8, fond = false }: JambeProps) {
  const x = -largeur / 2;
  return (
    <g className={classe(fond ? 'b' : 'a', immobile)} style={origine(-h, pas)}>
      <path d={`M${x} ${-h - 2}h${largeur}v${h - 2}h${-largeur}z`} fill={fond ? melanger(c, 0.78) : c} />
      <Rect x={x} y={-6} l={largeur} h={4} c={peau} />
      <Rect x={x} y={-3} l={largeur + 5} h={4} c="#2b1a2e" rayon={2} />
    </g>
  );
}

interface BrasProps extends Required<Allure> {
  c: string;
  y?: number;
  longueur?: number;
  sens?: 'a' | 'b';
}

export const Bras = ({ c, peau, pas, immobile, y = -58, longueur = 26, sens = 'b' }: BrasProps) => (
  <g className={`${classe(sens, immobile)} br`} style={origine(y, pas)}>
    <Rect x={-3.5} y={y - 2} l={7} h={longueur * 0.55} c={c} rayon={3} />
    <Rect x={-3} y={y + longueur * 0.5} l={6} h={longueur * 0.55} c={peau} rayon={3} />
  </g>
);
