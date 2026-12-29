import styles from './EtToi.module.css';

const PAR_RANG = 20;

/** Cent personnes, dont certaines allumées. Le texte à côté dit déjà le nombre. */
export const Gens = ({ nombre, allume, eteint }: { nombre: number; allume: string; eteint: string }) => (
  <svg className={styles.gens} viewBox="0 0 594 208" aria-hidden="true">
    {Array.from({ length: 100 }, (_, i) => (
      <path
        key={i}
        d="M12 0a6.4 6.4 0 1 1 0 12.8A6.4 6.4 0 0 1 12 0zM1.2 35V23.5c0-12 21.6-12 21.6 0V35z"
        transform={`translate(${(i % PAR_RANG) * 30} ${Math.floor(i / PAR_RANG) * 43})`}
        fill={i < nombre ? allume : eteint}
      />
    ))}
  </svg>
);
