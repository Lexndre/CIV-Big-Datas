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

/** Des années rondes sous la courbe : tous les vingt ans si elle est longue, tous les cinq ans sinon. */
export function anneesRondes(debut: number, fin: number): number[] {
  const [premiere, pas] = fin - debut > 30 ? [Math.ceil(debut / 10) * 10, 20] : [Math.ceil(debut / 5) * 5, 5];
  return Array.from({ length: Math.floor((fin - premiere) / pas) + 1 }, (_, n) => premiere + n * pas);
}
