import { FILE_ATTENTE } from '../../scene/composition';
import { Banque } from '../../scene/batiments/Banque';
import { Pharmacie } from '../../scene/batiments/Pharmacie';
import { Palmier } from '../../scene/decor/Arbres';
import { SOL, plage } from '../../scene/dimensions';
import { Habitant } from '../../scene/habitants/Habitant';
import styles from './BlocsVilles.module.css';

/** Rang dans la file d'attente et position devant la pharmacie. */
const CLIENTS = [
  { x: -14, rang: 5 },
  { x: 196, rang: 0, versLaGauche: true },
  { x: 236, rang: 2, versLaGauche: true },
  { x: 276, rang: 3, versLaGauche: true },
];

export const DevantLaPharmacie = () => (
  <svg viewBox="0 0 400 200" aria-hidden="true" className={styles.devanture}>
    <g transform="translate(70 -552)">
      <Palmier x={-34} h={84} echelle={0.95} />
      <Pharmacie x={0} ombre={false} />
      {CLIENTS.map(({ rang, ...place }) => (
        <Habitant key={rang} y={SOL + 10} echelle={0.95} qui={FILE_ATTENTE[rang]!} {...place} />
      ))}
    </g>
  </svg>
);

export const FileAttente = ({ nombre }: { nombre: number }) => {
  const largeur = nombre * 46 + 10;
  return (
    <svg viewBox={`0 0 ${largeur} 106`} aria-hidden="true" className={styles.file} style={{ width: largeur }}>
      {plage(nombre).map((i) => (
        <Habitant key={i} x={28 + i * 46} y={98} echelle={0.95} qui={FILE_ATTENTE[i % FILE_ATTENTE.length]!} />
      ))}
    </svg>
  );
};

export const FacadeBanque = () => (
  <svg viewBox="0 0 256 194" aria-hidden="true" className={styles.banque}>
    <g transform="translate(9 -548)">
      <Banque x={0} ombre={false} />
    </g>
  </svg>
);

/** Dix cœurs, dont `pleins` allumés. */
export const Coeurs = ({ pleins }: { pleins: number }) => (
  <div className={`${styles.pictos} ${styles.coeurs}`}>
    {plage(10).map((k) => (
      <svg key={k} viewBox="0 0 40 40" aria-hidden="true">
        <path d="M20 36C-2 20 0 8 5 5c6 -4 13 0 15 6c2 -6 9 -10 15 -6c5 3 7 15 -15 31z" fill={k < pleins ? '#ff6a55' : '#174079'} />
      </svg>
    ))}
  </div>
);

/** Dix magasins, dont `pleins` mis en avant. */
export const Magasins = ({ pleins }: { pleins: number }) => (
  <div className={`${styles.pictos} ${styles.magasins}`}>
    {plage(10).map((k) => (
      <svg key={k} viewBox="0 0 40 34" aria-hidden="true">
        <path d="M3 12h34v22H3z" fill={k < pleins ? '#fff3dc' : '#f0906f'} />
        <path d="M0 4h40v9H0z" fill={k < pleins ? '#8e2c12' : '#c4411c'} />
        <path d="M22 18h9v16h-9zM8 18h10v8H8z" fill="#8e2c12" />
      </svg>
    ))}
  </div>
);
