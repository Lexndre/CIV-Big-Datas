/** Le temps de trajet : ce que d'autres ont mesuré, et nos trajets chronométrés. */
import { INSECABLE } from '../contenu/format';
import type { AttenteVue, NosTrajets, PreuvePrix, Releves, TempsDeTrajet, TrajetReleve } from '../data/types';
import type { ChiffreDePage } from './catalogue';
import { semaine } from './marche';
import { aCommune, francs, grouper, nombre } from './outils';
import { csv } from './recherche';
import { CHEMIN_TRAJET } from './registre';
import { age, milieu } from './releves';

type Regles = Pick<Releves['regles'], 'trajets' | 'age'>;

/** 78 → « 1 h 18 », 45 → « 45 min ». */
export function duree(minutes: number): string {
  const m = Math.round(minutes);
  if (m < 60) return `${m}${INSECABLE}min`;
  const reste = m % 60;
  return `${nombre(Math.floor(m / 60))}${INSECABLE}h${reste ? `${INSECABLE}${String(reste).padStart(2, '0')}` : ''}`;
}

/** « de Bingerville », « d'Abobo », « du Plateau ». */
export const deCommune = (nom: string): string => (nom === 'Plateau' ? 'du Plateau' : /^[AEIOUÉ]/.test(nom) ? `d'${nom}` : `de ${nom}`);
export const nomDuTrajet = ({ de, vers }: { de: string; vers: string }): string => `${deCommune(de)} ${aCommune(vers)}`;
const majuscule = (t: string) => t[0]!.toUpperCase() + t.slice(1);

/** En km/h. */
export const vitesse = ({ metres, pointe }: { metres: number; pointe: number }): number => metres / 1000 / (pointe / 60);

/** Le temps passé sur la route, en minutes par mois et en jours entiers par an. */
export function surLaRoute(minutes: number, parJour: number, jours: number): { mois: number; an: number } {
  const mois = minutes * parJour * jours;
  return { mois, an: (mois * 12) / 60 / 24 };
}

/** L'attente seule : en minutes par mois, et en journées de travail de 8 heures. */
export function enAttente(minutes: number, parJour: number, jours: number): { mois: number; journees: number } {
  const mois = minutes * parJour * jours;
  return { mois, journees: mois / 60 / 8 };
}
/** « plus de 1 h », « 1 h ou plus ». */
export const attenteVue = ({ avant, minutes, apres }: Pick<AttenteVue, 'avant' | 'minutes' | 'apres'>): string => [avant, duree(minutes), apres].filter(Boolean).join(' ');

type Ville = TempsDeTrajet['autour']['villes'][number];
export const parDuree = ({ vers }: Pick<Ville, 'vers'>): number[] => Object.values(vers).reduce<number[]>((t, l) => l.map((n, i) => n + (t[i] ?? 0)), []);
/** Seulement les communes avec assez de personnes. Les deux premières durées vont jusqu'à une heure. */
export const enUneHeure = ({ vers }: Pick<Ville, 'vers'>, assez: number): { commune: string; vite: number; sur: number }[] =>
  Object.entries(vers)
    .map(([commune, l]) => ({ commune, vite: l[0]! + l[1]!, sur: l.reduce((t, n) => t + n, 0) }))
    .filter((c) => c.sur >= assez)
    .sort((a, b) => b.vite / b.sur - a.vite / a.sur);

export const WEEKEND = { id: 'weekend', nom: 'Le week-end' } as const;
export const NUIT = { id: 'nuit', nom: 'La nuit' } as const;

/** Le moment de la journée. Le samedi et le dimanche sont à part, et la nuit aussi. */
export function momentDe(date: string, heure: string, heures: NosTrajets['heures']): string {
  if ([0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay())) return WEEKEND.id;
  const h = Number(heure.slice(0, 2));
  return heures.find((x) => h >= x.debut && h < x.fin)?.id ?? NUIT.id;
}
export const nomDuMoment = (id: string, heures: NosTrajets['heures']): string => [...heures, WEEKEND, NUIT].find((h) => h.id === id)?.nom ?? id;

