import { useState } from 'react';
import { lireNombre } from './Quantite';

/** Une année tapée au clavier ou désignée sur une courbe. Hors des bornes, on garde celle par défaut et on le dit. */
export function useAnnee(debut: number, fin: number, depart: string | null, defaut = fin) {
  const [saisie, setSaisie] = useState(depart ?? String(defaut));
  const lue = lireNombre(saisie, fin);
  const valable = lue !== null && lue >= debut;
  return { saisie, setSaisie, annee: valable ? lue : defaut, consigne: valable ? null : `Écris une année entre ${debut} et ${fin}. En attendant, voici ${defaut}.` };
}

export const Lignes = ({ lignes }: { lignes: readonly (readonly [nom: string, valeur: string])[] }) => (
  <dl>
    {lignes.map(([nom, valeur]) => (
      <div key={nom}>
        <dt>{nom}</dt>
        <dd>{valeur}</dd>
      </div>
    ))}
  </dl>
);
