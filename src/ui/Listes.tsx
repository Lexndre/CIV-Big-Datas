import { useState } from 'react';
import { nombre } from '../domaines/outils';
import type { Liste } from '../domaines/types';
import { ListeDetails } from './ListeDetails';
import styles from './Listes.module.css';

/** Plusieurs listes, une seule affichée à la fois. `ouverte` et `depart` : la liste et le texte demandés par la recherche du site. */
export function Listes({ listes, ouverte, depart }: { listes: readonly Liste[]; ouverte?: string | null; depart?: string | null }) {
  const demandee = listes.find((l) => l.id === ouverte);
  const [choisie, setChoisie] = useState(demandee ?? listes[0]);
  if (!choisie) return null;
  return (
    <>
      {listes.length > 1 && (
        <div className={styles.onglets}>
          {listes.map((l) => (
            <button key={l.id} type="button" aria-pressed={l === choisie} onClick={() => setChoisie(l)}>
              {l.nom} ({nombre(l.lignes.length)})
            </button>
          ))}
        </div>
      )}
      <ListeDetails key={choisie.id} liste={choisie} depart={(choisie === demandee && depart) || ''} />
    </>
  );
}