/** Ce que garde le téléphone : l'heure exacte, qui ne sera pas publiée. */
export type Trajet = Omit<TrajetReleve, 'moment'> & { heure: string };
export type SaisieTrajet = Record<Exclude<keyof Trajet, 'id'>, string>;
export type ErreursTrajet = Partial<Record<keyof SaisieTrajet, string>>;

const entier = (texte: string) => (/^\d+$/.test(texte.replace(/\s/g, '')) ? Number(texte.replace(/\s/g, '')) : NaN);
const PLUS_LONG = 480;
const PLUS_CHER = 50_000;

const lieu = (texte: string): string | undefined =>
  texte.trim().length < 3 ? "Écris l'arrêt, la gare ou le carrefour." : texte.replace(/\D/g, '').length >= 8 ? 'Pas de numéro de téléphone, seulement un lieu.' : undefined;

/** Une phrase par case à corriger. Vide : tout va bien. */
export function verifierTrajet(s: SaisieTrajet, { moyens }: Pick<NosTrajets, 'moyens'>, communes: readonly string[], aujourdhui: string): ErreursTrajet {
  const e: ErreursTrajet = {};
  if (!communes.includes(s.de)) e.de = 'Choisis la commune de départ.';
  const depart = lieu(s.depart);
  if (depart) e.depart = depart;
  if (!communes.includes(s.vers)) e.vers = "Choisis la commune d'arrivée.";
  else if (s.vers === s.de) e.vers = 'Choisis une autre commune que celle du départ.';
  const arrivee = lieu(s.arrivee);
  if (arrivee) e.arrivee = arrivee;
  if (!moyens.includes(s.moyen)) e.moyen = 'Choisis comment tu y vas.';
  if (!(entier(s.vehicules) >= 1 && entier(s.vehicules) <= 9)) e.vehicules = 'Écris un nombre, 1 ou plus.';
  if (!(entier(s.attente) <= PLUS_LONG)) e.attente = 'Écris des minutes, 0 si tu montes tout de suite.';
  if (!(entier(s.route) >= 1 && entier(s.route) <= PLUS_LONG)) e.route = 'Écris des minutes.';
  if (!(entier(s.prix) <= PLUS_CHER)) e.prix = "Écris le prix en francs, 0 si tu n'as rien payé.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date) || s.date > aujourdhui) e.date = 'La date ne peut pas être dans le futur.';
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(s.heure)) e.heure = "Écris l'heure de ton arrivée à l'arrêt.";
  return e;
}

const propre = (t: string) => t.trim().replace(/\s+/g, ' ');
export const enTrajet = (s: SaisieTrajet, id: string): Trajet => ({ id, de: s.de, depart: propre(s.depart), vers: s.vers, arrivee: propre(s.arrivee), moyen: s.moyen, vehicules: entier(s.vehicules), attente: entier(s.attente), route: entier(s.route), prix: entier(s.prix), date: s.date, heure: s.heure });

const TEXTES = ['id', 'de', 'depart', 'vers', 'arrivee', 'moyen', 'date', 'heure'] as const;
const NOMBRES = ['vehicules', 'attente', 'route', 'prix'] as const;
/** Relit ce que le téléphone a gardé. Ce qui est abîmé est laissé de côté. */
export function relireTrajets(texte: string | null): Trajet[] {
  try {
    const liste: unknown = JSON.parse(texte ?? '[]');
    if (!Array.isArray(liste)) return [];
    return liste.filter((t): t is Trajet => typeof t === 'object' && t !== null && TEXTES.every((c) => typeof t[c] === 'string') && NOMBRES.every((c) => typeof t[c] === 'number'));
  } catch {
    return [];
  }
}

