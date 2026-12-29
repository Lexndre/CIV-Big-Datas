import type { ReactNode } from 'react';
import { melanger } from '../scene/geometrie';
import styles from './Bloc3D.module.css';

interface Bloc3DProps {
  fond: string;
  encre: string;
  /** Place dans la rangée : valeur CSS de `flex`. */
  flex: string;
  /** Rang d'arrivée : les blocs tombent l'un après l'autre. */
  rang: number;
  titre?: string;
  id?: string;
  children: ReactNode;
}

/** Carte en relief : deux faces inclinées donnent l'épaisseur. */
export const Bloc3D = ({ fond, encre, flex, rang, titre, id, children }: Bloc3DProps) => (
  <article id={id} className={`caisse ${styles.bloc}`} style={{ flex, animationDelay: `${(rang * 0.14).toFixed(2)}s` }}>
    <div className={styles.dessus} style={{ background: melanger(fond, 1.3) }} />
    <div className={styles.cote} style={{ background: melanger(fond, 0.72) }} />
    <div className={`${styles.face} ${encre.toLowerCase() === '#ffffff' ? '' : styles.clair}`.trim()} style={{ background: fond, color: encre }}>
      {titre && <h3 className={styles.titre}>{titre}</h3>}
      {children}
    </div>
  </article>
);

/** Grand chiffre, qui rétrécit avec l'écran. */
export const GrosChiffre = ({ taille, children }: { taille: number; children: string }) => (
  <strong
    className={styles.gros}
    style={{ fontSize: `clamp(${Math.trunc(taille * 0.72)}px, ${(taille / 12.8).toFixed(1)}vw, ${taille}px)` }}
  >
    {children}
  </strong>
);
