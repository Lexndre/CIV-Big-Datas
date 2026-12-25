import type { Fait } from '../domaines/types';
import styles from './PetitesDonnees.module.css';
import { Provenance } from './Provenance';

export const PetitesDonnees = ({ faits }: { faits: readonly Fait[] }) => (
  <ul className={styles.petites}>
    {faits.map((f) => (
      <li key={f.id} id={f.id}>
        <strong>{f.valeur}</strong>
        <span>{f.texte}</span>
        <Provenance {...f} className={styles.source} />
      </li>
    ))}
  </ul>
);
