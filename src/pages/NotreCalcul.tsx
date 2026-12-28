import type { ReactNode } from 'react';
import type { PreuvePrix } from '../data/types';
import { Marque } from '../ui/Marque';
import styles from './NotreCalcul.module.css';
import { Preuve } from './Preuve';

/** Sous un chiffre que nous avons fabriqué : la marque, le calcul en toutes lettres, puis la preuve de ce dont il part. */
export const NotreCalcul = ({ p, children }: { p: PreuvePrix; children: ReactNode }) => (
  <div className={styles.calcul}>
    <p>
      <Marque />
      {children}
    </p>
    <Preuve p={p} />
  </div>
);
