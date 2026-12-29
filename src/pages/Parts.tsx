import styles from './Parts.module.css';

interface PartsProps {
  /** Le nom de la liste, lu à voix haute. */
  titre: string;
  /** null : pas de chiffre, la barre reste vide. */
  lignes: readonly { nom: string; part: number | null; detail?: string; /** À écrire à la place de `part`. */ valeur?: string; /** Une ligne pour se repérer, d'une autre couleur. */ repere?: boolean }[];
  /** La valeur d'une barre pleine. */
  max: number;
  ecrire: (part: number) => string;
  /** Une longue liste dans un bloc large : sur deux colonnes quand la place le permet. */
  colonnes?: boolean;
}

/** Une liste de barres : le nom, la valeur, et la barre en dessous. */
export const Parts = ({ titre, lignes, max, ecrire, colonnes }: PartsProps) => (
  <ol className={`${styles.parts} ${colonnes ? styles.colonnes : ''}`.trim()} aria-label={titre}>
    {lignes.map((p) => (
      <li key={p.nom} className={`${p.repere ? styles.repere : ''} ${(p.valeur?.length ?? 0) > 12 ? styles.longue : ''}`.trim() || undefined}>
        <span>
          {p.nom}
          {p.detail && <small>{p.detail}</small>}
        </span>
        <b>{p.valeur ?? (p.part === null ? 'n.d.' : ecrire(p.part))}</b>
        <i aria-hidden="true">
          <i style={{ width: `${((p.part ?? 0) / max) * 100}%` }} />
        </i>
      </li>
    ))}
  </ol>
);
