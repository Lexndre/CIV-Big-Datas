/** Mon quartier au quotidien : la marche, le courant, l'eau, le bruit, le réseau, et nos carnets de coupures. */
import { INSECABLE } from '../contenu/format';
import type { APied, CibleAPied, Coupee, NosCoupures, PreuvePrix, Quartier, Releves } from '../data/types';
import type { ChiffreDePage } from './catalogue';
import { aCommune, decroissant, francs, nombre, somme } from './outils';
import { csv } from './recherche';
import { milieu } from './releves';
import { duree } from './trajets';

export const CIBLES = [
  { id: 'ecole', nom: 'Une école', court: 'École', mots: 'école primaire maternelle' },
  { id: 'college', nom: 'Un collège ou un lycée', court: 'Collège', mots: 'collège lycée secondaire' },
  { id: 'pharmacie', nom: 'Une pharmacie', court: 'Pharmacie', mots: 'pharmacie médicament' },
  { id: 'sante', nom: 'Un lieu de soins', court: 'Soins', mots: 'hôpital clinique centre de santé soins' },
  { id: 'marche', nom: 'Un marché', court: 'Marché', mots: 'marché courses' },
  { id: 'arret', nom: 'Un arrêt ou une gare', court: 'Arrêt', mots: 'arrêt gare gbaka bus wôrô' },
] as const satisfies readonly { id: CibleAPied; nom: string; court: string; mots: string }[];

export const preuveAPied = ({ date }: Pick<APied, 'date'>): PreuvePrix => ({
  debut: date,
  fin: null,
  sources: [{ nom: 'OpenStreetMap, rues et lieux', adresse: 'https://www.openstreetmap.org/copyright', date }],
  fiabilite: 'C',
  collecte_le: '2026-12-29',
  verifie_le: null,
});

/** Au-delà d'une heure et demie, personne n'y va à pied : on le dit sans fausse précision. */
export const marcher = (minutes: number | null): string => (minutes === null ? 'n.d.' : minutes > 90 ? `plus de 1${INSECABLE}h${INSECABLE}30` : duree(minutes));

/** Les heures de marche d'une semaine d'école : cinq jours, et deux allers-retours si on rentre manger à midi. */
export const semaineDEcole = (minutes: number, midi: boolean): number => (minutes * (midi ? 4 : 2) * 5) / 60;

/** En kilos par personne et par jour, au plus bas et au plus haut. */
export const ordures = ({ tonnes }: Quartier['ordures'], habitants: number): [number, number] => tonnes.map((t) => (t * 1000) / habitants) as [number, number];

/** 41 839,7 kb/s → « 42 Mb/s ». */
export const debit = (kbps: number): string => `${nombre(kbps / 1000)}${INSECABLE}Mb/s`;

/* Le carnet des coupures, gardé dans le téléphone. */

export const COUPEES = [
  { id: 'courant', nom: 'Le courant', parti: 'Le courant est parti', revenu: 'Le courant est revenu' },
  { id: 'eau', nom: "L'eau", parti: "L'eau est partie", revenu: "L'eau est revenue" },
] as const satisfies readonly { id: Coupee; nom: string; parti: string; revenu: string }[];

export interface Coupure {
  id: string;
  quoi: Coupee;
  date: string;
  heure: string;
  minutes: number;
}
export interface Mesure {
  id: string;
  reseau: string;
  date: string;
  heure: string;
  mbps: number;
}
export interface Carnet {
  /** Tiré au hasard : il relie deux envois du même téléphone, sans dire de qui. */
  id: string;
  /** Le premier jour du carnet. */
  depuis: string;
  commune: string;
  quartier: string;
  coupures: Coupure[];
  mesures: Mesure[];
  /** Quand ça a commencé, en millisecondes, tant que ce n'est pas revenu. */
  encours: Partial<Record<Coupee, number>>;
}

export const nouveauCarnet = (id: string, depuis: string): Carnet => ({ id, depuis, commune: '', quartier: '', coupures: [], mesures: [], encours: {} });

