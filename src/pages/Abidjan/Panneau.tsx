import { useDeferredValue, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { FAMILLES, type Service } from '../../carte/abidjan';
import { FAMILLES_POINTS } from '../../carte/commune';
import { Dessin } from '../../carte/Dessins';
import { nombre, texteOu } from '../../domaines/outils';
import { chercher, csv, indexer } from '../../domaines/recherche';
import type { Enregistrement, Liste } from '../../domaines/types';
import { telecharger } from '../../ui/telecharger';
import styles from './Panneau.module.css';

const TOUTES = [...FAMILLES, ...FAMILLES_POINTS];
export const typesDe = (famille: string | null): readonly Service['type'][] => TOUTES.find((f) => f.id === famille)?.types ?? [];
export const familleDe = (type: Service['type']): string => TOUTES.find((f) => f.types.includes(type))!.id;

const Signe = ({ famille }: { famille: string }) => {
  const type = typesDe(famille)[0];
  const rond = FAMILLES_POINTS.some((f) => f.id === famille);
  return (
    <svg viewBox="0 0 34 30" aria-hidden="true">
      {type ? (
        <g transform={rond ? 'translate(17 25) scale(1.2)' : type === 'chu' ? 'translate(16 28) scale(.6)' : 'translate(17 27) scale(.68)'}>
          <Dessin nom={type} />
        </g>
      ) : (
        <>
          <path d="M4 6L16 3L18 15L5 18z" fill="#63c0a8" />
          <path d="M16 3L30 7L29 17L18 15z" fill="#a1d9ca" />
          <path d="M5 18L18 15L29 17L26 27L9 27z" fill="#82cdb9" />
        </>
      )}
    </svg>
  );
};

/** Ce qu'il y a dans la commune, famille par famille. */
export const Menu = ({ listes, onChoisir }: { listes: readonly Liste[]; onChoisir: (famille: string) => void }) => (
  <>
    <h2 className={styles.titre}>Que cherches-tu ici ?</h2>
    <ul className={styles.menu}>
      {listes.map((l) => (
        <li key={l.id}>
          {l.lignes.length ? (
            <button type="button" onClick={() => onChoisir(l.id)}>
              <Signe famille={l.id} />
              {l.nom}
              <b>{nombre(l.lignes.length)}</b>
            </button>
          ) : (
            <p>
              <Signe famille={l.id} />
              {l.nom}
              <span>rien trouvé pour le moment</span>
            </p>
          )}
        </li>
      ))}
    </ul>
  </>
);

/** Les noms d'une famille, avec une recherche. */
export function Noms({ liste, nonPlaces }: { liste: Liste; nonPlaces: readonly string[] }) {
  const [texte, setTexte] = useState('');
  const cherche = useDeferredValue(texte);
  const index = useMemo(() => indexer(liste), [liste]);
  const trouvees = useMemo(() => chercher(liste, index, cherche, {}), [liste, index, cherche]);
  const plusieurs = new Set(liste.lignes.map((l) => l.sorte)).size > 1;
  const sous = (o: Enregistrement) => [plusieurs && o.sorte !== 'Quartier' && o.sorte, o.dans ?? o.quartier].filter(Boolean).join(', ');
  return (
    <>
      <h2 className={styles.titre}>
        {liste.nom} <small aria-live="polite">{trouvees.length === liste.lignes.length ? nombre(liste.lignes.length) : `${nombre(trouvees.length)} sur ${nombre(liste.lignes.length)}`}</small>
      </h2>
      {liste.lignes.length > 8 && <input type="search" className={styles.recherche} aria-label="Cherche dans la liste" placeholder="Cherche un nom" value={texte} onChange={(e) => setTexte(e.target.value)} />}
      <ul className={styles.noms}>
        {trouvees.map((o) => (
          <li key={String(o.id)}>
            <Link to={`#${o.id}`}>
              {texteOu(o.nom)}
              {sous(o) && <small>{sous(o)}</small>}
            </Link>
          </li>
        ))}
        {!trouvees.length && <li className={styles.vide}>Rien trouvé. Essaie un autre mot.</li>}
        {liste.id === 'quartiers' && !texte && nonPlaces.length > 0 && <li className={styles.vide}>Le décret de 1980 cite aussi {nonPlaces.join(', ')}. La carte ne les place pas encore.</li>}
      </ul>
      <div className={styles.fichiers}>
        <button type="button" onClick={() => telecharger(`${liste.fichier}.csv`, csv(trouvees), 'text/csv;charset=utf-8')}>
          Télécharge en CSV
        </button>
        <button type="button" onClick={() => telecharger(`${liste.fichier}.json`, JSON.stringify(trouvees, null, 1), 'application/json')}>
          en JSON
        </button>
      </div>
    </>
  );
}
