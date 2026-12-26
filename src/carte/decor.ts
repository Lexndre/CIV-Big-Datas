import type { CarteAbidjan, Point } from '../data/types';
import type { Quartier } from './abidjan';
import { couleurFond, couleurQuartier } from './couleurs';
import { cadre, dedans, projeter, type Cadre } from './projection';

/** Un nom écrit sur la carte à partir d'un certain zoom. */
interface Nom {
  nom: string;
  ou: Point;
  k: number;
}

/** Ce qui change d'une carte à l'autre : Abidjan, ou une grande ville du pays. */
export interface Decor {
  /** Pour les lecteurs d'écran. */
  titre: string;
  /** Le bouton qui montre toute la carte. */
  tout: string;
  /** Ce que montre le bouton « La ville ». */
  ville: Cadre;
  /** De la place en bas, pour les noms écrits en mer. */
  marge: number;
  /** Où écrire le nom d'une commune quand son milieu tombe mal. */
  centres: Record<string, Point>;
  /** De loin, les petites communes sont nommées en mer, avec un trait. */
  auLarge: Record<string, Point>;
  /** Les bâtiments serrés attendent ce zoom. */
  attendre: Record<string, number>;
  eaux: readonly Nom[];
  lieux: readonly Nom[];
  arbres: readonly Point[];
  palmiers: readonly Point[];
  fond: (commune: string) => string;
  teinte: (q: Quartier) => string;
}

function cadreDe(no: Point, se: Point): Cadre {
  const [x, y] = projeter(...no);
  const [x2, y2] = projeter(...se);
  return { x, y, l: x2 - x, h: y2 - y };
}

/** Les noms qui tombent mal au centre de la commune. */
const CENTRES: Record<string, Point> = {
  Adjamé: [-4.024, 5.366],
  Attécoubé: [-4.0415, 5.3435],
  Bingerville: [-3.85, 5.37],
  'Port-Bouët': [-3.9, 5.262],
  Yopougon: [-4.095, 5.345],
  Songon: [-4.21, 5.37],
  Anyama: [-4.05, 5.53],
  Cocody: [-3.955, 5.385],
  Abobo: [-4.03, 5.435],
};
/** De loin, les petites communes sont nommées en mer, avec un trait. */
const AU_LARGE: Record<string, Point> = {
  Attécoubé: [-4.105, 5.19],
  Treichville: [-4.055, 5.212], Marcory: [-3.985, 5.196], Koumassi: [-3.92, 5.212],
};
const AU_PLATEAU: Record<string, number> = {
  'Cathédrale Saint-Paul': 3.6,
  'Hôtel Ivoire': 3.6,
  'Palais de la Culture': 6,
  'Tour F': 9,
  'La Pyramide': 9,
  'Stade Félix-Houphouët-Boigny': 9,
};

const EAUX: readonly Nom[] = [
  { nom: 'Lagune Ébrié', ou: [-4.095, 5.297], k: 1.2 },
  { nom: 'Océan Atlantique', ou: [-4.17, 5.215], k: 1 },
  { nom: 'Baie de Cocody', ou: [-4.0115, 5.3275], k: 9 },
  { nom: 'Baie du Banco', ou: [-4.0325, 5.334], k: 9 },
];

/** Arbres du Banco et palmiers de la plage : un décor, posé toujours au même endroit. */
function semer(carte: CarteAbidjan): { arbres: Point[]; palmiers: Point[] } {
  const parc = carte.parc.map((a) => a.map(([lon, lat]) => projeter(lon, lat)));
  const c = cadre(carte.parc.flat());
  const arbres: Point[] = [];
  for (let y = c.y + 3, rang = 0; y < c.y + c.h; y += 6, rang++)
    for (let x = c.x + (rang % 2 ? 2 : 5); x < c.x + c.l; x += 6.5) {
      const p: Point = [x, y];
      if (parc.some((a) => dedans(p, a) && dedans([x, y - 2], a))) arbres.push(p);
    }
  // La plage est le bord nord de l'océan, le dernier plan d'eau.
  const ocean = carte.eau.at(-1)![0]!;
  const palmiers = Array.from({ length: 15 }, (_, i): Point | null => {
    const lon = -4.235 + i * 0.026;
    let nord = -90;
    ocean.forEach(([x1, y1], j) => {
      const [x2, y2] = ocean[(j + 1) % ocean.length]!;
      if (x1 > lon !== x2 > lon) nord = Math.max(nord, y1 + ((lon - x1) * (y2 - y1)) / (x2 - x1));
    });
    return nord > 0 ? projeter(lon, nord + 0.0012) : null;
  }).filter((p) => p !== null);
  return { arbres, palmiers };
}

let pret: { carte: CarteAbidjan; decor: Decor } | null = null;
/** Le décor d'Abidjan, préparé une seule fois. */
export function decorAbidjan(carte: CarteAbidjan): Decor {
  if (pret?.carte !== carte)
    pret = {
      carte,
      decor: {
        titre: "Carte des quartiers d'Abidjan",
        tout: 'Tout le district',
        // Les dix communes de la ville.
        ville: cadreDe([-4.125, 5.462], [-3.885, 5.232]),
        marge: 34,
        centres: CENTRES,
        auLarge: AU_LARGE,
        attendre: AU_PLATEAU,
        eaux: EAUX,
        lieux: [{ nom: 'Parc du Banco', ou: [-4.052, 5.392], k: 1.8 }],
        ...semer(carte),
        fond: couleurFond,
        teinte: (q) => couleurQuartier(q.commune, q.nuance),
      },
    };
  return pret.decor;
}
