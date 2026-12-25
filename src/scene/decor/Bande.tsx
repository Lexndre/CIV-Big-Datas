import { useId, type ReactNode } from 'react';
import { HAUTEUR, LARGEUR } from '../dimensions';
import styles from './Bande.module.css';

interface BandeProps {
  /** Haut et hauteur de la bande, dans le repère de la scène. */
  y: number;
  h: number;
  /** Longueur du motif. Il est dessiné deux fois et la bande glisse de −50 %. */
  periode: number;
  /** Durée d'une boucle, en secondes. */
  duree: number;
  children: ReactNode;
}

export const Bande = ({ y, h, periode, duree, children }: BandeProps) => {
  const motif = useId();
  return (
  <svg
    className={`defile ${styles.bande}`}
    viewBox={`0 0 ${periode * 2} ${h}`}
    style={{
      top: `${((y / HAUTEUR) * 100).toFixed(3)}%`,
      width: `${(((periode * 2) / LARGEUR) * 100).toFixed(2)}%`,
      animationDuration: `${duree}s`,
    }}
  >
    <g transform={y ? `translate(0 ${-y})` : undefined}>
      {children}
      <g id={motif} transform={`translate(${periode} 0)`}>
        {children}
      </g>
      <use href={`#${motif}`} x={periode} className={styles.suite} />
    </g>
  </svg>
  );
};
