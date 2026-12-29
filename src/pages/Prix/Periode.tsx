import type { PreuvePrix } from '../../data/types';
import { jour } from '../../domaines/outils';
import { mois, perime } from '../../domaines/prix';
import styles from './Prix.module.css';

const aujourdhui = () => new Date().toISOString().slice(0, 10);

/** Le mois du prix, ou un avertissement quand il est passé. */
export const Periode = ({ p }: { p: PreuvePrix }) =>
  perime(p, aujourdhui()) ? (
    <p className={styles.perime}>
      Prix de {mois(p.debut)}. Ceux de {mois(aujourdhui())} ne sont pas encore relevés.
    </p>
  ) : (
    <p className={styles.periode}>{p.fin ? `En ${mois(p.debut)}` : `Depuis le ${jour(p.debut)}`}</p>
  );