const textes = (o: Record<string, unknown>, champs: readonly string[]) => champs.every((c) => typeof o[c] === 'string');
/** Relit ce que le téléphone a gardé. Une ligne abîmée est laissée de côté. */
export function relireCarnet(texte: string | null): Carnet | null {
  try {
    const c = JSON.parse(texte ?? 'null') as Carnet | null;
    if (!c || !textes({ ...c }, ['id', 'depuis', 'commune', 'quartier'])) return null;
    const lignes = <T extends object>(liste: unknown, champs: readonly string[], compte: string): T[] =>
      Array.isArray(liste) ? liste.filter((l) => l && textes(l, champs) && typeof l[compte] === 'number') : [];
    return {
      id: c.id,
      depuis: c.depuis,
      commune: c.commune,
      quartier: c.quartier,
      coupures: lignes<Coupure>(c.coupures, ['id', 'quoi', 'date', 'heure'], 'minutes'),
      mesures: lignes<Mesure>(c.mesures, ['id', 'reseau', 'date', 'heure'], 'mbps'),
      encours: Object.fromEntries(Object.entries(c.encours ?? {}).filter(([k, v]) => COUPEES.some((x) => x.id === k) && typeof v === 'number')),
    };
  } catch {
    return null;
  }
}

const JOUR = 86_400_000;
/** Du premier au dernier jour, les deux comptés. */
export const joursNotes = (du: string, au: string): number => Math.max(1, Math.round((Date.parse(au) - Date.parse(du)) / JOUR) + 1);

export interface Bilan {
  jours: number;
  /** Par sorte : combien de fois, le total et la plus longue, en minutes. */
  par: Record<Coupee, { fois: number; minutes: number; longue: number }>;
}
export function bilanDuCarnet(coupures: readonly Pick<Coupure, 'quoi' | 'minutes'>[], du: string, au: string): Bilan {
  const de = (quoi: Coupee) => {
    const siennes = coupures.filter((c) => c.quoi === quoi).map((c) => c.minutes);
    return { fois: siennes.length, minutes: siennes.reduce((t, n) => t + n, 0), longue: Math.max(0, ...siennes) };
  };
  return { jours: joursNotes(du, au), par: { courant: de('courant'), eau: de('eau') } };
}

export type SaisieCoupure = Record<'quoi' | 'date' | 'debut' | 'fin', string>;
const enMinutes = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
const HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Une coupure écrite après coup. Finie « avant » de commencer, elle a passé minuit. */
export function verifierCoupure(s: SaisieCoupure, aujourdhui: string): { coupure: Omit<Coupure, 'id'> } | { erreurs: Partial<Record<keyof SaisieCoupure, string>> } {
  const erreurs: Partial<Record<keyof SaisieCoupure, string>> = {};
  if (!COUPEES.some((c) => c.id === s.quoi)) erreurs.quoi = "Choisis le courant ou l'eau.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date) || s.date > aujourdhui) erreurs.date = 'La date ne peut pas être dans le futur.';
  if (!HEURE.test(s.debut)) erreurs.debut = "Écris l'heure de départ.";
  if (!HEURE.test(s.fin)) erreurs.fin = "Écris l'heure du retour.";
  else if (s.fin === s.debut) erreurs.fin = "L'heure du retour est la même que celle du départ.";
  if (Object.keys(erreurs).length) return { erreurs };
  const minutes = (enMinutes(s.fin) - enMinutes(s.debut) + 1440) % 1440;
  return { coupure: { quoi: s.quoi as Coupee, date: s.date, heure: s.debut, minutes } };
}

