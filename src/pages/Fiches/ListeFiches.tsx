import { useState } from 'react';
import { Link } from 'react-router';
import { useParametre } from '../../app/useParametre';
import { cheminFiche, texteDeFiche, type Fiche, type Serie } from '../../domaines/fiches';
import { motsDe } from '../../domaines/recherche';
import communs from '../pratique.module.css';
import styles from './Fiches.module.css';

/** Toutes les fiches d'une série, avec une recherche et un filtre. Se pose dans `aPart` d'une page. */
export function ListeFiches({ serie, fiches }: { serie: Serie; fiches: readonly Fiche[] }) {
  const [groupe, choisir] = useParametre(serie.filtre.parametre);
  const [demande, setDemande] = useState('');
  const mots = motsDe(demande);
  const presents = serie.filtre.groupes.filter((g) => fiches.some((f) => f.groupe === g.id));
  const choisi = presents.find((g) => g.id === groupe)?.id ?? 'tout';
  const gardees = fiches.filter((f) => (choisi === 'tout' || f.groupe === choisi) && mots.every((m) => texteDeFiche(serie, f).includes(m)));
  return (
    <section id={serie.ancre} className={communs.section}>
      <h2>{serie.nom}</h2>
      <div className={styles.outils}>
        <label>
          Cherche
          <input type="search" value={demande} onChange={(e) => setDemande(e.target.value)} placeholder={fiches[0]?.nom} />
        </label>
        {/* Pas le `Choix` commun : ses styles, chargés avant ceux des pages, en changeraient l'ordre. */}
        <div className={styles.filtre} role="group" aria-label={serie.filtre.nom}>
          {[{ id: 'tout', nom: 'Tout' }, ...presents].map((g) => (
            <button key={g.id} type="button" aria-pressed={g.id === choisi} onClick={() => choisir(g.id)}>
              {g.nom}
            </button>
          ))}
        </div>
        <p aria-live="polite">
          {gardees.length} fiche{gardees.length > 1 && 's'}
        </p>
      </div>
      {gardees.length ? (
        <ul className={styles.liste}>
          {gardees.map((f) => (
            <li key={f.id}>
              <Link to={cheminFiche(serie, f.id)}>
                <b>{f.nom}</b>
                <span>{f.phrase}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p>Pas encore de fiche avec ces mots.</p>
      )}
    </section>
  );
}
