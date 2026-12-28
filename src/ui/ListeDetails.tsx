import { useDeferredValue, useId, useMemo, useState } from 'react';
import { INSECABLE } from '../contenu/format';
import { FIABILITES, nombre } from '../domaines/outils';
import { chercher, choix, csv, indexer } from '../domaines/recherche';
import type { Cellule, Enregistrement, Liste } from '../domaines/types';
import { Lien } from './Lien';
import styles from './ListeDetails.module.css';
import { Marque } from './Marque';
import { telecharger } from './telecharger';

const PAR_PAGE = 15;

function Contenu({ texte, sous, telephone, fiabilite, lien, marque }: Cellule) {
  return (
    <>
      {marque && <Marque sorte={marque} />}
      {telephone ? (
        <a className={styles.tel} href={`tel:+225${texte.replace(/\D/g, '')}`}>
          {texte}
        </a>
      ) : fiabilite ? (
        <span className={styles.niveau} title={FIABILITES[texte as keyof typeof FIABILITES]}>
          {texte}
        </span>
      ) : lien ? (
        <Lien vers={lien} className={styles.lien}>
          {texte}
        </Lien>
      ) : (
        texte
      )}
      {sous && <small>{sous}</small>}
    </>
  );
}

/** Liste avec recherche, filtres et téléchargement. `depart` : le texte cherché à l'ouverture. */
export function ListeDetails({ liste, depart = '' }: { liste: Liste; depart?: string }) {
  const ids = useId();
  const [texte, setTexte] = useState(depart);
  const [filtres, setFiltres] = useState<Record<string, string>>({});
  const [montrees, setMontrees] = useState(PAR_PAGE);
  const cherche = useDeferredValue(texte);
  const index = useMemo(() => indexer(liste), [liste]);
  const options = useMemo(() => liste.filtres.map((f) => ({ ...f, choix: choix(liste.lignes, f.champ) })), [liste]);
  const trouvees = useMemo(() => chercher(liste, index, cherche, filtres), [liste, index, cherche, filtres]);
  const reste = trouvees.length - montrees;
  const avecFiabilite = liste.lignes.some((l) => l.fiabilite);

  const cellules = (o: Enregistrement) =>
    liste.colonnes.map(({ nom, cellule }) => {
      const c = cellule(o);
      return (
        <td key={nom} data-nom={nom} className={c.nombre ? styles.nombre : undefined}>
          <div>
            <Contenu {...c} />
          </div>
        </td>
      );
    });

  return (
    <div>
      <div className={styles.commandes} role="search">
        <label className={styles.recherche}>
          Cherche
          <input
            type="search"
            value={texte}
            placeholder={liste.exemple}
            onChange={(e) => {
              setTexte(e.target.value);
              setMontrees(PAR_PAGE);
            }}
          />
        </label>
        {options.map((f) => (
          <label key={f.champ}>
            {f.nom}
            <select
              value={filtres[f.champ] ?? ''}
              onChange={(e) => {
                setFiltres({ ...filtres, [f.champ]: e.target.value });
                setMontrees(PAR_PAGE);
              }}
            >
              <option value="">Tout</option>
              {f.choix.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className={styles.resultat}>
        <p id={ids} aria-live="polite">
          {nombre(trouvees.length)} sur {nombre(liste.lignes.length)}
        </p>
        <div>
          <button type="button" onClick={() => telecharger(`${liste.fichier}.csv`, csv(trouvees), 'text/csv;charset=utf-8')}>
            Télécharge en CSV
          </button>
          <button type="button" onClick={() => telecharger(`${liste.fichier}.json`, JSON.stringify(trouvees, null, 1), 'application/json')}>
            en JSON
          </button>
        </div>
      </div>
      {trouvees.length ? (
        <table className={styles.table} aria-describedby={ids}>
          <caption>{liste.nom}</caption>
          <thead>
            <tr>
              {liste.colonnes.map((c) => (
                <th key={c.nom} scope="col">
                  {c.nom}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {trouvees.slice(0, montrees).map((o, i) => (
              <tr key={String(o.id ?? i)}>{cellules(o)}</tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className={styles.vide}>Rien trouvé. Essaie un autre mot ou enlève un filtre.</p>
      )}
      {reste > 0 && (
        <button type="button" className={styles.plus} onClick={() => setMontrees(montrees + PAR_PAGE)}>
          Affiche {Math.min(reste, PAR_PAGE)} lignes de plus
        </button>
      )}
      {avecFiabilite && (
        <p className={styles.niveaux}>
          Fiabilité{INSECABLE}: {Object.entries(FIABILITES).map(([k, v]) => `${k}, ${v.charAt(0).toLowerCase()}${v.slice(1)}`).join(' ; ')}.
        </p>
      )}
    </div>
  );
}
