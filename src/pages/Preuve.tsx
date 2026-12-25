import type { PreuvePrix } from '../data/types';
import { FIABILITES, jour } from '../domaines/outils';
import styles from './pratique.module.css';

export const Preuve = ({ p }: { p: PreuvePrix }) => (
  <p className={styles.preuve}>
    <b title={FIABILITES[p.fiabilite]}>{p.fiabilite}</b> {p.sources.length} source{p.sources.length > 1 && 's'} au {jour(p.collecte_le)}
  </p>
);
