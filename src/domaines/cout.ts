/** Le coût de la vie de tous les jours. D'abord : manger dehors. */
import { INSECABLE } from '../contenu/format';
import type { ArticleAuPoids, BudgetDuMois, CoutDeLaVie, FicheDeReleve, PaquetDeCouches, PreuvePrix, PrixDeSalon, PrixMarche, PrixOfficiels, PrixPublie, Telephone } from '../data/types';
import { preuveDuCalcul } from './calculs';
import type { ChiffreDePage } from './catalogue';
import { arrondir } from './economie';
import type { PrixANous } from './nos-prix';
import { aCommune, francs, nombre } from './outils';
import { CHEMIN_FICHE } from './registre';
import { milieu } from './releves';
import { marmite } from './smig';
import { parMois } from './telephone';
import { duree, gainParHeure, heuresDuMois } from './temps';

export interface BasesDuCout {
  cout: CoutDeLaVie;
  budget: BudgetDuMois;
  prix: PrixOfficiels;
  marche: PrixMarche;
  telephone: Telephone;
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
export const FAMILLE_PETITES = 'Petites dépenses';
export const FAMILLE_SERVICES = 'Services';

/** En dessous, on ne donne pas de prix du milieu : la même règle que pour nos relevés. */
export const SALONS_MIN = 5;

export interface PrixDuMilieu {
  salons: number;
  /** null : trop peu de salons. */
  milieu: number | null;
  bas: number;
  haut: number;
}
export function auMilieu(salons: readonly PrixDeSalon[]): PrixDuMilieu {
  const prix = salons.map((s) => s.prix);
  return { salons: prix.length, milieu: prix.length < SALONS_MIN ? null : milieu(prix), bas: Math.min(...prix), haut: Math.max(...prix) };
}
export const coupesParCommune = ({ coupes }: CoutDeLaVie): (PrixDuMilieu & { commune: string })[] =>
  [...new Set(coupes.salons.map((s) => s.commune))].map((commune) => ({ commune, ...auMilieu(coupes.salons.filter((s) => s.commune === commune)) }));

/** « 3 500 à 4 000 F ». */
export const entre = (montant: readonly [number, number]): string => montantPublie({ montant: [...montant], environ: false });

/** Les prix des services, sous la même forme que ceux du garba. L'ourlet, la chemise et la charge n'en ont pas : la pièce seule n'est pas la réparation. */
export function publiesDesServices({ coupes, tresses, plombier }: CoutDeLaVie): PrixPublie[] {
  const salon = (preuve: PreuvePrix, produit: string, salons: readonly PrixDeSalon[], quoi: string): PrixPublie => {
    const m = auMilieu(salons);
    return { ...preuve, id: `${produit}-publie`, produit, lieu: 'Abidjan', montant: [m.milieu!, m.milieu!], environ: true, quoi: `${quoi}, ${m.salons} salons` };
  };
  return [
    salon(coupes, 'coupe', coupes.salons, 'Prix du milieu'),
    salon(tresses, 'tresses', tresses.nattes, 'Nattes simples'),
    { ...plombier, id: 'robinet-publie', produit: 'robinet', montant: plombier.travaux.find((t) => t.id === 'robinet-change')!.montant, environ: false, quoi: 'Site de dépannage' },
  ];
}

/** Au franc près. */
export const auKilo = ({ prix, grammes }: Pick<ArticleAuPoids, 'prix' | 'grammes'>): number => Math.round((prix * 1000) / grammes);
export const laCouche = ({ prix, nombre }: Pick<PaquetDeCouches, 'prix' | 'nombre'>): number => Math.round(prix / nombre);

/** Le savon et les couches qui servent d'exemple dans nos calculs. */
export const savonType = ({ menage }: CoutDeLaVie) => menage.savons.find((s) => s.id === 'bf')!;
const paquetType = ({ couches }: CoutDeLaVie) => couches.liste.find((c) => c.id === 'custodio')!;

/** Les prix des petites dépenses, sous la même forme que ceux du garba. */
export function publiesDesCourses(cout: CoutDeLaVie): PrixPublie[] {
  const { eau, menage, couches } = cout;
  const savon = savonType(cout);
  const paquet = paquetType(cout);
  const seul = (preuve: PreuvePrix, id: string, montant: number, quoi: string, lieu: string, debut = preuve.debut, environ = false): PrixPublie => ({ ...preuve, debut, id: `${id}-publie`, produit: id, lieu, montant: [montant, montant], environ, quoi });
  return [
    seul(eau, 'eau', eau.sachet, 'Dans la rue', eau.lieu),
    seul(menage, 'savon', savon.prix, `${savon.grammes}${INSECABLE}g au supermarché`, menage.lieu, savon.date),
    seul(menage, 'lessive', menage.lessive.prix, `${menage.lessive.grammes}${INSECABLE}g au supermarché`, menage.lieu, menage.lessive.date),
    seul(couches, 'couches', laCouche(paquet), `Dans un paquet de ${paquet.nombre}`, paquet.vendeur, '2026-10', true),
  ];
}

export const plats = (cout: CoutDeLaVie, { produits }: Pick<FicheDeReleve, 'produits'>, anous: readonly PrixANous[], famille = FAMILLE_DEHORS): Plat[] =>
  produits
    .filter((p) => p.famille === famille)
    .map((p) => ({
      id: p.id,
      nom: p.nom,
      precision: p.precision,
      publie: [...cout.publies, ...publiesDesCourses(cout), ...publiesDesServices(cout)].filter((x) => x.produit === p.id).toSorted((a, b) => b.debut.localeCompare(a.debut))[0] ?? null,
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

/** Combien par jour, sauf le savon et la lessive (par mois) et le téléphone (en F par mois). */
export interface Habitudes {
  eau: number;
  couches: number;
  savon: number;
  lessive: number;
  telephone: number;
}
const JOURS = 30;

/** La dépense moyenne d'une ligne mobile, à la dizaine de francs. */
export const telephoneDuMois = ({ telephone }: Pick<BasesDuCout, 'telephone'>): number => Math.round(parMois(telephone).depense / 10) * 10;

export function petitesDepenses({ cout, prix }: Pick<BasesDuCout, 'cout' | 'prix'>, h: Habitudes) {
  const lignes = [
    { id: 'eau', nom: "L'eau en sachet", cout: h.eau * JOURS * cout.eau.sachet },
    { id: 'telephone', nom: 'Le téléphone', cout: h.telephone },
    { id: 'savon', nom: 'Le savon', cout: h.savon * savonType(cout).prix },
    { id: 'lessive', nom: 'La lessive', cout: h.lessive * cout.menage.lessive.prix },
    { id: 'couches', nom: 'Les couches', cout: h.couches * JOURS * laCouche(paquetType(cout)) },
  ];
  const total = lignes.reduce((t, l) => t + l.cout, 0);
  return { lignes, total, part: (total / prix.smig.montant) * 100 };
}

/** Ce que coûtent mille litres au robinet, première tranche, assainissement compris, et ce qu'on a en sachets pour ce prix. */
export function robinetOuSachet({ cout: { eau }, prix }: Pick<BasesDuCout, 'cout' | 'prix'>) {
  const robinet = prix.eau.tranches[0]!.avec_assainissement!;
  const milleLitres = (1000 / eau.litres) * eau.sachet;
  return { robinet, sachets: Math.floor(robinet / eau.sachet), milleLitres, fois: milleLitres / robinet };
}

export const preuveDesPetites = ({ cout, prix, telephone }: BasesDuCout) => preuveDuCalcul(cout.eau, cout.menage, cout.couches, telephone.usages, prix.smig);

export const preuveDesServices = ({ cout, budget, prix }: BasesDuCout) => preuveDuCalcul(cout.coupes, prix.smig, budget.duree);

export function listeCout(bases: BasesDuCout): ChiffreDePage[] {
  const { cout } = bases;
  const { poisson, universite: u } = cout;
  const garba = cout.publies[0]!;
  const mots = 'prix manger dehors repas plat';
  const r = robinetOuSachet(bases);
  const petit = 'prix petites dépenses tous les jours';
  const services = 'prix services';
  const salons = (id: string, nom: string, preuve: PreuvePrix, liste: readonly PrixDeSalon[], quels: string, lien: string): ChiffreDePage => {
    const m = auMilieu(liste);
    return { id, nom, valeur: `environ${INSECABLE}${francs(m.milieu!)}`, detail: `prix du milieu de ${m.salons} salons d'Abidjan, de ${entre([m.bas, m.haut])}`, mots: `${services} ${quels} salon coiffeur coiffeuse cheveux`, lien, sorte: 'Notre calcul', date: preuve.debut, preuve: preuveDuCalcul(preuve) };
  };
  const thon = { mots: `${mots} thon poisson garba kilo`, lien: '#poisson', preuve: poisson } as const;
  return [
    ...cout.publies.map((p): ChiffreDePage => ({ id: p.id, nom: `Garba, ${moisEnClair(p.debut)}`, valeur: montantPublie(p), detail: `${p.quoi}, ${aCommune(p.lieu)}, selon la presse`, mots: `${mots} attiéké thon garbadrome presse`, lien: '#garba', sorte: 'Estimation', date: p.debut, preuve: p })),
    { id: 'garba-travail', nom: 'Un garba, en temps de travail', valeur: enTravail(bases, garba.montant[0]), detail: `au SMIG, pour ${montantPublie(garba)}`, mots: `${mots} smig heures minutes`, lien: '#mois', sorte: 'Notre calcul', date: garba.debut, preuve: preuveDuCalcul(garba, bases.prix.smig, bases.budget.duree) },
    { ...thon, id: 'thon-plafond', nom: 'Thon du garba, le plafond à Abidjan', valeur: francs(poisson.plafond), detail: `le kilo, décidé en ${moisEnClair(poisson.debut)}, à confirmer`, sorte: 'Tarif officiel', date: poisson.debut },
    { ...thon, id: 'thon-vendu', nom: 'Thon du garba, vraiment payé', valeur: francs(poisson.vendu), detail: `le kilo, en ${moisEnClair(poisson.vendu_le)}, selon la presse`, sorte: 'Estimation', date: poisson.vendu_le },
    { id: 'repas-universite', nom: 'Un repas au restaurant universitaire', valeur: francs(u.repas), detail: `${aCommune(u.lieu)}, avec la carte d'étudiant`, mots: `${mots} étudiant université crou cantine resto u ticket`, lien: '#universite', sorte: 'Tarif officiel', date: u.debut, preuve: u },
    { id: 'sachet-eau', nom: "Un sachet d'eau", valeur: francs(cout.eau.sachet), detail: `un demi-litre, dans la rue, ${aCommune(cout.eau.lieu)}`, mots: `${petit} eau glacée boire pack`, lien: '#sachet', sorte: 'Estimation', date: cout.eau.debut, preuve: cout.eau },
    { id: 'eau-fois', nom: "L'eau en sachet face au robinet", valeur: `${nombre(Math.round(r.fois))} fois plus chère`, detail: 'au litre, première tranche du robinet', mots: `${petit} eau sachet robinet sodeci litre`, lien: '#sachet', sorte: 'Notre calcul', date: cout.eau.debut, preuve: preuveDuCalcul(cout.eau, bases.prix.eau) },
    ...[...cout.menage.savons, cout.menage.lessive].map((x): ChiffreDePage => ({ id: x.id, nom: x.nom, valeur: francs(x.prix), detail: `${x.grammes}${INSECABLE}g, au supermarché, hors promotion`, mots: `${petit} savon lessive poudre laver linge ménage`, lien: '#menage', sorte: 'Prix relevé', date: x.date, preuve: cout.menage })),
    ...cout.couches.liste.map((x): ChiffreDePage => ({ id: `couches-${x.id}`, nom: `Couches ${x.nom}`, valeur: `${francs(laCouche(x))} la couche`, detail: `paquet de ${x.nombre} à ${francs(x.prix)}, chez ${x.vendeur}, hors promotion`, mots: `${petit} bébé enfant couche pampers`, lien: '#bebe', sorte: 'Notre calcul', date: cout.couches.debut, preuve: preuveDuCalcul(cout.couches) })),
    salons('coupe-homme', 'Une coupe homme', cout.coupes, cout.coupes.salons, 'tondeuse dégradé barbier', '#coupe-homme'),
    salons('nattes-simples', 'Des nattes simples', cout.tresses, cout.tresses.nattes, 'tresses nattes sans mèches', '#nattes'),
    salons('tresses-meches', 'Des tresses avec mèches', cout.tresses, cout.tresses.meches, 'tresses braids mèches rajout', '#nattes'),
    { id: 'chemise-cousue', nom: 'Une chemise chez un couturier', valeur: entre(cout.couturier.chemise), detail: `tissu compris, ${aCommune(cout.couturier.lieu)}, selon la presse`, mots: `${services} couture couturier tailleur pagne tissu tunique`, lien: '#couturier', sorte: 'Estimation', date: cout.couturier.debut, preuve: cout.couturier },
    ...cout.reparation.pieces.map((x): ChiffreDePage => ({ id: `piece-${x.id}`, nom: `${x.nom} de téléphone`, valeur: `dès ${francs(x.prix)}`, detail: `la pièce seule, sans la pose, chez un réparateur ${aCommune(cout.reparation.lieu)}`, mots: `${services} réparation réparateur téléphone portable cassé panne`, lien: '#reparation', sorte: 'Prix relevé', date: cout.reparation.debut, preuve: cout.reparation })),
    ...cout.plombier.travaux.map((x): ChiffreDePage => ({ id: `plombier-${x.id}`, nom: `Plombier${INSECABLE}: ${x.nom[0]!.toLowerCase()}${x.nom.slice(1)}`, valeur: entre(x.montant), detail: `${aCommune(cout.plombier.lieu)}, selon un site de dépannage`, mots: `${services} plombier plomberie fuite eau robinet toilettes dépannage`, lien: '#plombier', sorte: 'Estimation', date: cout.plombier.debut, preuve: cout.plombier })),
    { id: 'jour-maison', nom: "Une journée de nourriture à la maison", valeur: francs(arrondir(jourALaMaison(bases))), detail: "par personne, aux prix du marché d'Abidjan, sans le gaz", mots: `${mots} cuisiner marmite`, lien: '#mois', sorte: 'Notre calcul', date: bases.marche.bulletin.debut, preuve: preuveDuCalcul(bases.budget.aliments, bases.marche.bulletin, bases.marche.pain, bases.marche.huile_raffinee) },
  ];
}