/** Le chronomètre : trois touches, à l'arrêt, dans le véhicule, à l'arrivée. */
export interface Chrono {
  arret: number;
  monte: number | null;
}
export function relireChrono(texte: string | null): Chrono | null {
  try {
    const c = JSON.parse(texte ?? 'null') as Partial<Chrono> | null;
    return typeof c?.arret === 'number' ? { arret: c.arret, monte: typeof c.monte === 'number' ? c.monte : null } : null;
  } catch {
    return null;
  }
}
export const minutes = (debut: number, fin: number): number => Math.max(0, Math.round((fin - debut) / 60_000));

/** Le fichier à envoyer, lisible dans un tableur. */
export const fichierDesTrajets = (trajets: readonly Trajet[]) => csv(trajets.toSorted((a, b) => a.date.localeCompare(b.date)).map((t) => ({ ...t })));

const cleDe = (t: Pick<TrajetReleve, 'de' | 'vers' | 'moyen' | 'moment'>) => `${t.de}/${t.vers}/${t.moment}/${t.moyen}`;
/** Ce qu'il reste à faire pour publier ce trajet, à ce moment, avec ce moyen. */
export function resteAFaire(liste: readonly Pick<TrajetReleve, 'date'>[], { trajets }: Pick<Regles, 'trajets'>): string | null {
  const manque = Math.max(0, trajets.nombre - liste.length);
  const jours = Math.max(0, trajets.jours - new Set(liste.map((t) => t.date)).size);
  if (manque) return `Encore ${manque} fois${jours ? ', dont un autre jour' : ''}`;
  return jours ? 'Encore une fois, un autre jour' : null;
}

export function avancementDesTrajets(trajets: readonly Trajet[], { heures }: Pick<NosTrajets, 'heures'>, regles: Pick<Regles, 'trajets'>): { cle: string; nom: string; moment: string; moyen: string; combien: number; suite: string; fini: boolean }[] {
  return [...grouper(trajets.map((t) => ({ ...t, moment: momentDe(t.date, t.heure, heures) })), cleDe)].map(([cle, liste]) => {
    const [un] = liste as [(typeof liste)[number]];
    const reste = resteAFaire(liste, regles);
    return { cle, nom: majuscule(nomDuTrajet(un)), moment: nomDuMoment(un.moment, heures), moyen: un.moyen, combien: liste.length, suite: reste ?? `Complet${INSECABLE}: ${duree(milieu(liste.map((t) => t.attente + t.route)))} au milieu`, fini: !reste };
  });
}

export interface TempsANous {
  cle: string;
  de: string;
  vers: string;
  moment: string;
  moyen: string;
  /** En minutes, attente comprise. */
  milieu: number;
  mini: number;
  maxi: number;
  attente: number;
  /** En francs. */
  prix: number;
  combien: number;
  jours: number;
  debut: string;
  fin: string;
  ancien: boolean;
}

const enMois = (date: string) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) + Number(date.slice(8, 10)) / 31;

/** Seulement les groupes qui respectent nos règles, avec les trajets récents d'abord. Le reste est n.d. */
function publiables<T extends TrajetReleve>(trajets: readonly T[], cleDuGroupe: (t: T) => string, regles: Regles, aujourdhui: string) {
  const regleDAge = regles.age.find((a) => a.id === 'services')!;
  const etat = (date: string) => age(enMois(aujourdhui) - enMois(date), regleDAge);
  return [...grouper(trajets, cleDuGroupe)].flatMap(([cle, tous]) => {
    for (const ancien of [false, true]) {
      const liste = tous.filter((t) => etat(t.date) === 'frais' || (ancien && etat(t.date) === 'ancien'));
      if (resteAFaire(liste, regles)) continue;
      const dates = liste.map((t) => t.date).sort();
      return [{ liste, commun: { cle, combien: liste.length, jours: new Set(dates).size, debut: dates[0]!, fin: dates.at(-1)!, ancien } }];
    }
    return [];
  });
}

