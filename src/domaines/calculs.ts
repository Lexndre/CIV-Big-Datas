/** Les chiffres du pays, ramenés à une personne et à un jour. Aucun fichier de données ici : tout se refait à partir des autres. */
import { INSECABLE } from '../contenu/format';
import type { Economie, EconomieAnnee, PreuvePrix, PrixOfficiels, Travail } from '../data/types';
import type { ChiffreDePage } from './catalogue';
import { arrondir } from './economie';
import { francs, nombre } from './outils';

/** Ce qu'il faut pour refaire les calculs. */
export interface Bases {
  economie: Economie;
  travail: Travail;
  smig: PrixOfficiels['smig'];
}

const JOURS = 365;
export const SECONDES = JOURS * 24 * 3600;

/** Les mots de la page, avec une phrase de tous les jours. */
export const MOTS = [
  { id: 'mot-notre-calcul', nom: 'Notre calcul', texte: "Un chiffre que personne ne publie : nous l'obtenons à partir de chiffres publiés. La ligne qui suit dit lesquels, et comment." },
  { id: 'mot-pib-par-jour', nom: 'PIB par jour', texte: "Tout ce que le pays produit en un an, partagé entre les 365 jours. C'est une façon de se représenter un très grand nombre." },
  { id: 'mot-prix-aujourdhui', nom: "Aux prix d'aujourd'hui", texte: "Avec 1 000 F, on achetait bien plus en 1978. Pour comparer deux époques, on compte tout avec la valeur de l'argent d'une même année." },
  { id: 'mot-moyenne', nom: 'Moyenne', texte: 'Le total partagé en parts égales. Si une personne a 10 000 F et une autre rien, la moyenne dit 5 000 F chacune.' },
  { id: 'mot-dette-par-personne', nom: 'Dette par personne', texte: "La dette de l'État partagée entre tous les habitants. Personne ne te la demandera : l'État la rembourse avec les impôts et de nouveaux emprunts." },
  { id: 'mot-au-meme-rythme', nom: 'Au même rythme', texte: "On prolonge les dix dernières années, comme si rien ne changeait. C'est une image, pas une promesse." },
] as const;

/** 57 100 000 000 → « 57,1 milliards F ». En dessous du million, au franc. */
export function grandeSomme(n: number): string {
  if (n < 1e6) return francs(Math.round(n));
  const [diviseur, mot] = n < 1e9 ? [1e6, 'million'] : [1e9, 'milliard'];
  const v = Number((n / diviseur).toFixed(n / diviseur < 100 ? 1 : 0));
  return `${nombre(v, 1)}${INSECABLE}${mot}${v >= 2 ? 's' : ''}${INSECABLE}F`;
}

/** Les habitants que la Banque mondiale a comptés pour partager le PIB de l'année. */
export const habitants = (a: EconomieAnnee): number => (a.pib * 1e9) / a.par_habitant;

export interface Journee {
  annee: number;
  /** Par habitant et par jour, avec l'argent de l'époque. */
  epoque: number;
  /** La même chose, aux prix de la dernière année. */
  jour: number;
  /** En francs par jour, face à l'année d'avant. null la première année. */
  ecart: number | null;
  /** Ce que tout le pays produit en une seconde, aux prix de la dernière année. */
  seconde: number;
}

/** Une ligne par année. La série « sans la hausse des prix » est recalée pour finir sur les prix de la dernière année. */
export function journees({ annees: { liste } }: Economie): Journee[] {
  const derniere = liste.at(-1)!;
  const recaler = derniere.par_habitant / derniere.par_habitant_constant;
  const parAn = (a: EconomieAnnee) => a.par_habitant_constant * recaler;
  return liste.map((a, i) => ({
    annee: a.annee,
    epoque: a.par_habitant / JOURS,
    jour: parAn(a) / JOURS,
    ecart: i ? (parAn(a) - parAn(liste[i - 1]!)) / JOURS : null,
    seconde: (parAn(a) * habitants(a)) / SECONDES,
  }));
}

