import type { ReactNode } from 'react';
import styles from './Cadre.module.css';

interface CadreProps {
  enPause?: boolean;
  pleinEcran?: boolean;
  children?: ReactNode;
}

/** Fond, police et couleur de texte communs à toutes les pages. */
export const Cadre = ({ enPause = false, pleinEcran = false, children }: CadreProps) => (
  <div className={`${styles.cadre} ${pleinEcran ? styles.pleinEcran : ''} ${enPause ? 'enpause' : ''}`}>{children}</div>
);
