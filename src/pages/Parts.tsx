import styles from './Parts.module.css';

interface PartsProps {
  /** Le nom de la liste, lu à voix haute. */
  titre: string;
  lignes: readonly { nom: string; part: number }[];
  /** La valeur d'une barre pleine. */
  max: number;
  ecrire: (part: number) => string;
}

/** Une liste de barres : le nom, la valeur, et la barre en dessous. */
export const Parts = ({ titre, lignes, max, ecrire }: PartsProps) => (
  <ol className={styles.parts} aria-label={titre}>
    {lignes.map((p) => (
      <li key={p.nom}>
        <span>{p.nom}</span>
        <b>{ecrire(p.part)}</b>
        <i aria-hidden="true">
          <i style={{ width: `${(p.part / max) * 100}%` }} />
        </i>
      </li>
    ))}
  </ol>
);
