import type { ReactNode } from 'react';
import { HAUTEUR, LARGEUR } from '../dimensions';
import styles from './Passage.module.css';

const HAUT = 130;

interface PassageProps {
  largeur: number;
  /** Bas des roues, dans le repère de la scène. */
  sol: number;
  duree: number;
  depart: number;
  versLaGauche?: boolean;
  children: ReactNode;
}

/** Un véhicule qui traverse l'écran. */
export const Passage = ({ largeur, sol, duree, depart, versLaGauche = false, children }: PassageProps) => (
  <svg
    className={`passe ${versLaGauche ? 'vg' : 'vd'} ${styles.passage} ${versLaGauche ? styles.depuisLaDroite : styles.depuisLaGauche}`}
    viewBox={`0 0 ${largeur} ${HAUT + 8}`}
    style={{
      top: `${(((sol - HAUT) / HAUTEUR) * 100).toFixed(3)}%`,
      width: `${((largeur / LARGEUR) * 100).toFixed(2)}%`,
      animationDuration: `${duree}s`,
      animationDelay: `${depart}s`,
    }}
  >
    <g transform={`translate(0 ${HAUT})`}>
      <g className="moteur">{children}</g>
    </g>
  </svg>
);