/** Le sommet, le creux qui l'a suivi, et l'année où l'on repasserait le sommet au rythme des dix dernières années. */
export function parcours(liste: readonly Journee[]) {
  const plusHaut = (a: Journee, b: Journee) => (b.jour > a.jour ? b : a);
  const fin = liste.at(-1)!;
  const sommet = liste.reduce(plusHaut);
  const creux = liste.filter((j) => j.annee >= sommet.annee).reduce((a, b) => (b.jour < a.jour ? b : a));
  /** La dernière année d'avant le creux où l'on produisait au moins autant qu'à la fin. */
  const pareil = liste.findLast((j) => j.annee < creux.annee && j.jour >= fin.jour) ?? null;
  const rythme = (fin.jour / liste.at(-11)!.jour) ** (1 / 10) - 1;
  const retour = sommet === fin || rythme <= 0 ? null : fin.annee + Math.ceil(Math.log(sommet.jour / fin.jour) / Math.log(1 + rythme));
  return { sommet, creux, pareil, fin, rythme, retour };
}

/** Un salaire du mois, étalé sur tous les jours de l'année. */
const salaireParJour = (mois: number): number => (mois * 12) / JOURS;

/** La même journée, partagée autrement, puis deux salaires pour comparer. */
export function partages({ economie, travail, smig }: Bases) {
  const a = economie.annees.liste.at(-1)!;
  return [
    { id: 'travailleur', nom: 'Produit, par personne qui travaille', part: (a.pib * 1e9) / (travail.emploi.personnes * 1e6) / JOURS },
    { id: 'habitant', nom: 'Produit, par habitant', part: a.par_habitant / JOURS },
    { id: 'fonctionnaire', nom: "Gagné, au salaire du milieu des agents de l'État", part: salaireParJour(travail.salaires.median) },
    { id: 'smig', nom: 'Gagné, au SMIG', part: salaireParJour(smig.montant) },
  ];
}

export interface PartDeLEtat {
  annee: number;
  /** Par habitant et par jour. */
  budget: number;
  impots: number | null;
  /** Par habitant, en tout. */
  dette: number | null;
}

/** L'argent de l'État par habitant, tant que l'année est finie et que la population est connue. */
export const etatParPersonne = ({ annees, etat }: Economie): PartDeLEtat[] =>
  etat.liste.flatMap((e) => {
    const a = annees.liste.find((x) => x.annee === e.annee);
    if (!a || e.annee >= etat.previsions_des) return [];
    const parJour = (milliards: number) => (milliards * 1e9) / habitants(a) / JOURS;
    return [{ annee: e.annee, budget: parJour(e.budget), impots: e.impots === null ? null : parJour(e.impots), dette: e.dette === null ? null : (e.dette / 100) * a.par_habitant }];
  });

/** Le prochain budget, partagé entre les habitants attendus : la population continue au rythme de la dernière année. */
export function budgetParJour({ annees: { liste }, budget }: Economie) {
  const [avant, fin] = [liste.at(-2)!, liste.at(-1)!];
  const attendus = habitants(fin) * (habitants(fin) / habitants(avant)) ** (budget.annee - fin.annee);
  const total = (budget.total * 1e9) / attendus / JOURS;
  return { attendus, total, depenses: budget.depenses.map((d) => ({ nom: d.nom, part: (total * d.part) / 100 })) };
}

/** Un calcul ne vaut pas mieux que le plus faible des chiffres dont il part. */
export function preuveDuCalcul(...preuves: readonly PreuvePrix[]): PreuvePrix {
  const sources = new Map(preuves.flatMap((p) => p.sources.map((s) => [s.adresse, s] as const)));
  return {
    debut: preuves.map((p) => p.debut).toSorted().at(-1)!,
    fin: null,
    sources: [...sources.values()],
    fiabilite: preuves.map((p) => p.fiabilite).toSorted().at(-1)!,
    collecte_le: preuves.map((p) => p.collecte_le).toSorted()[0]!,
    verifie_le: null,
  };
}

/** Les séries du PIB sans celles qui ne servent pas ici : inflation, dollar, secteurs. */
export const preuveDuPib = ({ annees }: Economie): PreuvePrix => ({ ...preuveDuCalcul(annees), sources: annees.sources.filter((s) => s.nom.includes('PIB')) });

