import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router';
import type { Theme } from '../domaines/comparaison';
import { DESSINS } from '../domaines/dessins';
import styles from './Abidjan/Commune.module.css';
import { Figure } from './Domaine/Figure';

interface StatistiquesProps {
  /** Le lieu : une commune ou une région. */
  nom: string;
  themes: readonly Theme[];
  /** La ligne comparée dans le graphique. */
  choix: string | null;
  choisir: (id: string) => void;
  /** Un avis, sous le titre. */
  children?: ReactNode;
}

/** Les chiffres d'un lieu par thème, et celui qu'on touche comparé aux autres lieux. */
export function Statistiques({ nom, themes, choix, choisir, children }: StatistiquesProps) {
  const lignes = themes.flatMap((t) => t.lignes);
  const ligne = lignes.find((l) => l.id === choix) ?? lignes[0]!;
  const ouvert = themes.findIndex((t) => t.lignes.includes(ligne));
  return (
    <section id="statistiques" className={styles.statistiques}>
      <h2>{nom} en statistiques</h2>
      {children}
      <div className={styles.tableau} style={{ '--rangees': Math.ceil(themes.length / 2) } as CSSProperties}>
        {themes.map((t, i) => (
          <div key={t.id} className={styles.theme} style={{ '--ordre': i * 2 } as CSSProperties}>
            <h3>
              <svg viewBox="0 0 96 96" aria-hidden="true">
                {DESSINS[t.dessin]}
              </svg>
              {t.nom}
            </h3>
            <ul>
              {t.lignes.map((l) => (
                <li key={l.id}>
                  <button type="button" aria-pressed={l === ligne} onClick={() => choisir(l.id)}>
                    <span>
                      {l.nom} {l.fictif ? <small className={styles.exemple}>Exemple</small> : l.detail && <small>{l.detail}</small>}
                    </span>{' '}
                    <b>{l.valeur}</b>
                  </button>
                </li>
              ))}
            </ul>
            {t.suite && (
              <Link to={t.suite.lien} className={styles.suite}>
                {t.suite.texte}
              </Link>
            )}
          </div>
        ))}
        <div className={`${styles.graphique} ${ligne.fictif ? styles.fictif : ''} ${ligne.graphique.forme.type === 'barres' && ligne.graphique.forme.lignes.length > 20 ? styles.longue : ''}`} style={{ '--sous-theme': ouvert * 2 + 1, '--sous-rangee': (ouvert | 1) * 2 + 1 } as CSSProperties} aria-live="polite">
          <Figure s={ligne.graphique} />
        </div>
      </div>
    </section>
  );
}
