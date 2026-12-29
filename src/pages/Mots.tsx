import { Bloc3D } from '../ui/Bloc3D';
import { propre } from './Culture/propre';
import styles from './Economie/Economie.module.css';

export interface Mot {
  id: string;
  nom: string;
  texte: string;
}

/** Les mots compliqués de la page, chacun avec son ancre : la recherche y mène. */
export const Mots = ({ mots, fond = '#0f7a4c', encre = '#ffffff', rang = 0 }: { mots: readonly Mot[]; fond?: string; encre?: string; rang?: number }) => (
  <Bloc3D id="mots" fond={fond} encre={encre} flex="1 1 100%" rang={rang}>
    <h2>Les mots compliqués</h2>
    <dl className={styles.mots}>
      {mots.map((m) => (
        <div key={m.id} id={m.id}>
          <dt>{m.nom}</dt>
          <dd>{propre(m.texte)}</dd>
        </div>
      ))}
    </dl>
  </Bloc3D>
);
