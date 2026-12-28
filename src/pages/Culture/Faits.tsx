import type { ReactNode } from 'react';
import agriculture from '../Agriculture/Agriculture.module.css';
import education from '../Education/Education.module.css';
import styles from './Culture.module.css';

interface ChoixProps<T extends string> {
  nom: string;
  options: readonly { id: T; nom: string }[];
  choisi: string;
  choisir: (id: T) => void;
  /** Sur un fond clair. */
  clair?: boolean;
}

/** Des boutons, dont un seul est choisi. */
export const Choix = <T extends string>({ nom, options, choisi, choisir, clair }: ChoixProps<T>) => (
  <div className={`${clair ? education.choix : agriculture.choix} ${styles.boutons}`} style={{ flexWrap: 'wrap' }} role="group" aria-label={nom}>
    {options.map((o) => (
      <button key={o.id} type="button" aria-pressed={o.id === choisi} onClick={() => choisir(o.id)}>
        {o.nom}
      </button>
    ))}
  </div>
);

/** Un nom à gauche, une valeur à droite. */
export const Faits = ({ lignes }: { lignes: readonly (readonly [nom: ReactNode, valeur: ReactNode])[] }) => (
  <dl className={styles.faits}>
    {lignes.map(([nom, valeur], i) => (
      <div key={typeof nom === 'string' ? `${nom}-${i}` : i}>
        <dt>{nom}</dt>
        <dd>{valeur}</dd>
      </div>
    ))}
  </dl>
);
