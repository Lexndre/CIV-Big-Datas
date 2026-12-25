/** Positions et variantes de tout ce qui apparaît dans la rue. */
import { VILLES } from '../contenu/accueil';
import type { Personnage, Place } from './habitants/Habitant';
import { PEAU } from './habitants/Membres';
import type { Motard } from './vehicules/Moto';

/* Tirés au hasard par generateur/ville.py, puis relevés dans la référence. */
export const HORIZON: readonly { x: number; l: number; h: number; c: string }[] = [
  { x: 0, l: 130, h: 340, c: '#cbe0e5' },
  { x: 164, l: 90, h: 190, c: '#bcd6dd' },
  { x: 288, l: 90, h: 150, c: '#cbe0e5' },
  { x: 412, l: 90, h: 150, c: '#bcd6dd' },
  { x: 562, l: 70, h: 340, c: '#cbe0e5' },
  { x: 666, l: 90, h: 340, c: '#c3dbe1' },
  { x: 816, l: 70, h: 150, c: '#c3dbe1' },
  { x: 908, l: 90, h: 340, c: '#c3dbe1' },
  { x: 1032, l: 110, h: 290, c: '#bcd6dd' },
  { x: 1164, l: 90, h: 230, c: '#cbe0e5' },
  { x: 1276, l: 70, h: 290, c: '#bcd6dd' },
  { x: 1380, l: 130, h: 340, c: '#c3dbe1' },
  { x: 1570, l: 110, h: 230, c: '#c3dbe1' },
  { x: 1740, l: 110, h: 150, c: '#c3dbe1' },
  { x: 1910, l: 70, h: 290, c: '#c3dbe1' },
  { x: 2014, l: 130, h: 150, c: '#c3dbe1' },
  { x: 2204, l: 70, h: 190, c: '#c3dbe1' },
  { x: 2296, l: 130, h: 290, c: '#bcd6dd' },
  { x: 2460, l: 130, h: 150, c: '#bcd6dd' },
  { x: 2650, l: 90, h: 230, c: '#cbe0e5' },
  { x: 2762, l: 110, h: 230, c: '#c3dbe1' },
  { x: 2906, l: 60, h: 190, c: '#c3dbe1' },
];

/** x, y, demi-largeur, couleur. */
export const TACHES_ROUTE: readonly (readonly [number, number, number, string])[] = [
  [994, 938, 7, '#3f404a'],
  [2493, 920, 15, '#575863'],
  [2500, 802, 12, '#3f404a'],
  [2276, 858, 8, '#3f404a'],
  [2235, 939, 12, '#3f404a'],
  [636, 858, 15, '#575863'],
  [2162, 898, 16, '#575863'],
  [282, 839, 14, '#575863'],
  [1253, 806, 9, '#3f404a'],
  [2456, 898, 16, '#3f404a'],
  [1637, 946, 12, '#575863'],
  [1517, 823, 5, '#575863'],
  [2047, 854, 9, '#3f404a'],
  [1253, 906, 13, '#3f404a'],
  [2371, 888, 13, '#3f404a'],
  [2413, 858, 10, '#575863'],
  [1165, 840, 16, '#3f404a'],
  [2239, 945, 14, '#575863'],
  [884, 945, 9, '#3f404a'],
  [529, 815, 12, '#3f404a'],
  [382, 887, 6, '#3f404a'],
  [637, 804, 9, '#3f404a'],
  [1720, 829, 5, '#575863'],
  [1567, 883, 13, '#3f404a'],
  [2090, 859, 5, '#3f404a'],
  [49, 818, 6, '#575863'],
  [828, 903, 9, '#3f404a'],
  [659, 809, 10, '#3f404a'],
  [1495, 834, 11, '#3f404a'],
  [1905, 932, 11, '#575863'],
  [2096, 868, 11, '#575863'],
  [1253, 910, 9, '#3f404a'],
  [2266, 885, 5, '#3f404a'],
  [2395, 879, 5, '#3f404a'],
  [2433, 833, 5, '#3f404a'],
  [1929, 889, 15, '#3f404a'],
  [2513, 870, 16, '#3f404a'],
  [110, 814, 15, '#575863'],
  [1532, 863, 15, '#3f404a'],
  [1243, 880, 7, '#3f404a'],
  [778, 879, 10, '#3f404a'],
  [1250, 895, 6, '#575863'],
  [2351, 832, 9, '#575863'],
  [1123, 860, 10, '#575863'],
  [1802, 823, 6, '#3f404a'],
  [1387, 856, 12, '#575863'],
];

