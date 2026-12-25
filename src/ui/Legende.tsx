import type { ReactNode } from 'react';
import styles from './Legende.module.css';

interface LegendeProps {
  id?: string;
  titre: string;
  /** Couleur du bord, celle de la caisse. */
  couleur?: string;
  /** Départ de l'apparition, en secondes. */
  depart: number;
  children: ReactNode;
}

/** Une carte à côté du gbaka. Elle reçoit le clavier quand on ouvre sa caisse. */
export const Legende = ({ id, titre, couleur, depart, children }: LegendeProps) => (
  <section id={id} tabIndex={id ? -1 : undefined} className={`legende ${styles.carte}`} style={{ animationDelay: `${depart}s`, borderLeftColor: couleur }}>
    <h2 className={styles.titre}>{titre}</h2>
    {children}
  </section>
);
