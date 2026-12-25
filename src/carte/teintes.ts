import { INSECABLE } from '../contenu/format';
import { nombre } from '../domaines/outils';
import type { Commune } from './abidjan';

/** Une mesure qui colorie les communes. Pour en ajouter une : une ligne ici. */
export interface Mesure {
  id: 'population' | 'densite';
  nom: string;
  unite: string;
  valeur: (c: Commune) => number;
  /** Début de chaque tranche, après la première. */
  seuils: readonly [number, number, number, number];
  sens: string;
  note: string;
}

export const MESURES: readonly Mesure[] = [
  {
    id: 'population',
    nom: 'Population',
    unite: 'habitants',
    valeur: (c) => c.population,
    seuils: [100_000, 250_000, 500_000, 1_000_000],
    sens: "plus c'est foncé, plus il y a de monde",
    note: 'Les habitants de Brofodoumé sont comptés dans Anyama.',
  },
  {
    id: 'densite',
    nom: 'Densité',
    unite: 'habitants par km² de terre',
    valeur: (c) => c.densite,
    seuils: [1000, 5000, 10_000, 20_000],
    sens: "plus c'est foncé, plus les gens vivent serrés",
    note: "La lagune ne compte pas dans la surface : on divise les habitants par les km² de terre.",
  },
];

/** Une seule teinte, du clair au foncé : plus c'est foncé, plus il y a de monde. */
export const TEINTES = ['#dd9cc0', '#c675a3', '#a85086', '#833368', '#5a1a48'] as const;

export const tranche = (m: Mesure, c: Commune): number => m.seuils.filter((s) => m.valeur(c) >= s).length;
export const teinte = (m: Mesure, c: Commune): string => TEINTES[tranche(m, c)]!;

export const nomTranche = ({ seuils }: Mesure, i: number): string =>
  i === 0 ? `Moins de ${nombre(seuils[0])}` : i === seuils.length ? `${nombre(seuils[i - 1]!)} et plus` : `${nombre(seuils[i - 1]!)} à ${nombre(seuils[i]!)}`;

export const valeurCourte = (m: Mesure, c: Commune): string => `${nombre(Math.round(m.valeur(c)))}${m.id === 'densite' ? `${INSECABLE}/${INSECABLE}km²` : ''}`;
