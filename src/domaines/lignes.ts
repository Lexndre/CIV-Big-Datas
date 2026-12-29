/** Les lignes d'Abidjan : les chercher par leurs deux bouts, les nommer, les mettre à plat pour le catalogue. */
import type { LigneNotee, Lignes } from '../data/types';
import type { ChiffreDePage } from './catalogue';
import { normaliser } from './recherche';
import { duree } from './trajets';

export type Sorte = LigneNotee[0];

export const SORTES: readonly { id: Sorte; nom: string }[] = [
  { id: 'bus', nom: 'Bus' },
  { id: 'gbaka', nom: 'Gbaka' },
  { id: 'woro', nom: 'Wôrô-wôrô' },
  { id: 'banalise', nom: 'Taxi banalisé' },
  { id: 'bateau', nom: 'Bateau-bus' },
];

export interface Ligne {
  /** Sa place dans le fichier : elle mène à son tracé. */
  rang: number;
  sorte: Sorte;
  numero: string | null;
  de: string;
  a: string;
  zone: string | null;
  minutes: number | null;
}

export const lireLignes = ({ lignes }: Lignes): Ligne[] => lignes.map(([sorte, numero, de, a, zone, minutes], rang) => ({ rang, sorte, numero, de, a, zone, minutes }));

const nomDeSorte = (sorte: Sorte) => SORTES.find((s) => s.id === sorte)!.nom;

/** « Bus 06 », ou « Gbaka » quand la ligne n'a pas de numéro. */
export const nomDeLigne = (l: Ligne) => (l.numero ? `${nomDeSorte(l.sorte)} ${l.numero}` : nomDeSorte(l.sorte));

/** Chaque mot écrit doit être dans un des deux bouts, le numéro ou la commune de la ligne. */
export function chercherLigne(lignes: readonly Ligne[], sorte: Sorte, demande: string): Ligne[] {
  const mots = normaliser(demande).split(' ').filter(Boolean);
  return lignes.filter((l) => {
    if (l.sorte !== sorte) return false;
    const texte = ` ${normaliser([l.numero, l.de, l.a, l.zone].join(' '))}`;
    return mots.every((m) => texte.includes(` ${m}`));
  });
}

export const listeLignes = (fichier: Lignes): ChiffreDePage[] =>
  lireLignes(fichier).flatMap((l): ChiffreDePage[] =>
    l.minutes === null
      ? []
      : [
          {
            id: `${l.sorte}-${l.rang}`,
            nom: `${nomDeLigne(l)}, ${l.de} – ${l.a}`,
            valeur: duree(l.minutes),
            detail: "durée d'un bout à l'autre, notée par un volontaire",
            mots: 'ligne trajet transport gare',
            sorte: 'Petite donnée',
            date: fichier.debut,
            lien: `?sorte=${l.sorte}&ligne=${l.rang}#chercher`,
            preuve: fichier,
          },
        ],
  );
