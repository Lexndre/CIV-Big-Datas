/** Une journée du pays : ce qui se compte en un an, ramené à un jour, une minute ou une personne. */
import { INSECABLE } from '../contenu/format';
import type { Agriculture, CommerceExterieur, Economie, Logement, Nature, Population, PreuvePrix, Telephone, Travail } from '../data/types';
import { habitants, preuveDuCalcul, preuveDuPib } from './calculs';
import type { ChiffreDePage } from './catalogue';
import { arrondir } from './economie';
import { nombre } from './outils';

export interface BasesDuJour {
  economie: Economie;
  population: Population;
  logement: Logement;
  telephone: Telephone;
  agriculture: Agriculture;
  commerce: CommerceExterieur;
  nature: Nature;
  travail: Travail;
}

const JOURS = 365;
/** Juillet, août et septembre : la période du rapport sur le téléphone. */
const JOURS_DU_TRIMESTRE = 92;
export const SECONDES = 86_400;

export const PAS = [
  { id: 'jour', nom: 'Un jour', secondes: SECONDES },
  { id: 'heure', nom: 'Une heure', secondes: 3600 },
  { id: 'minute', nom: 'Une minute', secondes: 60 },
] as const;

export interface ParJour {
  id: string;
  nom: string;
  /** Au pluriel. Vide quand le nom suffit. */
  unite: string;
  jour: number;
  quand: string;
  mots: string;
  /** La page d'où vient le chiffre de départ. */
  page: string;
  preuve: PreuvePrix;
}

const DE = (unite: string) => (/^[aeiouh]/i.test(unite) ? `d'${unite}` : `de ${unite}`);

/** 910 000 000 litres → « 910 millions » et « de litres ». Une petite tonne se dit en kilos, un petit hectare en mètres carrés. */
export function dire(n: number, unite: string): { valeur: string; unite: string } {
  if (unite === 'tonnes' && n < 1) return dire(n * 1000, 'kilos');
  if (unite === 'hectares' && n < 1) return dire(n * 10_000, 'mètres carrés');
  // En dessous de deux, l'unité reste au singulier : « 1,9 bébé ».
  if (n < 1e6) return { valeur: nombre(arrondir(n), n < 10 ? 1 : 0), unite: n < 2 ? unite.replace(/s$/, '') : unite };
  const [diviseur, mot] = n < 1e9 ? [1e6, 'million'] : [1e9, 'milliard'];
  const v = Number((n / diviseur).toFixed(n / diviseur < 100 ? 1 : 0));
  return { valeur: `${nombre(v, 1)}${INSECABLE}${mot}${v >= 2 ? 's' : ''}`, unite: unite && DE(unite) };
}

/** « 31 secondes », « 2 min 10 », « 4 min », « 20 min ». Les secondes ne comptent plus après dix minutes. */
export function rythme(secondes: number): string {
  const s = Math.round(secondes);
  if (s < 60) return `${s}${INSECABLE}seconde${s < 2 ? '' : 's'}`;
  if (s >= 600) return `${Math.round(s / 60)}${INSECABLE}min`;
  return `${Math.floor(s / 60)}${INSECABLE}min${s % 60 ? `${INSECABLE}${String(s % 60).padStart(2, '0')}` : ''}`;
}

const culture = (a: Agriculture, id: string) => a.cultures.find((c) => c.id === id)!;

