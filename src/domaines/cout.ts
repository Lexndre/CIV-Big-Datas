/** Le coût de la vie de tous les jours. D'abord : manger dehors. */
import { INSECABLE } from '../contenu/format';
import type { BudgetDuMois, CoutDeLaVie, FicheDeReleve, PrixMarche, PrixOfficiels, PrixPublie } from '../data/types';
import { preuveDuCalcul } from './calculs';
import type { ChiffreDePage } from './catalogue';
import { arrondir } from './economie';
import type { PrixANous } from './nos-prix';
import { aCommune, francs, nombre } from './outils';
import { CHEMIN_FICHE } from './registre';
import { marmite } from './smig';
import { duree, gainParHeure, heuresDuMois } from './temps';

export interface BasesDuCout {
  cout: CoutDeLaVie;
  budget: BudgetDuMois;
  prix: PrixOfficiels;
  marche: PrixMarche;
}

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
/** « 2022-01 » ou « 2021-12-22 » : « janvier 2022 ». */
export const moisEnClair = (date: string): string => `${MOIS[Number(date.slice(5, 7)) - 1]} ${date.slice(0, 4)}`;

/** « environ 1 000 F », « 300 à 350 F ». */
export function montantPublie({ montant: [bas, haut], environ }: Pick<PrixPublie, 'montant' | 'environ'>): string {
  const somme = bas === haut ? francs(bas) : `${nombre(bas)}${INSECABLE}à${INSECABLE}${francs(haut)}`;
  return environ ? `environ${INSECABLE}${somme}` : somme;
}

export interface Plat {
  id: string;
  nom: string;
  precision: string;
  /** Le dernier prix lu ailleurs. null : nous n'en avons pas trouvé. */
  publie: PrixPublie | null;
  /** Nos prix à nous, un par commune. */
  anous: PrixANous[];
  /** La fiche, déjà réglée sur ce plat. */
  lien: string;
}

export const FAMILLE_DEHORS = 'Manger dehors';

export const plats = ({ publies }: CoutDeLaVie, { produits }: Pick<FicheDeReleve, 'produits'>, anous: readonly PrixANous[]): Plat[] =>
  produits
    .filter((p) => p.famille === FAMILLE_DEHORS)
    .map((p) => ({
      id: p.id,
      nom: p.nom,
      precision: p.precision,
      publie: publies.filter((x) => x.produit === p.id).toSorted((a, b) => b.debut.localeCompare(a.debut))[0] ?? null,
      anous: anous.filter((x) => x.produit.id === p.id),
      lien: `${CHEMIN_FICHE}?produit=${p.id}`,
    }));

/** Toute la nourriture d'une personne pendant un jour, cuisinée à la maison, aux prix d'Abidjan. Sans le gaz. */
export const jourALaMaison = (bases: Pick<BasesDuCout, 'budget' | 'marche'>): number => (marmite(bases).reduce((t, a) => t + a.cout, 0) * 12) / 365;

/** Un plat acheté `fois` fois par jour, `jours` jours par mois. */
export function repas({ budget, prix }: Pick<BasesDuCout, 'budget' | 'prix'>, montant: number, fois: number, jours: number) {
  const mois = montant * fois * jours;
  return { mois, an: mois * 12, part: (mois / prix.smig.montant) * 100, heures: mois / gainParHeure(prix.smig.montant, budget.duree.semaine) };
}

/** « 2 h 19 » de travail au SMIG pour ce montant. */
export const enTravail = ({ budget, prix }: Pick<BasesDuCout, 'budget' | 'prix'>, montant: number): string =>
  duree(montant / gainParHeure(prix.smig.montant, budget.duree.semaine), heuresDuMois(budget.duree.semaine));

export const preuveDuRepas = ({ cout, budget, prix, marche }: BasesDuCout) =>
  preuveDuCalcul(cout.publies[0]!, prix.smig, budget.duree, budget.aliments, marche.bulletin, marche.pain, marche.huile_raffinee);

export function listeCout(bases: BasesDuCout): ChiffreDePage[] {
  const { cout } = bases;
  const { poisson, universite: u } = cout;
  const garba = cout.publies[0]!;
  const mots = 'prix manger dehors repas plat';
  const thon = { mots: `${mots} thon poisson garba kilo`, lien: '#poisson', preuve: poisson } as const;
  return [
    ...cout.publies.map((p): ChiffreDePage => ({ id: p.id, nom: `Garba, ${moisEnClair(p.debut)}`, valeur: montantPublie(p), detail: `${p.quoi}, ${aCommune(p.lieu)}, selon la presse`, mots: `${mots} attiéké thon garbadrome presse`, lien: '#garba', sorte: 'Estimation', date: p.debut, preuve: p })),
    { id: 'garba-travail', nom: 'Un garba, en temps de travail', valeur: enTravail(bases, garba.montant[0]), detail: `au SMIG, pour ${montantPublie(garba)}`, mots: `${mots} smig heures minutes`, lien: '#mois', sorte: 'Notre calcul', date: garba.debut, preuve: preuveDuCalcul(garba, bases.prix.smig, bases.budget.duree) },
    { ...thon, id: 'thon-plafond', nom: 'Thon du garba, le plafond à Abidjan', valeur: francs(poisson.plafond), detail: `le kilo, décidé en ${moisEnClair(poisson.debut)}, à confirmer`, sorte: 'Tarif officiel', date: poisson.debut },
    { ...thon, id: 'thon-vendu', nom: 'Thon du garba, vraiment payé', valeur: francs(poisson.vendu), detail: `le kilo, en ${moisEnClair(poisson.vendu_le)}, selon la presse`, sorte: 'Estimation', date: poisson.vendu_le },
    { id: 'repas-universite', nom: 'Un repas au restaurant universitaire', valeur: francs(u.repas), detail: `${aCommune(u.lieu)}, avec la carte d'étudiant`, mots: `${mots} étudiant université crou cantine resto u ticket`, lien: '#universite', sorte: 'Tarif officiel', date: u.debut, preuve: u },
    { id: 'jour-maison', nom: "Une journée de nourriture à la maison", valeur: francs(arrondir(jourALaMaison(bases))), detail: "par personne, aux prix du marché d'Abidjan, sans le gaz", mots: `${mots} cuisiner marmite`, lien: '#mois', sorte: 'Notre calcul', date: bases.marche.bulletin.debut, preuve: preuveDuCalcul(bases.budget.aliments, bases.marche.bulletin, bases.marche.pain, bases.marche.huile_raffinee) },
  ];
}
