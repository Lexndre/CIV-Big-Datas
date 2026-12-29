import { useId } from 'react';
import { Link } from 'react-router';
import { changerChezToi, useChezToi } from '../../app/useChezToi';
import { INSECABLE } from '../../contenu/format';
import { cheminDuLieu, LIEUX_CHEZ_TOI, PAGES_DU_COIN } from '../../contenu/lieux-chez-toi';
import styles from './Besoins.module.css';

const COMMUNES = LIEUX_CHEZ_TOI.filter((l) => l.sorte === 'commune');
const REGIONS = LIEUX_CHEZ_TOI.filter((l) => l.sorte === 'region');

/** « Chez toi » : on le choisit une fois, et tout le site s'ouvre dessus. */
export function TonCoin() {
  const id = useId();
  const lieu = useChezToi();
  return (
    <div id="ton-coin" className={styles.coin}>
      <div>
        <label htmlFor={id}>Tu habites où{INSECABLE}?</label>
        <select id={id} value={lieu?.id ?? ''} onChange={(e) => changerChezToi(e.target.value || null)}>
          <option value="">Choisis</option>
          <optgroup label="Une commune d'Abidjan">
            {COMMUNES.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nom}
              </option>
            ))}
          </optgroup>
          <optgroup label="Une autre région">
            {REGIONS.map((l) => (
              <option key={l.id} value={l.id}>
                {l.ville === l.nom ? l.nom : `${l.nom} (${l.ville})`}
              </option>
            ))}
          </optgroup>
        </select>
        {lieu && (
          <button type="button" onClick={() => changerChezToi(null)}>
            Oublie
          </button>
        )}
      </div>
      <p aria-live="polite">{lieu ? `C'est noté. Le site s'ouvre d'abord sur ${lieu.nom}, quand il a le chiffre.` : "Le site s'ouvrira d'abord sur ton coin. Ton choix reste dans cet appareil."}</p>
      {lieu && (
        <ul>
          <li>
            <Link to={cheminDuLieu(lieu)}>{lieu.nom} en chiffres</Link>
          </li>
          {PAGES_DU_COIN[lieu.sorte].map(([nom, lien]) => (
            <li key={lien}>
              <Link to={lien}>{nom}</Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