export const nosTemps = ({ trajets }: Pick<NosTrajets, 'trajets'>, regles: Regles, aujourdhui: string): TempsANous[] =>
  publiables(trajets, cleDe, regles, aujourdhui).map(({ liste, commun }) => {
    const totaux = liste.map((t) => t.attente + t.route);
    const { de, vers, moment, moyen } = liste[0]!;
    return { ...commun, de, vers, moment, moyen, milieu: milieu(totaux), mini: Math.min(...totaux), maxi: Math.max(...totaux), attente: milieu(liste.map((t) => t.attente)), prix: milieu(liste.map((t) => t.prix)) };
  });

export interface AttenteANous extends Pick<TempsANous, 'cle' | 'moment' | 'moyen' | 'milieu' | 'mini' | 'maxi' | 'combien' | 'jours' | 'debut' | 'fin' | 'ancien'> {
  /** Combien d'arrêts et de gares différents. */
  arrets: number;
}

/** L'attente du milieu, par moyen et par moment, tous arrêts mélangés. */
export const nosAttentes = ({ trajets, attendre }: Pick<NosTrajets, 'trajets' | 'attendre'>, regles: Regles, aujourdhui: string): AttenteANous[] =>
  publiables(trajets.filter((t) => attendre.includes(t.moyen)), (t) => `attente/${t.moyen}/${t.moment}`, regles, aujourdhui).map(({ liste, commun }) => {
    const attentes = liste.map((t) => t.attente);
    const { moment, moyen } = liste[0]!;
    return { ...commun, moment, moyen, milieu: milieu(attentes), mini: Math.min(...attentes), maxi: Math.max(...attentes), arrets: new Set(liste.map((t) => `${t.de}/${t.depart.toLowerCase()}`)).size };
  });

export interface AChronometrer {
  de: string;
  vers: string;
  nom: string;
  /** Le soir, on compte le retour. null : pas encore assez de trajets. */
  temps: { id: string; nom: string; publie: TempsANous | null }[];
  /** Combien de trajets déjà faits, dans les deux sens. */
  combien: number;
  lien: string;
}

/** Les trajets cherchés : l'aller le matin et en journée, le retour le soir, dans le sens où va le monde. */
export function aChronometrer({ cherches, trajets, heures }: NosTrajets, publies: readonly TempsANous[]): AChronometrer[] {
  return cherches.map(({ de, vers }) => ({
    de,
    vers,
    nom: `${de}, ${vers}`,
    temps: heures.map((h) => {
      const [a, b] = h.id === 'soir' ? [vers, de] : [de, vers];
      const ici = publies.filter((p) => p.de === a && p.vers === b && p.moment === h.id).sort((x, y) => y.combien - x.combien);
      return { id: h.id, nom: h.id === 'soir' ? 'Retour, le soir' : h.id === 'matin' ? 'Aller, le matin' : 'Aller, en journée', publie: ici[0] ?? null };
    }),
    combien: trajets.filter((t) => (t.de === de && t.vers === vers) || (t.de === vers && t.vers === de)).length,
    lien: `${CHEMIN_TRAJET}?${new URLSearchParams({ de, vers })}`,
  }));
}

export const dOuVient = (t: TempsANous): string => `${t.combien} trajets en ${t.moyen.toLowerCase()}, sur ${t.jours} jours, ${semaine(t.debut, t.fin)}`;

export const dOuVientLAttente = (t: AttenteANous): string => `${t.combien} attentes, à ${t.arrets} arrêt${t.arrets > 1 ? 's' : ''}, sur ${t.jours} jours, ${semaine(t.debut, t.fin)}`;

