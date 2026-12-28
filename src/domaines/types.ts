import type { ReactNode } from 'react';
import type { NomDessin } from './dessins';

/** D'où vient un nombre. Obligatoire : une donnée sans source connue met `null`, et le site écrit « n.d. ». */
export interface Origine {
  source: string | null;
  /** Année, mois ou jour (AAAA, AAAA-MM, AAAA-MM-JJ). */
  date: string | null;
}

/** Une donnée qui tient en un nombre et une phrase. */
export interface Fait extends Origine {
  /** Sert d'ancre dans la page : lettres, chiffres et tirets. */
  id: string;
  valeur: string;
  texte: string;
}

/** Rang dans la palette des graphiques, de 1 à 5. Une même chose garde toujours la même couleur. */
export type Serie = 1 | 2 | 3 | 4 | 5;

export interface Part {
  nom: string;
  valeur: number;
  serie: Serie;
}

export type Forme =
  | {
      type: 'barres';
      /** Noms des séries, si une barre en empile plusieurs. */
      legende?: readonly { nom: string; serie: Serie }[];
      /** Valeur d'une barre pleine. Par défaut, la plus longue. */
      max?: number;
      lignes: readonly { nom: string; parts: readonly { valeur: number; serie: Serie }[]; libelle: string; detail?: string }[];
    }
  | { type: 'camembert'; cercles: readonly { titre: string; parts: readonly Part[] }[] }
  | { type: 'histogramme'; valeurs: readonly number[]; pas: number; unite: string; quoi: string; axe: string }
  | { type: 'colonnes'; points: readonly { nom: string; valeur: number | null }[]; max?: number; unite?: string };

export interface Statistique extends Origine {
  id: string;
  dessin: NomDessin;
  titre: string;
  unite: string;
  forme: Forme;
  /** L'interprétation, un paragraphe par entrée. */
  lecture: readonly string[];
  limite?: string;
}

/** Une ligne de liste, déjà prête à afficher. */
export interface Cellule {
  texte: string;
  sous?: string | null;
  /** Numéro à appeler. */
  telephone?: boolean;
  nombre?: boolean;
  fiabilite?: boolean;
  /** Adresse à ouvrir. */
  lien?: string;
  /** Un chiffre fabriqué par nous. */
  marque?: 'calcul' | 'releve';
}

export type Enregistrement = Record<string, unknown>;

export interface Liste {
  id: string;
  nom: string;
  /** Aide dans le champ de recherche. */
  exemple: string;
  /** Nom du fichier téléchargé. */
  fichier: string;
  lignes: readonly Enregistrement[];
  /** Champs fouillés par la recherche. */
  recherche: readonly string[];
  filtres: readonly { nom: string; champ: string }[];
  colonnes: readonly { nom: string; cellule: (ligne: Enregistrement) => Cellule }[];
}

export interface Contenu {
  chiffres: readonly Fait[];
  statistiques: readonly Statistique[];
  petites: readonly Fait[];
  listes: readonly Liste[];
}

export interface Definition {
  question: string;
  accroche: string;
  /** Bâtiments et passants, posés sur le trottoir. */
  illustration: ReactNode;
  construire: () => Promise<Contenu>;
  methode: readonly string[];
  sources: readonly { nom: string; adresse: string; quoi: string }[];
}
