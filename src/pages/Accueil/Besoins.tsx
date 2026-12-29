import { Link } from 'react-router';
import { BESOINS, lienDuBesoin, TU_CHERCHES } from '../../contenu/besoins';
import styles from './Besoins.module.css';
import espace from './EtToi.module.css';
import { TonCoin } from './TonCoin';

/** Les douze besoins, sous les caisses : un autre chemin que le menu. */
export const Besoins = () => (
  <section className={espace.section} aria-labelledby="tu-cherches">
    <div className={`${espace.contenu} ${styles.contenu}`}>
      <h2 className={espace.titre} id="tu-cherches">
        {TU_CHERCHES.titre}
      </h2>
      <TonCoin />
      <ul className={styles.liste}>
        {BESOINS.map((b) => (
          <li key={b.id}>
            <Link to={lienDuBesoin(b)}>{b.phrase}</Link>
          </li>
        ))}
      </ul>
    </div>
  </section>
);
