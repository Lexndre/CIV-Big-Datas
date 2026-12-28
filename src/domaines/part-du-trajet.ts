/** La part du salaire et de la journée qui part dans les trajets. */
import { INSECABLE } from '../contenu/format';
import type { BudgetDuMois, PreuvePrix, PrixOfficiels, TempsDeTrajet, Transport, Travail } from '../data/types';
import { preuveDuCalcul } from './calculs';
import type { ChiffreDePage } from './catalogue';
import { enPart, francs } from './outils';
import { JOURS_DE_TRAVAIL } from './smig';
import { gainParHeure } from './temps';
import { duree } from './trajets';

export interface BasesDeLaPart {
  transport: Transport;
  budget: BudgetDuMois;
  prix: Pick<PrixOfficiels, 'smig'>;
  travail: Pick<Travail, 'salaires'>;
  temps: TempsDeTrajet;
}

export interface MonTrajet {
  /** Par mois, en francs. */
  salaire: number;
  /** En francs. */
  allerRetour: number;
  /** Un seul trajet. */
  minutes: number;
  jours: number;
}

/** L'argent du mois, puis les minutes d'une journée de travail : sur la route, et à travailler pour payer la route. */
export function partDuTrajet({ salaire, allerRetour, minutes, jours }: MonTrajet, { semaine, jour }: Pick<BudgetDuMois['duree'], 'semaine' | 'jour'>) {
  const mois = allerRetour * jours;
  const route = minutes * 2;
  const travail = salaire ? (allerRetour / gainParHeure(salaire, semaine)) * 60 : 0;
  const dehors = jour * 60 + route;
  return { mois, part: salaire ? (mois / salaire) * 100 : null, route, travail, dehors, partDuTemps: (route / dehors) * 100 };
}

export interface FaconDAller {
  id: string;
  nom: string;
  detail: string;
  /** Par mois, en francs. */
  mois: number;
  preuve: PreuvePrix;
}

/** Des trajets dont nous avons le prix, sur un mois de travail, du moins cher au plus cher. */
export function facons({ tickets, abonnements, gbaka, communal, taxis_cocody: taxis }: Transport): FaconDAller[] {
  const ticket = (id: string) => tickets.lignes.find((l) => l.id === id)!.montant;
  const auMois = (id: string, nom: string, aller: number, quoi: string, preuve: PreuvePrix): FaconDAller => ({ id, nom, detail: `${quoi}, ${francs(aller)}`, mois: aller * 2 * JOURS_DE_TRAVAIL, preuve });
  const bout = gbaka.trajets.toSorted((a, b) => b.montant - a.montant)[0]!;
  const [depart] = taxis.departs;
  const loin = depart!.prix.at(-1)!;
  return [
    auMois('bus', 'Le bus', ticket('monbus'), 'un ticket Monbus', tickets),
    auMois('wibus', 'Le Wibus', ticket('wibus'), 'un ticket', tickets),
    auMois('express', 'Le bus Express', ticket('express'), 'un ticket', tickets),
    auMois('taxi-bus', 'Un taxi communal, puis un bus', communal.montant + ticket('monbus'), 'deux véhicules', preuveDuCalcul(communal, tickets)),
    auMois('gbaka', 'Le gbaka', bout.montant, `${gbaka.depart} – ${bout.arrivee}`, gbaka),
    auMois('taxi-cocody', `Le taxi à ${taxis.commune}`, loin.montant, `${depart!.nom} – ${loin.vers[0]}`, taxis),
    { id: 'abonnement', nom: "L'abonnement de bus", detail: 'la formule Privé', mois: abonnements.formules.find((f) => f.id === 'prive')!.montant, preuve: abonnements },
  ].toSorted((a, b) => a.mois - b.mois);
}

export const SALAIRES = [
  { id: 'smig', nom: 'Au SMIG' },
  { id: 'etat', nom: "Agent de l'État" },
] as const;
export type Salaire = (typeof SALAIRES)[number]['id'];
export const salaireDe = ({ prix, travail }: Pick<BasesDeLaPart, 'prix' | 'travail'>, id: Salaire): number => (id === 'smig' ? prix.smig.montant : travail.salaires.median);

/** L'aller simple le plus cher que la prime de transport d'Abidjan paie en entier. */
export const allerQueLaPrimePaie = ({ prime }: BudgetDuMois): number => prime.abidjan / (2 * JOURS_DE_TRAVAIL);

export const preuveDeLaPart = ({ prix, budget, transport, temps }: BasesDeLaPart) => preuveDuCalcul(prix.smig, budget.duree, transport.tickets, temps.menages);
export const preuveDesFacons = ({ transport, prix, travail, budget }: BasesDeLaPart) => preuveDuCalcul(prix.smig, travail.salaires, budget.prime, ...facons(transport).map((f) => f.preuve));

export function listePart(bases: BasesDeLaPart): ChiffreDePage[] {
  const { prix, budget, transport, temps } = bases;
  const { part_du_budget: publie } = temps;
  const mots = 'part salaire budget transport trajet smig revenu journée temps cher coût';
  const cité = (id: string, nom: string, valeur: string, detail: string): ChiffreDePage => ({ id: `part-${id}`, nom, valeur, detail, mots, lien: '#selon-le-trajet', sorte: 'Petite donnée', date: publie.debut, preuve: publie });
  const bus = transport.tickets.lignes.find((l) => l.id === 'monbus')!.montant;
  const jour = partDuTrajet({ salaire: prix.smig.montant, allerRetour: bus * 2, minutes: temps.menages.trajet, jours: JOURS_DE_TRAVAIL }, budget.duree);
  const calcul = { sorte: 'Notre calcul', mots } as const;
  return [
    cité('moyenne', "Le transport dans les dépenses d'une famille d'Abidjan", enPart(publie.moyenne), 'des dépenses, en moyenne'),
    cité('modestes', "Le transport chez les familles les plus modestes d'Abidjan", enPart(publie.modestes), 'des dépenses, pour les 20 % de familles qui gagnent le moins'),
    cité('jour', "Le transport d'une famille d'Abidjan en un jour", francs(publie.par_jour), 'par jour ouvrable, en moyenne'),
    ...facons(transport).map((f): ChiffreDePage => ({ ...calcul, id: `part-smig-${f.id}`, nom: `${f.nom}, en part du SMIG`, valeur: enPart((f.mois / prix.smig.montant) * 100), detail: `${f.detail} : ${francs(f.mois)} par mois, pour un aller-retour pendant ${JOURS_DE_TRAVAIL} jours`, lien: '#selon-le-trajet', date: f.preuve.debut, preuve: preuveDuCalcul(prix.smig, f.preuve) })),
    { ...calcul, id: 'part-journee', nom: 'La journée qui part dans le trajet, au SMIG et en bus', valeur: duree(jour.route + jour.travail), detail: `${duree(jour.route)} sur la route et ${duree(jour.travail)} de travail pour payer les tickets, pour ${budget.duree.jour}${INSECABLE}heures de travail`, lien: '#part', date: temps.menages.debut, preuve: preuveDeLaPart(bases) },
  ];
}
