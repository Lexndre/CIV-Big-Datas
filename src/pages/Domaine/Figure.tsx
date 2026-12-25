import { DESSINS } from '../../domaines/dessins';
import { tableau } from '../../domaines/tableau';
import type { Statistique } from '../../domaines/types';
import { Graphique } from '../../ui/graphiques/Graphique';
import { Provenance } from '../../ui/Provenance';
import styles from './Domaine.module.css';

/** Un graphique, sa lecture, ses chiffres et sa source. */
export function Figure({ s }: { s: Statistique }) {
  const { entetes, lignes } = tableau(s.forme);
  return (
    <article id={s.id} className={styles.figure}>
      <header>
        <svg viewBox="0 0 96 96" aria-hidden="true">
          {DESSINS[s.dessin]}
        </svg>
        <div>
          <h3>{s.titre}</h3>
          <p>{s.unite}</p>
        </div>
      </header>
      <Graphique forme={s.forme} titre={s.titre} />
      <div className={styles.lecture}>
        {s.lecture.map((p) => (
          <p key={p}>{p}</p>
        ))}
        {s.limite && (
          <p>
            <strong>À savoir{'\u00a0'}:</strong> {s.limite}
          </p>
        )}
      </div>
      <details className={styles.tableau}>
        <summary>Lis les chiffres du graphique</summary>
        <table>
          <thead>
            <tr>
              {entetes.map((e) => (
                <th key={e} scope="col">
                  {e}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lignes.map((l) => (
              <tr key={l.join()}>
                {l.map((c, i) => (
                  <td key={i}>{c}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
      <Provenance {...s} className={styles.source} />
    </article>
  );
}
