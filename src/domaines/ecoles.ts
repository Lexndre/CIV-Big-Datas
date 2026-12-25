/** Les écoles, les élèves et les enseignants : une liste à plat, et de quoi comparer les régions. */
import { INSECABLE } from '../contenu/format';
import type { Ecoles, EcolesAnnee, EcolesRegion } from '../data/types';
import type { ChiffreDePage } from './catalogue';
import { taux } from './education';
import { nombre } from './outils';

export const NIVEAUX = [
  { id: 'maternelle', nom: 'Maternelle', classes: 'Avant le CP1', mots: 'préscolaire petite section' },
  { id: 'primaire', nom: 'Primaire', classes: 'Du CP1 au CM2', mots: 'cp1 cm2' },
  { id: 'secondaire', nom: 'Collège et lycée', classes: 'De la 6e à la terminale', mots: 'secondaire établissements professeurs' },
] as const;

/** Les brochures donnent le nombre de classes de ces deux niveaux, région par région. */
export type NiveauCompare = 'primaire' | 'secondaire';

export const elevesParClasse = (region: EcolesRegion, niveau: NiveauCompare): number => (niveau === 'primaire' ? region.primaire.par_classe : Math.round(region.secondaire.eleves / region.secondaire.classes));

/** Des classes les plus remplies aux moins remplies. */
export const classerRegions = ({ regions }: Ecoles, niveau: NiveauCompare) => regions.liste.toSorted((a, b) => elevesParClasse(b, niveau) - elevesParClasse(a, niveau) || a.nom.localeCompare(b.nom, 'fr'));

/** « 2024-2025 » : une année scolaire porte deux années. */
export const anneeScolaire = (rentree: number) => `${rentree}-${rentree + 1}`;

const ecolesDe = (id: (typeof NIVEAUX)[number]['id']) => (id === 'secondaire' ? 'établissements' : 'écoles');

export function listeEcoles(ecoles: Ecoles): ChiffreDePage[] {
  const { annees, classes, regions, batiments, lire } = ecoles;
  const derniere = annees.liste.at(-1)!.annee;
  const date = String(derniere + 1);
  const parAnnee = (a: EcolesAnnee) =>
    NIVEAUX.map(({ id, nom, mots }): ChiffreDePage => {
      const n = a[id];
      return {
        id: `eleves-${id}-${a.annee}`,
        nom: `Élèves, ${nom.toLowerCase()}, ${anneeScolaire(a.annee)}`,
        valeur: nombre(n.eleves),
        detail: `dans le pays, ${n.ecoles === null ? '' : `${nombre(n.ecoles)} ${ecolesDe(id)}, `}${nombre(n.enseignants)} enseignants`,
        mots: `${mots} écoles enseignants maîtres`,
        lien: `?rentree=${a.annee}#rentree`,
        sorte: a.annee === derniere ? 'Chiffre clé' : 'Point de graphique',
        date: String(a.annee + 1),
        preuve: annees,
      };
    });
  return [
    ...annees.liste.toReversed().flatMap(parAnnee),
    ...lire.liste.toReversed().map((l): ChiffreDePage => ({
      id: `lire-${l.annee}`,
      nom: `Savent lire et écrire en ${l.annee}`,
      valeur: taux(l.ensemble),
      detail: `des plus de 15${INSECABLE}ans, ${taux(l.femmes)} des femmes et ${taux(l.hommes)} des hommes`,
      mots: 'alphabétisation analphabètes',
      lien: '#lire',
      sorte: 'Petite donnée',
      date: String(l.annee),
      preuve: lire,
    })),
    { id: 'centres-alphabetisation', nom: "Centres d'alphabétisation", valeur: nombre(lire.centres), detail: `dans le pays, ${nombre(lire.apprenants)} personnes y apprennent`, mots: 'lire écrire adultes', lien: '#lire', sorte: 'Petite donnée', date, preuve: lire },
    ...classes.liste.map((c): ChiffreDePage => ({ id: `classe-${c.nom}`, nom: `Élèves en classe de ${c.nom}`, valeur: nombre(c.eleves), detail: `dans le pays, en ${anneeScolaire(derniere)}`, mots: 'niveau', lien: '#classes', sorte: 'Petite donnée', date, preuve: classes })),
    ...batiments.liste.map((b): ChiffreDePage => ({ id: `ecoles-${b.nom}`, nom: `Écoles primaires avec ${b.nom[0]!.toLowerCase()}${b.nom.slice(1)}`, valeur: taux(b.ensemble), detail: `des écoles primaires, ${taux(b.village)} au village et ${taux(b.ville)} en ville`, mots: 'latrines eau électricité', lien: '#batiments', sorte: 'Petite donnée', date, preuve: batiments })),
    ...regions.liste.flatMap((r) =>
      NIVEAUX.map(({ id, nom, mots }): ChiffreDePage => ({
        id: `eleves-${id}-region-${r.id}`,
        nom: `Élèves, ${nom.toLowerCase()}, région ${r.nom}`,
        valeur: nombre(r[id].eleves),
        detail: `${nombre(r[id].ecoles)} ${ecolesDe(id)}, en ${anneeScolaire(derniere)}`,
        mots: `${mots} écoles`,
        lien: `?region=${r.id}#region`,
        sorte: 'Petite donnée',
        date,
        preuve: regions,
      })),
    ),
  ];
}
