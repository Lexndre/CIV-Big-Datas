import { memo, useState } from 'react';
import { Link } from 'react-router';
import { BLOCS, VILLES } from '../../contenu/accueil';
import { formater } from '../../contenu/format';
import { CHEMIN_ABIDJAN } from '../../domaines/registre';
import { GrosChiffre } from '../../ui/Bloc3D';
import styles from './BlocsVilles.module.css';
import { DevantLaPharmacie } from './Illustrations';

const Devanture = memo(DevantLaPharmacie);

export function ChoixVille() {
  const [choix, setChoix] = useState(0);
  const ville = VILLES[choix]!;
  return (
    <>
      <div className={styles.resultat} aria-live="polite" aria-atomic="true">
        <GrosChiffre taille={128}>{formater(ville.pharmacies.valeur)}</GrosChiffre>
        <p className={styles.unite}>
          {BLOCS.ville.unite}
          <br />
          {BLOCS.ville.lieu(ville.nom)}
        </p>
        <Devanture />
      </div>
      <div className={styles.villes}>
        {VILLES.map(({ nom }, i) => (
          <button key={nom} type="button" className={styles.ville} aria-pressed={i === choix} onClick={() => setChoix(i)}>
            {nom}
          </button>
        ))}
      </div>
      {ville.nom === 'Abidjan' && (
        <Link to={CHEMIN_ABIDJAN} className={styles.carte}>
          Ouvre la carte d'Abidjan
        </Link>
      )}
    </>
  );
}