export const NUAGES = [
  { x: 120, y: 60, echelle: 1 },
  { x: 620, y: 20, echelle: 0.7 },
  { x: 1060, y: 90, echelle: 1.2 },
  { x: 1600, y: 30, echelle: 0.9 },
  { x: 2080, y: 70, echelle: 0.8 },
] as const;

export type Construction =
  | { type: 'palmier'; x: number; h: number; echelle?: number }
  | { type: 'manguier'; x: number; echelle?: number }
  | { type: 'maison'; x: number; mur: string; toit: string }
  | { type: 'immeuble'; x: number; mur: string; etages: number }
  | { type: 'pharmacie' | 'banque' | 'maquis' | 'tour' | 'supermarche' | 'sante' | 'ecole' | 'etal'; x: number };

export const CONSTRUCTIONS: readonly Construction[] = [
  { type: 'palmier', x: 30, h: 86, echelle: 0.9 },
  { type: 'maison', x: 70, mur: '#f0c98c', toit: '#b8452b' },
  { type: 'manguier', x: 285, echelle: 0.95 },
  { type: 'pharmacie', x: 345 },
  { type: 'immeuble', x: 620, mur: '#f7e2b8', etages: 5 },
  { type: 'palmier', x: 812, h: 90 },
  { type: 'banque', x: 856 },
  { type: 'maquis', x: 1130 },
  { type: 'tour', x: 1345 },
  { type: 'supermarche', x: 1540 },
  { type: 'palmier', x: 1862, h: 80, echelle: 0.9 },
  { type: 'maison', x: 1900, mur: '#a9d2d8', toit: '#c4552d' },
  { type: 'sante', x: 2125 },
  { type: 'immeuble', x: 2425, mur: '#e9a88a', etages: 4 },
  { type: 'manguier', x: 2612, echelle: 0.85 },
  { type: 'ecole', x: 2650 },
  { type: 'etal', x: 2885 },
];

const POSITIONS_PANNEAUX = [320, 590, 1100, 1500, 1835, 2395, 2630];

/** Un panneau par ville, dans l'ordre du sélecteur. Abidjan, la dernière, n'en a pas. */
export const PANNEAUX = POSITIONS_PANNEAUX.flatMap((x, i) => {
  const ville = VILLES[i];
  return ville ? [{ x, ville: ville.nom, pharmacies: ville.pharmacies.valeur }] : [];
});

export type Present = Place & { qui: Personnage };

const { ebene, brun, caramel } = PEAU;

/** Ceux qui restent sur place, devant les bâtiments. */
export const SUR_PLACE: readonly Present[] = [
  { x: 1185, y: 758, echelle: 0.9, qui: { type: 'vieux' } },
  { x: 1240, y: 756, echelle: 0.92, versLaGauche: true, qui: { type: 'femme', pagne: '#1d7a4c', motif: '#f5b32a', peau: brun, foulard: '#e4572e', immobile: true } },
  { x: 2868, y: 758, echelle: 0.92, qui: { type: 'femme', pagne: '#e4572e', motif: '#ffe08a', foulard: '#1c4d92', immobile: true } },
  { x: 730, y: 756, echelle: 0.95, versLaGauche: true, qui: { type: 'homme', chemise: '#2563b8', pantalon: '#3a4349', peau: ebene, immobile: true } },
  { x: 2020, y: 760, echelle: 0.95, qui: { type: 'enfant' } },
  { x: 2085, y: 760, echelle: 0.95, versLaGauche: true, qui: { type: 'enfant', fille: true, pas: 0.3, peau: caramel } },
];

/** Le ballon des deux enfants. */
export const BALLON = { x: 2052, y: 756 } as const;

const versLaDroite = (x: number, qui: Personnage): Present => ({ x, y: 768, echelle: 0.95, qui });
const versLaGauche = (x: number, qui: Personnage): Present => ({ x, y: 752, echelle: 0.92, versLaGauche: true, qui });

