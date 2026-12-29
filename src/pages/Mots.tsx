import { propre } from './Culture/propre';
import styles from './Repli.module.css';

export interface Mot {
  id: string;
  nom: string;
  texte: string;
}

/** Les mots compliqués de la page, chacun avec son ancre : la recherche y mène. */
export const Mots = ({ mots }: { mots: readonly Mot[] }) => (
  <dl className={styles.mots}>
    {mots.map((m) => (
      <div key={m.id} id={m.id}>
        <dt>{m.nom}</dt>
        <dd>{propre(m.texte)}</dd>
      </div>
    ))}
  </dl>
);
