import { useEffect, useMemo, useState } from 'react';
import { chargerRues } from '../data/chargement';
import type { CarteAbidjan, Rue } from '../data/types';
import { normaliser } from '../domaines/recherche';
import { grouper } from '../domaines/outils';
import { cadre, cheminRues, projeter, type Cadre } from './projection';

export interface Morceau {
  cle: string;
  nom: string;
  d: string;
  cadre: Cadre;
}

/** Les rues d'une commune, par carrés d'environ 2 km : on ne dessine que les carrés à l'écran. */
const morceaux = new Map<string, Morceau[]>();
const COTE = 0.02;

function decouper(nom: string, rues: readonly Rue[]): Morceau[] {
  const carres = grouper(rues, ([x, y]) => `${Math.floor(x! / 1e5 / COTE)},${Math.floor(y! / 1e5 / COTE)}`);
  return [...carres].map(([cle, liste]) => {
    let [x1, y1, x2, y2] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const rue of liste) {
      let [x, y] = [0, 0];
      for (let i = 0; i < rue.length; i += 2) {
        x += rue[i]!;
        y += rue[i + 1]!;
        [x1, y1, x2, y2] = [Math.min(x1, x), Math.min(y1, y), Math.max(x2, x), Math.max(y2, y)];
      }
    }
    const [gauche, haut] = projeter(x1 / 1e5, y2 / 1e5);
    const [droite, bas] = projeter(x2 / 1e5, y1 / 1e5);
    return { cle: `${nom} ${cle}`, nom, d: cheminRues(liste), cadre: { x: gauche, y: haut, l: droite - gauche, h: bas - haut } };
  });
}

const demandes = new Set<string>();

const touche = (a: Cadre, b: Cadre) => a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.h && b.y < a.y + a.h;

/** Charge les rues des communes visibles, une fois pour toutes. `vue` null : trop loin pour les voir. */
export function usePetitesRues(communes: CarteAbidjan['communes'], vue: Cadre | null): Morceau[] {
  const [, rafraichir] = useState(0);
  const cadres = useMemo(() => communes.map((c) => ({ nom: c.nom, cadre: cadre(c.trace) })), [communes]);
  const noms = vue ? cadres.filter((c) => touche(c.cadre, vue)).map((c) => c.nom) : [];
  const cle = noms.join();

  useEffect(() => {
    for (const nom of cle ? cle.split(',') : []) {
      if (demandes.has(nom)) continue;
      demandes.add(nom);
      chargerRues(normaliser(nom).replaceAll(' ', '-')).then(
        ({ rues }) => {
          morceaux.set(nom, decouper(nom, rues));
          rafraichir((n) => n + 1);
        },
        // Hors ligne : la carte reste lisible sans ces rues, et on réessaiera.
        () => demandes.delete(nom),
      );
    }
  }, [cle]);

  return vue ? noms.flatMap((nom) => (morceaux.get(nom) ?? []).filter((m) => touche(m.cadre, vue))) : [];
}
