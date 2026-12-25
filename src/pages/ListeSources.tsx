import styles from './pratique.module.css';

export const ListeSources = ({ sources }: { sources: readonly { nom: string; adresse: string; quoi: string }[] }) => (
  <ul className={styles.sources}>
    {sources.map((s) => (
      <li key={s.adresse}>
        <a href={s.adresse} rel="noreferrer">
          {s.nom}
        </a>
        <small>{s.quoi}</small>
      </li>
    ))}
  </ul>
);