/** Le fichier à envoyer. Sans aucune coupure, une ligne « rien » dit que le carnet a bien été tenu. */
export function fichierDuCarnet(c: Carnet, au: string): string {
  const commun = { carnet: c.id, du: c.depuis, au, commune: c.commune, quartier: c.quartier };
  const lignes = [
    ...c.coupures.map((x) => ({ ...commun, quoi: x.quoi, date: x.date, heure: x.heure, minutes: x.minutes, reseau: '', mbps: '' })),
    ...c.mesures.map((x) => ({ ...commun, quoi: 'vitesse', date: x.date, heure: x.heure, minutes: '', reseau: x.reseau, mbps: String(x.mbps) })),
  ].toSorted((a, b) => `${a.date}${a.heure}`.localeCompare(`${b.date}${b.heure}`));
  return csv(lignes.length ? lignes : [{ ...commun, quoi: 'rien', date: au, heure: '', minutes: '', reseau: '', mbps: '' }]);
}

/** Ce que nos carnets disent d'une commune. */
export interface CoupuresDUneCommune {
  commune: string;
  /** Les carnets tenus assez longtemps. */
  carnets: number;
  /** null : pas encore assez de carnets. En heures pour 30 jours, au milieu des carnets. */
  heures: Record<Coupee, number> | null;
  fois: Record<Coupee, number> | null;
  /** null : pas encore assez de mesures. En Mb/s, au milieu. */
  mbps: number | null;
  mesures: number;
}
export function nosCoupures({ cherchees, carnets, vitesses }: NosCoupures, { coupures: regle }: Pick<Releves['regles'], 'coupures'>): CoupuresDUneCommune[] {
  return [...new Set([...cherchees, ...carnets.map((c) => c.commune), ...vitesses.map((v) => v.commune)])].map((commune) => {
    const siens = carnets.filter((c) => c.commune === commune).map((c) => bilanDuCarnet(c.coupures, c.du, c.au)).filter((b) => b.jours >= regle.jours);
    const mesures = vitesses.filter((v) => v.commune === commune).map((v) => v.mbps);
    const assez = siens.length >= regle.carnets;
    const mois = (f: (b: Bilan) => number) => milieu(siens.map((b) => (f(b) / b.jours) * 30));
    return {
      commune,
      carnets: siens.length,
      heures: assez ? { courant: mois((b) => b.par.courant.minutes / 60), eau: mois((b) => b.par.eau.minutes / 60) } : null,
      fois: assez ? { courant: mois((b) => b.par.courant.fois), eau: mois((b) => b.par.eau.fois) } : null,
      mbps: mesures.length >= regle.vitesses ? milieu(mesures) : null,
      mesures: mesures.length,
    };
  });
}

export interface BasesDuQuartier {
  quartier: Quartier;
  aPied: APied;
}

