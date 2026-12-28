/** Un mois au SMIG à Abidjan : la paie, les charges, la nourriture, puis ce qui reste. */
import { INSECABLE } from '../contenu/format';
import type { Aliment, BudgetDuMois, CommuneALouer, Logement, PrixMarche, PrixOfficiels, Transport } from '../data/types';
import { preuveDuCalcul } from './calculs';
import type { ChiffreDePage } from './catalogue';
import { arrondir } from './economie';
import { VILLE_PAR_DEFAUT } from './marche';
import { francs } from './outils';
import { factureEau, factureElectricite } from './prix';

export interface BasesDuMois {
  budget: BudgetDuMois;
  prix: PrixOfficiels;
  marche: PrixMarche;
  transport: Transport;
  logement: Logement;
}

export const CONTRATS = [
  { id: 'prime', nom: 'Déclaré, avec la prime' },
  { id: 'declare', nom: 'Déclaré, sans la prime' },
  { id: 'aucun', nom: 'Non déclaré' },
] as const;
export type Contrat = (typeof CONTRATS)[number]['id'];

export const TRAJETS = [
  { id: 'ticket', nom: 'Au ticket de bus' },
  { id: 'abonnement', nom: "À l'abonnement de bus" },
  { id: 'pied', nom: 'À pied' },
] as const;
export type Trajet = (typeof TRAJETS)[number]['id'];

export const JOURS_DE_TRAVAIL = 22;
const TRAJETS_PAR_JOUR = 2;

export interface Foyer {
  personnes: number;
  /** Combien gagnent le SMIG. */
  salaires: number;
  contrat: Contrat;
  trajet: Trajet;
  loyer: number;
  /** Par mois. */
  kwh: number;
  m3: number;
  /** Bouteilles de 6 kg. */
  gaz: number;
  /** Par aliment et par personne ; sinon, la quantité du fichier. */
  quantites: Readonly<Record<string, number>>;
}

/** Des quantités de départ : ce sont nos exemples, chacun met les siennes. */
export const habitudes = (personnes: number) => ({ kwh: 40 + 10 * personnes, m3: 1.5 * personnes, gaz: Math.ceil(personnes / 3) });

/** Ce que tous les salaires du foyer rapportent, ligne par ligne. */
export function paie({ budget: { paie: p, prime }, prix }: BasesDuMois, { personnes, salaires, contrat }: Pick<Foyer, 'personnes' | 'salaires' | 'contrat'>) {
  const brut = prix.smig.montant * salaires;
  const declare = contrat !== 'aucun';
  const couverts = Math.min(personnes, p.couverts * salaires);
  const retraite = declare ? (brut * p.retraite) / 100 : 0;
  const cmu = declare ? couverts * p.cmu + (personnes - couverts) * p.cmu_entiere : 0;
  const recu = contrat === 'prime' ? prime.abidjan * salaires : 0;
  return { brut, retraite, cmu, prime: recu, net: brut - retraite - cmu + recu };
}

/** Le prix d'un kilo, d'un litre ou d'une baguette à Abidjan, au prix moyen du bulletin. */
export function prixAliment({ marche }: Pick<BasesDuMois, 'marche'>, { prix }: Pick<Aliment, 'prix'>): number {
  if (prix === 'pain') return marche.pain.baguettes.at(-1)!.montant;
  if (prix === 'huile') {
    const litre = marche.huile_raffinee.bouteilles.find((b) => b.litres === 0.9)!;
    return litre.montant / litre.litres;
  }
  return marche.bulletin.produits.find((p) => p.id === prix)!.prix[VILLE_PAR_DEFAUT]![2];
}

/** Ce que coûte la nourriture d'une personne pour un mois, aliment par aliment. */
export const marmite = (bases: Pick<BasesDuMois, 'marche' | 'budget'>, quantites: Foyer['quantites'] = {}) =>
  bases.budget.aliments.liste.map((a) => {
    const quantite = quantites[a.id] ?? a.quantite;
    return { ...a, quantite, cout: quantite * prixAliment(bases, a) };
  });

const totalDe = (liste: readonly { cout: number }[]) => liste.reduce((t, l) => t + l.cout, 0);

export function courant({ electricite }: PrixOfficiels, kwh: number, ou: 'abidjan' | 'ailleurs' = 'abidjan') {
  if (!kwh) return 0;
  const social = electricite.compteurs.find((c) => c.id === 'social')!;
  // La facture couvre deux mois. Au-dessus du plafond, on perd le tarif social.
  const compteur = kwh * 2 > social.plafond! ? electricite.compteurs.find((c) => c.id === 'general-5')! : social;
  return factureElectricite(compteur, kwh * 2, electricite.ordures[ou]).total / 2;
}

export function depenses(bases: BasesDuMois, foyer: Foyer) {
  const { prix, transport } = bases;
  const ticket = transport.tickets.lignes.find((l) => l.id === 'monbus')!.montant;
  const abonnement = transport.abonnements.formules.find((f) => f.id === 'prive')!.montant;
  const parSalaire = { ticket: ticket * TRAJETS_PAR_JOUR * JOURS_DE_TRAVAIL, abonnement, pied: 0 }[foyer.trajet];
  return [
    { id: 'loyer', nom: 'Loyer', cout: foyer.loyer },
    { id: 'nourriture', nom: 'Nourriture', cout: totalDe(marmite(bases, foyer.quantites)) * foyer.personnes },
    { id: 'transport', nom: 'Aller au travail', cout: parSalaire * foyer.salaires },
    { id: 'courant', nom: 'Courant', cout: courant(prix, foyer.kwh) },
    { id: 'gaz', nom: 'Gaz', cout: prix.gaz.bouteilles.find((b) => b.kilos === 6)!.montant * foyer.gaz },
    { id: 'eau', nom: 'Eau', cout: foyer.m3 ? factureEau(prix.eau, foyer.m3 * 3).eau / 3 : 0 },
  ];
}