/** Les temps publiés par d'autres, puis les nôtres. */
export function listeTrajets({ menages, yopougon, autour, attente_bus: bus, attentes_vues: vues }: TempsDeTrajet, nos: NosTrajets, publies: readonly TempsANous[], attentes: readonly AttenteANous[] = []): ChiffreDePage[] {
  const mots = 'temps durée trajet attente attendre arrêt gare embouteillage bouchon heure de pointe minutes route';
  const ligne = (id: string, nom: string, valeur: string, detail: string, lien: string, preuve: PreuvePrix, sorte: ChiffreDePage['sorte'] = 'Petite donnée'): ChiffreDePage => ({ id: `temps-${id}`, nom, valeur, detail, mots, lien, sorte, date: preuve.debut, preuve });
  const vue = (source: number, quand: string): PreuvePrix => ({ ...vues, debut: quand, fin: null, sources: [vues.sources[source]!] });
  const aNous = (t: TempsANous | AttenteANous, dou: string): Pick<ChiffreDePage, 'sorte' | 'date' | 'preuve'> => ({ sorte: 'Notre relevé', date: t.fin, preuve: { debut: t.debut, fin: t.fin, sources: [{ nom: `Notre relevé : ${dou}`, adresse: '/releves', date: t.fin }], fiabilite: 'A', collecte_le: t.fin, verifie_le: null } });
  return [
    ligne('moyen', 'Un trajet à Abidjan, en moyenne', duree(menages.trajet), 'attente comprise', '#ta-route', menages),
    ligne('loin', "Un trajet depuis les quartiers éloignés d'Abidjan", duree(menages.loin), 'en moyenne', '#ta-route', menages),
    ...yopougon.axes.map((a) => ligne(`yopougon-${a.id}`, `Sortir de Yopougon, ${a.nom}`, duree(a.pointe), `en voiture, aux heures de pointe, avant le 4e pont. À la vitesse autorisée, il faudrait ${duree(a.libre)}`, '#yopougon', yopougon)),
    ...autour.villes.map((v) => ligne(`autour-${v.id}`, `Aller travailler à Abidjan depuis ${v.nom}`, `${parDuree(v)[0]! + parDuree(v)[1]!} sur 100`, 'en une heure ou moins, parmi 100 travailleurs interrogés', '#autour', autour)),
    ligne('attente-bus', "L'attente d'un bus de la SOTRA, en moyenne", duree(bus.minutes), "en 2013. Pour le gbaka et le wôrô-wôrô, l'attente est plus courte, sans chiffre publié", '#attente', bus),
    ...vues.cas.map((c) => ligne(`attente-${c.id}`, `Attendre${INSECABLE}: ${c.nom[0]!.toLowerCase()}${c.nom.slice(1)}`, attenteVue(c), `${c.lieu}. Raconté par la presse, ce n'est pas une moyenne`, '#attentes-vues', vue(c.source, c.quand))),
    ligne('pinasse', 'Entre deux pinasses, aux heures de pointe', `environ ${duree(vues.pinasse.minutes)}`, 'un départ dès que le bateau est plein. Raconté par la presse', '#attentes-vues', vue(vues.pinasse.source, vues.sources[vues.pinasse.source]!.date!)),
    ...publies.map((t): ChiffreDePage => ({
      id: `temps-${t.cle}`,
      nom: `${majuscule(nomDuTrajet(t))}, ${nomDuMoment(t.moment, nos.heures).toLowerCase()}`,
      valeur: duree(t.milieu),
      detail: `${dOuVient(t)}, de ${duree(t.mini)} à ${duree(t.maxi)}, pour ${francs(Math.round(t.prix))}${t.ancien ? '. Temps ancien' : ''}`,
      mots: `${mots} ${t.moyen}`,
      lien: '#dix-trajets',
      ...aNous(t, dOuVient(t)),
    })),
    ...attentes.map((t): ChiffreDePage => ({
      id: `temps-${t.cle}`,
      nom: `L'attente, ${t.moyen.toLowerCase()}, ${nomDuMoment(t.moment, nos.heures).toLowerCase()}`,
      valeur: duree(t.milieu),
      detail: `${dOuVientLAttente(t)}, de ${duree(t.mini)} à ${duree(t.maxi)}${t.ancien ? '. Temps ancien' : ''}`,
      mots: `${mots} ${t.moyen}`,
      lien: '#attente',
      ...aNous(t, dOuVientLAttente(t)),
    })),
  ];
}