export function uneJournee({ population, logement, telephone, agriculture, commerce, nature }: BasesDuJour): ParJour[] {
  const p = population.annees.liste.at(-1)!;
  const vivants = (taux: number) => (p.habitants * taux) / 1000 / JOURS;
  const { usages } = telephone;
  const { annees } = commerce;
  const { valeurs } = nature.foret;
  const recolte = (id: string, nom: string, mots: string): ParJour => {
    const { production } = culture(agriculture, id);
    return { id, nom, unite: 'tonnes', jour: production.tonnes.at(-1)! / JOURS, quand: production.debut, mots: `${mots} agriculture champs`, page: '/agriculture', preuve: production };
  };
  const appel = (id: string, nom: string, unite: string, total: number, mots: string): ParJour => ({ id, nom, unite, jour: total / JOURS_DU_TRIMESTRE, quand: 'juillet à septembre 2026', mots, page: '/telephone', preuve: usages });
  const echange = (id: 'ventes' | 'achats', nom: string, mots: string): ParJour => ({ id, nom, unite: 'francs', jour: (annees[id].at(-1)! * 1e9) / JOURS, quand: annees.debut, mots: `${mots} commerce argent`, page: '/commerce-exterieur', preuve: annees });
  return [
    { id: 'naissances', nom: 'Naissances', unite: 'bébés', jour: vivants(p.natalite), quand: String(p.annee), mots: 'enfant naître bébé', page: '/population', preuve: population.annees },
    { id: 'deces', nom: 'Décès', unite: 'personnes', jour: vivants(p.deces), quand: String(p.annee), mots: 'mort mortalité', page: '/population', preuve: population.annees },
    { id: 'eau', nom: 'Eau du robinet', unite: 'litres', jour: (logement.robinet.zones.find((z) => z.id === 'pays')!.facture * 1000) / JOURS, quand: '2025', mots: 'sodeci consommée facturée', page: '/eau-et-courant', preuve: logement.robinet },
    { id: 'courant', nom: 'Courant produit', unite: 'kWh', jour: (logement.courant.total * 1e6) / JOURS, quand: logement.courant.debut, mots: 'électricité cie énergie', page: '/eau-et-courant', preuve: logement.courant },
    appel('appels', 'Au téléphone', 'minutes', usages.minutes, 'appels voix mobile'),
    appel('sms', 'SMS envoyés', 'messages', usages.sms, 'texto mobile'),
    appel('internet', 'Internet', 'gigas', usages.go_mobile + usages.go_maison, 'data gigaoctets go mobile maison'),
    recolte('cacao', 'Cacao récolté', 'fèves chocolat'),
    recolte('anacarde', 'Noix de cajou récoltées', 'anacarde cajou'),
    echange('ventes', "Vendu à l'étranger", 'exportations'),
    echange('achats', "Acheté à l'étranger", 'importations'),
    { id: 'foret', nom: 'Forêt perdue', unite: 'hectares', jour: ((valeurs.at(-2)! - valeurs.at(-1)!) * 100) / JOURS, quand: nature.foret.debut, mots: 'déforestation arbres bois', page: '/nature', preuve: nature.foret },
  ];
}

/** Un terrain de football : 105 m sur 68 m. */
const TERRAIN = 0.714;
/** L'écart entre deux événements, en secondes, du plus rapide au plus lent. */
export function rythmes(bases: BasesDuJour): { id: string; nom: string; secondes: number }[] {
  const par = Object.fromEntries(uneJournee(bases).map((x) => [x.id, x.jour]));
  const { robinet } = bases.logement;
  const pays = robinet.zones.find((z) => z.id === 'pays')!;
  return [
    { id: 'cacao', nom: 'Une tonne de cacao', jour: par.cacao! },
    { id: 'naissance', nom: 'Une naissance', jour: par.naissances! },
    { id: 'habitant', nom: 'Un habitant de plus', jour: par.naissances! - par.deces! },
    { id: 'deces', nom: 'Un décès', jour: par.deces! },
    { id: 'robinet', nom: 'Un nouveau client pour le robinet', jour: (pays.clients - pays.avant) / JOURS },
    { id: 'foret', nom: 'Un terrain de foot de forêt en moins', jour: par.foret! / TERRAIN },
    { id: 'entreprise', nom: 'Une entreprise créée', jour: bases.travail.creations.liste.at(-1)!.nombre / JOURS },
  ]
    .map(({ jour, ...reste }) => ({ ...reste, secondes: SECONDES / jour }))
    .sort((a, b) => a.secondes - b.secondes);
}