export function listeCalculs(bases: Bases): ChiffreDePage[] {
  const { economie, travail, smig } = bases;
  const pib = preuveDuPib(economie);
  const jours = journees(economie);
  const { sommet, creux, fin, retour } = parcours(jours);
  const { budget } = economie;
  const commun = { sorte: 'Notre calcul', date: String(fin.annee), preuve: pib } as const;
  const deLEtat = preuveDuCalcul(pib, economie.etat);
  const prochain = budgetParJour(economie);
  const partage = partages(bases);
  const produit = { mots: 'pib richesse produire moyenne jour personne habitant', detail: `par habitant et par jour, aux prix de ${fin.annee}` };
  return [
    ...jours.toReversed().map((j): ChiffreDePage => ({ ...commun, ...produit, id: `jour-${j.annee}`, nom: `PIB par jour ${j.annee}`, valeur: francs(Math.round(j.jour)), date: String(j.annee), lien: `?annee=${j.annee}#journee` })),
    { ...commun, id: 'mois', nom: `PIB par mois ${fin.annee}`, valeur: francs(arrondir((fin.jour * JOURS) / 12)), detail: "par habitant. C'est une moyenne, pas un salaire", mots: 'pib richesse personne', lien: '#journee' },
    { ...commun, id: 'seconde', nom: 'Le pays en une seconde', valeur: grandeSomme(fin.seconde), detail: `de richesse produite, en ${fin.annee}`, mots: 'pib chrono temps', lien: '#chrono' },
    { ...commun, id: 'sommet', nom: 'Année record par habitant', valeur: String(sommet.annee), detail: `${francs(Math.round(sommet.jour))} de PIB par jour, aux prix de ${fin.annee}`, mots: 'pib plus haut richesse', lien: '#parcours', date: String(sommet.annee) },
    { ...commun, id: 'creux', nom: 'Année la plus basse depuis le record', valeur: String(creux.annee), detail: `${francs(Math.round(creux.jour))} de PIB par habitant et par jour`, mots: 'pib crise richesse', lien: '#parcours', date: String(creux.annee) },
    ...(retour === null ? [] : [{ ...commun, id: 'retour', nom: `Retour au record de ${sommet.annee}`, valeur: `vers ${retour}`, detail: 'pour le PIB par habitant, au rythme des dix dernières années', mots: 'pib prévision', lien: '#parcours' }]),
    ...partage.map((p): ChiffreDePage => ({ ...commun, id: `partage-${p.id}`, nom: p.nom, valeur: francs(arrondir(p.part)), detail: "par jour, tous les jours de l'année comptés", mots: 'pib salaire travail jour smig', lien: '#partage', preuve: p.id === 'smig' ? preuveDuCalcul(smig) : p.id === 'fonctionnaire' ? preuveDuCalcul(travail.salaires) : p.id === 'habitant' ? pib : preuveDuCalcul(pib, travail.emploi) })),
    ...etatParPersonne(economie)
      .toReversed()
      .flatMap((e): ChiffreDePage[] => {
        const ici = { ...commun, date: String(e.annee), preuve: deLEtat, lien: `?etat=${e.annee}#etat`, mots: 'état personne habitant argent public' };
        return [
          { ...ici, id: `budget-${e.annee}`, nom: `Budget de l'État par jour ${e.annee}`, valeur: francs(Math.round(e.budget)), detail: 'par habitant' },
          ...(e.impots === null ? [] : [{ ...ici, id: `impots-${e.annee}`, nom: `Impôts par jour ${e.annee}`, valeur: francs(Math.round(e.impots)), detail: 'par habitant, en comptant ceux des entreprises' }]),
          ...(e.dette === null ? [] : [{ ...ici, id: `dette-${e.annee}`, nom: `Dette de l'État par personne ${e.annee}`, valeur: francs(arrondir(e.dette)), detail: 'si on la partageait entre tous les habitants' }]),
        ];
      }),
    ...prochain.depenses.map((d, i): ChiffreDePage => ({ ...commun, id: `depense-${i}`, nom: `Budget ${budget.annee}, ${d.nom[0]!.toLowerCase()}${d.nom.slice(1)}`, valeur: francs(Math.round(d.part)), detail: 'par habitant et par jour', mots: 'état dépenses', lien: '#budget', date: budget.vote_le, preuve: preuveDuCalcul(pib, budget) })),
  ];
}