export const MARCHEURS_DROITE: readonly Present[] = [
  versLaDroite(120, { type: 'homme', pas: 0.1, chemise: '#e4572e', pantalon: '#20384a' }),
  versLaDroite(480, { type: 'femme', pas: 0.3, pagne: '#f5b32a', motif: '#b8350f', charge: true, foulard: '#b8350f' }),
  versLaDroite(760, { type: 'enfant', pas: 0.2, fille: true }),
  versLaDroite(800, { type: 'enfant', pas: 0.5, peau: ebene }),
  versLaDroite(1180, { type: 'vieux', pas: 0.4, peau: caramel }),
  versLaDroite(1560, { type: 'femme', pas: 0.6, pagne: '#2563b8', motif: '#ffffff', peau: ebene, bebe: true, foulard: '#e4572e' }),
  versLaDroite(1960, { type: 'homme', pas: 0.45, chemise: '#ffffff', pantalon: '#7a4a00', peau: caramel }),
  versLaDroite(2010, { type: 'femme', pas: 0.15, pagne: '#e4572e', motif: '#ffe08a', peau: brun }),
  versLaDroite(2440, { type: 'vieille', pas: 0.2 }),
  versLaDroite(2480, { type: 'enfant', pas: 0.35, fille: true, peau: caramel }),
  versLaDroite(2790, { type: 'homme', pas: 0.7, chemise: '#1d7a4c', pantalon: '#3a4349', peau: ebene }),
];

export const MARCHEURS_GAUCHE: readonly Present[] = [
  versLaGauche(260, { type: 'femme', pas: 0.2, pagne: '#1d7a4c', motif: '#ffe08a', peau: brun, charge: true, foulard: '#f5b32a' }),
  versLaGauche(690, { type: 'homme', pas: 0.5, chemise: '#f5b32a', pantalon: '#1c4d92', peau: caramel }),
  versLaGauche(1010, { type: 'vieille', pas: 0.1, peau: brun }),
  versLaGauche(1390, { type: 'enfant', pas: 0.1, peau: caramel }),
  versLaGauche(1425, { type: 'enfant', pas: 0.4, fille: true }),
  versLaGauche(1465, { type: 'femme', pas: 0.55, pagne: '#7b3f8c', motif: '#ffffff', peau: ebene }),
  versLaGauche(1880, { type: 'homme', pas: 0.3, chemise: '#a9d2d8', pantalon: '#2b1a2e' }),
  versLaGauche(2260, { type: 'femme', pas: 0.7, pagne: '#ef7d1a', motif: '#1c4d92', bebe: true, foulard: '#1c4d92' }),
  versLaGauche(2650, { type: 'homme', pas: 0.05, chemise: '#e4572e', pantalon: '#3a4349', peau: ebene }),
];

/** Ceux qui font la queue dans les blocs de statistiques. */
export const FILE_ATTENTE: readonly Personnage[] = [
  { type: 'homme', chemise: '#e4572e', pantalon: '#20384a', immobile: true },
  { type: 'femme', pagne: '#f5b32a', motif: '#b8350f', foulard: '#b8350f', immobile: true },
  { type: 'enfant', fille: true, immobile: true },
  { type: 'vieux', peau: caramel, immobile: true },
  { type: 'homme', chemise: '#2563b8', pantalon: '#3a4349', peau: ebene, immobile: true },
  { type: 'femme', pagne: '#1d7a4c', motif: '#ffe08a', peau: brun, bebe: true, foulard: '#e4572e', immobile: true },
  { type: 'enfant', peau: ebene, immobile: true },
  { type: 'homme', chemise: '#ffffff', pantalon: '#7a4a00', peau: caramel, immobile: true },
  { type: 'vieille', immobile: true },
];

export type Vehicule =
  | { type: 'berline'; depart: number; c: string; taxi?: boolean }
  | { type: 'moto'; depart: number; c: string; conducteur: Motard; passager?: Motard };

/** Voie d'en face : ils passent derrière le gbaka. */
export const EN_FACE: readonly Vehicule[] = [
  { type: 'berline', depart: 1.5, c: '#c8261c' },
  { type: 'berline', depart: 8, c: '#ef7d1a', taxi: true },
  { type: 'berline', depart: 17, c: '#e9edf0' },
  { type: 'moto', depart: 12.5, c: '#2563b8', conducteur: { casque: '#f5b32a', chemise: '#f4f1ea' } },
];

/** Motos qui doublent : elles passent devant le gbaka. */
export const QUI_DOUBLENT = [
  { depart: 5, sol: 948, c: '#e4572e', conducteur: { casque: '#ffffff', chemise: '#1d7a4c' }, passager: { chemise: '#f5b32a', casque: '#2563b8' } },
  { depart: 17, sol: 944, c: '#1d7a4c', conducteur: { casque: '#e4572e', chemise: '#f5b32a' } },
] as const;

/** Durée d'une boucle, en secondes. */
export const DUREES = {
  nuages: 170,
  horizon: 95,
  rue: 30,
  marcheursGauche: 25,
  marcheursDroite: 38,
  route: 21,
  enFace: 24,
  quiDoublent: 26,
} as const;
