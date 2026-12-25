import { francs } from '../domaines/outils';
import styles from './Prix/Prix.module.css';

/** Deux colonnes : quoi, et combien. Un prix déjà écrit (« de 1 000 à 2 000 F ») passe tel quel. */
export const Tableau = ({ titre, colonne, lignes }: { titre: string; colonne: string; lignes: { nom: string; montant: number | string }[] }) => (
  <table className={typeof lignes[0]?.montant === 'string' ? `${styles.simple} ${styles.etendue}` : styles.simple}>
    <thead>
      <tr>
        <th scope="col">{titre}</th>
        <th scope="col">{colonne}</th>
      </tr>
    </thead>
    <tbody>
      {lignes.map((l) => (
        <tr key={l.nom}>
          <th scope="row">{l.nom}</th>
          <td>{typeof l.montant === 'string' ? l.montant : francs(l.montant)}</td>
        </tr>
      ))}
    </tbody>
  </table>
);