export function listeQuartier({ quartier: q, aPied }: BasesDuQuartier): ChiffreDePage[] {
  const ligne = (id: string, nom: string, valeur: string, detail: string, mots: string, lien: string, preuve: PreuvePrix, sorte: ChiffreDePage['sorte'] = 'Petite donnée'): ChiffreDePage => ({ id, nom, valeur, detail, mots: `quartier ${mots}`, lien, sorte, date: preuve.debut, preuve });
  const marche = preuveAPied(aPied);
  return [
    ligne('courant', 'Le courant coupé, en un an', `${nombre(q.courant.heures, 1)}${INSECABLE}heures`, `en moyenne, dans tout le pays, en ${q.courant.debut}. En ${q.courant.avant.annee}${INSECABLE}: ${q.courant.avant.heures} heures`, 'coupure électricité délestage cie panne', '#courant', q.courant),
    ligne('courant-but', `Le courant coupé, prévu pour ${q.courant.but.annee}`, `${q.courant.but.heures}${INSECABLE}heures`, "par an, c'est l'objectif de l'État", 'coupure électricité délestage objectif', '#courant', q.courant),
    ligne('ordures', 'Les ordures à Abidjan, par jour', `${nombre(q.ordures.tonnes[0])} à ${nombre(q.ordures.tonnes[1])}${INSECABLE}tonnes`, "produites dans tout le district, d'après le ministre", 'poubelle déchets salubrité ramassage', '#ordures', q.ordures),
    ligne('pluie', 'Les endroits à risque quand il pleut', nombre(somme(q.pluie.communes, (c) => c.sites)), "à Abidjan, d'après la liste du District", 'inondation pluie eau monte glissement terrain', '#pluie', q.pluie),
    ...q.pluie.communes.map((c) => ligne(`pluie-${c.nom}`, `Endroits à risque quand il pleut, ${c.nom}`, nombre(c.sites), "inondation, terre qui glisse ou qui tombe, d'après le District", `inondation pluie eau monte ${c.nom}`, '#pluie', q.pluie)),
    ligne('bruit', 'Les plaintes pour le bruit', nombre(q.bruit.plaintes), 'reçues par le ministère, de septembre 2011 à décembre 2022', 'nuisance sonore maquis église musique', '#bruit', q.bruit),
    ligne('bruit-nuit', "L'amende pour le bruit, la nuit", `${nombre(q.bruit.amende.nuit[0])} à ${francs(q.bruit.amende.nuit[1])}`, 'contravention de deuxième classe', 'nuisance sonore tapage nocturne plainte', '#bruit', q.bruit),
    ligne('bruit-jour', "L'amende pour le bruit, le jour", `${nombre(q.bruit.amende.jour[0])} à ${francs(q.bruit.amende.jour[1])}`, 'contravention de première classe', 'nuisance sonore plainte', '#bruit', q.bruit),
    ligne('lumiere', "Les lampes de rue à changer à Abidjan", nombre(q.lumiere.a_changer), 'environ, par des lampes qui consomment moins', 'éclairage public lampadaire rue nuit', '#lumiere', q.lumiere),
    ...q.reseau.operateurs.flatMap((o) => [
      ligne(`debit-${o.id}`, `La vitesse d'internet, ${o.nom}`, debit(o.debit), "en moyenne, dans tout le pays, mesurée par l'ARTCI en juin 2024", `débit réseau mobile téléphone ${o.nom}`, '#reseau', q.reseau),
      ligne(`voix-${o.id}`, `Les appels de mauvaise qualité, ${o.nom}`, `${nombre(o.mauvais, 1)}${INSECABLE}%`, "mesurés par l'ARTCI en juin 2024. La règle : moins de 2", `réseau mobile téléphone voix ${o.nom}`, '#reseau', q.reseau),
    ]),
    ...aPied.communes.flatMap((c) =>
      CIBLES.map((x) => ligne(`marche-${c.nom}-${x.id}`, `À pied, ${c.nom}, ${x.court.toLowerCase()}`, marcher(c.milieu[x.id]), `ou moins, pour la moitié des rues ${aCommune(c.nom)}. ${c.loin[x.id]}${INSECABLE}% des rues sont à plus d'un quart d'heure`, `distance marche minutes ${x.mots}`, `?commune=${encodeURIComponent(c.nom)}#a-pied`, marche, 'Notre calcul')),
    ),
  ].map((l) => ({ ...l, id: l.id.toLowerCase().normalize('NFD').replace(/\p{M}/gu, ''), detail: l.detail.replaceAll(' :', `${INSECABLE}:`) }));
}

export const parLePlusLoin = (cible: CibleAPied) => decroissant<APied['communes'][number]>((c) => c.milieu[cible]);

export const MOTS = [
  { id: 'mbs', nom: 'Mb/s', texte: "Mégabits par seconde : la vitesse d'internet. Avec 5, une vidéo passe bien. Avec moins de 1, même une photo traîne." },
  { id: 'a-risque', nom: 'Endroit à risque', texte: "Un lieu où l'eau monte, où la terre glisse ou peut tomber quand il pleut fort. La liste est faite par le District." },
  { id: 'coupure', nom: 'Temps moyen de coupure', texte: "Les heures sans courant dans l'année, pour un client moyen. Certains quartiers en ont beaucoup plus, d'autres presque pas." },
].map((m) => ({ ...m, texte: m.texte.replaceAll(' :', `${INSECABLE}:`) }));