export function mois(bases: BasesDuMois, foyer: Foyer) {
  const lignes = depenses(bases, foyer);
  const { net } = paie(bases, foyer);
  const total = totalDe(lignes);
  return { net, lignes, total, reste: net - total };
}

const SALAIRES_MAX = 20;
/** Combien de SMIG pour que ce foyer ne manque de rien dans cette liste. null au-delà de vingt. */
export function salairesQuIlFaut(bases: BasesDuMois, foyer: Foyer): number | null {
  for (let salaires = 1; salaires <= SALAIRES_MAX; salaires++) if (mois(bases, { ...foyer, salaires }).reste >= 0) return salaires;
  return null;
}

export type Taille = 'studio' | 'deux' | 'trois';
/** Ce qui reste au même foyer dans chaque commune, au loyer le plus bas trouvé. */
export const parCommune = (bases: BasesDuMois, foyer: Foyer, taille: Taille) =>
  bases.logement.loyers.communes
    .map((c) => ({ id: c.id, nom: c.nom, loyer: c[taille][0], reste: mois(bases, { ...foyer, loyer: c[taille][0] }).reste }))
    .sort((a, b) => b.reste - a.reste || a.nom.localeCompare(b.nom, 'fr'));

export const moinsCher = (communes: readonly CommuneALouer[], taille: Taille): CommuneALouer => communes.toSorted((a, b) => a[taille][0] - b[taille][0])[0]!;

export const preuveDeLaPaie = ({ budget, prix }: BasesDuMois) => preuveDuCalcul(prix.smig, budget.paie, budget.prime);
export const preuveDeLaMarmite = ({ budget, marche }: BasesDuMois) => preuveDuCalcul(budget.aliments, marche.bulletin, marche.pain, marche.huile_raffinee);
export const preuveDuMois = (b: BasesDuMois) => preuveDuCalcul(preuveDeLaPaie(b), preuveDeLaMarmite(b), b.logement.loyers, b.transport.tickets, b.transport.abonnements, b.prix.electricite, b.prix.eau, b.prix.gaz);

/** Trois foyers tout prêts, chacun avec un seul SMIG. */
export const FOYERS = [
  { id: 'seul', nom: 'Une personne seule', personnes: 1, taille: 'studio' },
  { id: 'couple', nom: 'Un couple', personnes: 2, taille: 'studio' },
  { id: 'famille', nom: 'Une famille de 5', personnes: 5, taille: 'deux' },
] as const satisfies readonly { id: string; nom: string; personnes: number; taille: Taille }[];

export const personneSeule = (loyer: number): Foyer => ({ personnes: 1, salaires: 1, contrat: 'prime', trajet: 'ticket', loyer, ...habitudes(1), quantites: {} });

export function listeSmig(bases: BasesDuMois): ChiffreDePage[] {
  const { prix, budget, marche } = bases;
  const commun = { sorte: 'Notre calcul', mots: 'smig smic salaire minimum vivre budget mois charges reste', date: marche.bulletin.fin } as const;
  const seul = paie(bases, personneSeule(0));
  const pour = "pour une personne seule, à Abidjan, une fois payés le loyer d'un studio, la nourriture, le bus, le courant, le gaz et l'eau";
  const famille = FOYERS.at(-1)!;
  const [ici] = parCommune(bases, { ...personneSeule(0), personnes: famille.personnes, ...habitudes(famille.personnes) }, famille.taille);
  const solde = (reste: number) => (reste < 0 ? `il manque${INSECABLE}${francs(arrondir(-reste))}` : francs(arrondir(reste)));
  return [
    { ...commun, id: 'smig-net', nom: 'SMIG net à Abidjan', valeur: francs(Math.round(seul.net)), detail: `reçus par mois, avec ${francs(budget.prime.abidjan)} de prime de transport`, mots: `${commun.mots} prime de transport paie reçu`, lien: '#paie', date: prix.smig.debut, preuve: preuveDeLaPaie(bases) },
    { ...commun, id: 'smig-retenues', nom: 'Retenu sur un SMIG', valeur: francs(Math.round(seul.retraite + seul.cmu)), detail: "par mois, pour la retraite et l'assurance maladie", mots: `${commun.mots} cnps cmu cotisation paie`, lien: '#paie', date: prix.smig.debut, preuve: preuveDuCalcul(prix.smig, budget.paie) },
    { ...commun, id: 'marmite', nom: 'Nourriture du mois', valeur: francs(arrondir(totalDe(marmite(bases)))), detail: 'pour une personne, cuisinée à la maison, aux prix du marché à Abidjan', mots: `${commun.mots} manger courses panier`, lien: '#marmite', preuve: preuveDeLaMarmite(bases) },
    ...parCommune(bases, personneSeule(0), 'studio').map((c): ChiffreDePage => ({ ...commun, id: `reste-${c.id}`, nom: `Ce qui reste d'un SMIG ${c.nom === 'Plateau' ? 'au' : 'à'} ${c.nom}`, valeur: solde(c.reste), detail: pour, lien: '#smig', preuve: preuveDuMois(bases) })),
    { ...commun, id: 'reste-famille', nom: `Famille de 5 avec un seul SMIG à ${ici!.nom}`, valeur: solde(ici!.reste), detail: "à la fin du mois, une fois payés le loyer de deux pièces, la nourriture, le bus, le courant, le gaz et l'eau", mots: `${commun.mots} enfants foyer`, lien: '#smig', preuve: preuveDuMois(bases) },
  ];
}