/** La part de chacun, bébés compris. */
export function parPersonne(bases: BasesDuJour): { id: string; nom: string; valeur: string }[] {
  const tous = habitants(bases.economie.annees.liste.at(-1)!);
  const par = Object.fromEntries(uneJournee(bases).map((x) => [x.id, x.jour / tous]));
  const avec = (n: number, unite: string, decimales = 0) => `${nombre(n, decimales)}${INSECABLE}${unite}`;
  return [
    { id: 'eau', nom: 'Eau du robinet', valeur: avec(par.eau!, 'litres') },
    { id: 'courant', nom: 'Courant produit', valeur: avec(par.courant!, 'kWh', 1) },
    { id: 'appels', nom: 'Au téléphone', valeur: rythme(par.appels! * 60) },
    { id: 'sms', nom: 'SMS envoyés', valeur: nombre(par.sms!, 1) },
    { id: 'internet', nom: 'Internet', valeur: avec(par.internet! * 1000, 'mégas') },
    { id: 'cacao', nom: 'Cacao récolté', valeur: avec(par.cacao! * 1e6, 'grammes') },
    { id: 'ventes', nom: "Vendu à l'étranger", valeur: avec(arrondir(par.ventes!), 'F') },
    { id: 'achats', nom: "Acheté à l'étranger", valeur: avec(arrondir(par.achats!), 'F') },
  ];
}

export interface Jadis {
  annee: number;
  naissances: number;
  deces: number;
  /** En tonnes. null avant la première récolte connue. */
  cacao: number | null;
}

/** Les mêmes journées depuis 1960. */
export function jadis({ population, agriculture }: Pick<BasesDuJour, 'population' | 'agriculture'>): Jadis[] {
  const { production } = culture(agriculture, 'cacao');
  return population.annees.liste.map((p) => {
    const tonnes = production.tonnes[p.annee - production.debut_serie];
    return { annee: p.annee, naissances: (p.habitants * p.natalite) / 1000 / JOURS, deces: (p.habitants * p.deces) / 1000 / JOURS, cacao: tonnes === undefined ? null : tonnes / JOURS };
  });
}

/** Secondes passées depuis minuit à Abidjan, qui vit à l'heure universelle. */
export const depuisMinuit = (instant: number) => Math.floor(instant / 1000) % SECONDES;

export const preuveDuJour = (bases: BasesDuJour) => preuveDuCalcul(...uneJournee(bases).map((x) => x.preuve));
export const preuveDesRythmes = (b: BasesDuJour) => preuveDuCalcul(b.population.annees, culture(b.agriculture, 'cacao').production, b.logement.robinet, b.nature.foret, b.travail.creations);
export const preuveParPersonne = (b: BasesDuJour) => preuveDuCalcul(preuveDuPib(b.economie), b.logement.robinet, b.logement.courant, b.telephone.usages, culture(b.agriculture, 'cacao').production, b.commerce.annees);
export const preuveDeJadis = ({ population, agriculture }: Pick<BasesDuJour, 'population' | 'agriculture'>) => preuveDuCalcul(population.annees, culture(agriculture, 'cacao').production);

export function listeJour(bases: BasesDuJour): ChiffreDePage[] {
  const commun = { sorte: 'Notre calcul', mots: 'par jour journée quotidien chaque jour' } as const;
  const ecrire = (n: number, unite: string) => {
    const d = dire(n, unite);
    return `${d.valeur} ${d.unite}`;
  };
  const annees = jadis(bases);
  return [
    ...uneJournee(bases).map((x): ChiffreDePage => ({ ...commun, id: `jour-${x.id}`, nom: `${x.nom}, en un jour`, valeur: ecrire(x.jour, x.unite), detail: `soit ${ecrire(x.jour / 1440, x.unite)} par minute, ${x.quand}`, mots: `${commun.mots} ${x.mots}`, lien: '#jour', date: x.preuve.debut, preuve: x.preuve })),
    ...rythmes(bases).map((r): ChiffreDePage => ({ ...commun, id: `rythme-${r.id}`, nom: `${r.nom}, toutes les`, valeur: rythme(r.secondes), detail: 'en moyenne, jour et nuit', mots: `${commun.mots} rythme minute seconde`, lien: '#rythmes', date: preuveDesRythmes(bases).debut, preuve: preuveDesRythmes(bases) })),
    ...annees.slice(0, -1).map((a): ChiffreDePage => ({ ...commun, id: `naissances-jour-${a.annee}`, nom: `Naissances par jour en ${a.annee}`, valeur: `${nombre(arrondir(a.naissances))} bébés`, detail: `et ${nombre(arrondir(a.deces))} décès par jour`, mots: `${commun.mots} enfant décès mort`, lien: `?jadis=${a.annee}#jadis`, date: String(a.annee), preuve: bases.population.annees })),
  ];
}
