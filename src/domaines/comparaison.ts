import { decroissant, nombre } from './outils';
import type { Statistique } from './types';

/** Un chiffre d'un lieu, comparé à ses voisins : communes d'Abidjan ou régions du pays. */
export interface Ligne {
  id: string;
  nom: string;
  valeur: string;
  /** Le rang du lieu, ou rien si la valeur est inventée ou inconnue. */
  detail: string | null;
  fictif: boolean;
  graphique: Statistique;
}

export interface Theme {
  id: string;
  nom: string;
  dessin: Statistique['dessin'];
  lignes: Ligne[];
  /** La page du site qui en dit plus. */
  suite?: { texte: string; lien: string };
}

/** Un chiffre qu'on sait lire pour chaque lieu d'une même sorte. */
export interface MesureDe<L> {
  id: string;
  nom: string;
  unite: string;
  valeur: (lieu: L) => number | null;
  ecrire: (n: number) => string;
  /** On compte des choses : on peut dire combien d'habitants il y a pour une. */
  compte?: boolean;
  limite?: string;
  source: string;
  date: string | null;
}

export interface ThemeMesure<L> {
  id: string;
  nom: string;
  dessin: Statistique['dessin'];
  mesures: MesureDe<L>[];
}

/** Une barre par lieu, celle de la page dans une autre couleur. */
export const barres = (ici: string, autres: string, lignes: readonly { nom: string; valeur: number }[], ecrire: (n: number) => string = nombre): Statistique['forme'] => ({
  type: 'barres',
  legende: [{ nom: ici, serie: 2 }, { nom: autres, serie: 1 }],
  lignes: [...lignes].sort(decroissant((l) => l.valeur)).map((l) => ({ nom: l.nom, parts: [{ valeur: l.valeur, serie: l.nom === ici ? 2 : 1 }], libelle: ecrire(l.valeur) })),
});
