/** Les séries de fiches : un métier, un plat, une maladie. Toutes les fiches d'une série ont la même forme. */
import { INSECABLE } from '../contenu/format';
import { charger, chargerFiches } from '../data/chargement';
import type { FichierDeFiches, PreuvePrix } from '../data/types';
import type { ChiffreDePage } from './catalogue';
import { normaliser } from './recherche';

export interface FaitDeFiche {
  valeur: string;
  detail?: string;
  preuve: PreuvePrix;
}

/** Un petit bloc : une phrase, des lignes ou des étapes. */
export interface BlocDeFiche {
  titre: string;
  texte?: string;
  /** [nom, valeur] */
  lignes?: readonly (readonly [string, string])[];
  etapes?: readonly string[];
  preuve: PreuvePrix;
}

export interface Fiche {
  id: string;
  nom: string;
  /** Une phrase, sous le titre. */
  phrase: string;
  groupe: string;
  /** Les mots de tous les jours, pour la recherche. */
  mots: string;
  /** Les trois faits de la série, dans l'ordre. null : n.d. */
  faits: readonly (FaitDeFiche | null)[];
  blocs: readonly BlocDeFiche[];
}

export interface Serie {
  id: string;
  /** « Les métiers » : le titre de la liste. */
  nom: string;
  /** « Tous les métiers » : le lien, au bas d'une fiche. */
  tous: string;
  /** La page du menu qui porte la liste. Ses fiches s'ouvrent dessous : « /metiers/garba ». */
  page: string;
  chemin: string;
  /** La place de la liste dans sa page. */
  ancre: string;
  /** Les trois faits, toujours les mêmes, toujours dans cet ordre. */
  faits: readonly [string, string, string];
  /** Le filtre de la liste, gardé dans l'adresse. */
  filtre: { nom: string; parametre: string; groupes: readonly { id: string; nom: string }[] };
  /** On vient sur la page pour ses fiches : la liste passe avant les blocs. */
  dAbord?: true;
  /** Ce que tape quelqu'un qui cherche toute la série. */
  mots: string;
  /** Les fiches qui viennent d'un autre fichier. Les autres sont dans `donnees/fiches/<id>.json`. */
  autres?: () => Promise<Fiche[]>;
  /** Des blocs calculés par le site, ajoutés à certaines fiches : une recette, son prix. */
  blocs?: () => Promise<Record<string, BlocDeFiche>>;
  /** Leurs chiffres, pour la recherche et le catalogue. */
  chiffres?: () => Promise<ChiffreDePage[]>;
}

/** Une série de plus : une entrée ici, un fichier dans `donnees/fiches/`. Une fiche de plus : ses données, et rien d'autre. */
export const SERIES: readonly Serie[] = [
  {
    id: 'plats',
    nom: 'Les plats du pays',
    tous: 'Tous les plats',
    page: 'plats',
    chemin: '/plats',
    ancre: 'plats-du-pays',
    faits: ['De quoi c’est fait', 'Avec quoi ça se mange', 'D’où ça vient'],
    filtre: {
      nom: 'Une famille de plats',
      parametre: 'base',
      groupes: [
        { id: 'manioc', nom: 'Manioc' },
        { id: 'banane', nom: 'Banane' },
        { id: 'cereales', nom: 'Riz et maïs' },
        { id: 'sauces', nom: 'Sauces' },
        { id: 'viandes', nom: 'Viandes' },
      ],
    },
    mots: 'plat plats cuisine recette manger nourriture',
    blocs: async () => (await import('./recettes')).blocsDesRecettes({ recettes: await charger('recettes'), marche: await charger('prix-marche') }),
    chiffres: async () => (await import('./recettes')).listeRecettes({ recettes: await charger('recettes'), marche: await charger('prix-marche') }, (await chargerFiches('plats'))!.fiches),
  },
  {
    id: 'metiers',
    nom: 'Les fiches des métiers',
    tous: 'Tous les métiers',
    page: 'metiers',
    chemin: '/metiers',
    ancre: 'fiches',
    faits: ['La paie', 'Les études', 'Où l’exercer'],
    filtre: {
      nom: 'Une sorte de métier',
      parametre: 'sorte',
      groupes: [
        { id: 'manger', nom: 'Faire à manger' },
        { id: 'vendre', nom: 'Vendre' },
        { id: 'route', nom: 'Sur la route' },
        { id: 'mains', nom: 'De ses mains' },
      ],
    },
    mots: 'métier métiers travail boulot gagner débrouille',
    autres: async () => (await import('./metiers')).fichesDesMetiers((await charger('metiers')).metiers, await charger('travail')),
  },
  {
    id: 'fiches-metiers',
    nom: 'Les métiers, un par un',
    tous: 'Tous les métiers salariés',
    page: 'fiches-metiers',
    chemin: '/les-metiers',
    ancre: 'fiches',
    faits: ['La paie', 'Les études', 'Où l’exercer'],
    filtre: {
      nom: 'Une sorte de métier',
      parametre: 'sorte',
      groupes: [
        { id: 'ecole', nom: 'Enseigner' },
        { id: 'soigner', nom: 'Soigner' },
        { id: 'uniforme', nom: 'Les corps habillés' },
        { id: 'bureau', nom: 'Au bureau' },
        { id: 'technique', nom: 'Technique' },
        { id: 'mains', nom: 'De ses mains' },
        { id: 'service', nom: 'Magasin et sécurité' },
      ],
    },
    mots: 'métier métiers travail profession salaire paie devenir',
  },
  {
    id: 'gestes',
    nom: 'Les gestes qui sauvent',
    tous: 'Tous les gestes qui sauvent',
    page: 'numeros-utiles',
    chemin: '/numeros-utiles',
    ancre: 'gestes',
    faits: ['Le premier geste', 'À ne pas faire', 'Qui appeler'],
    filtre: {
      nom: 'Une sorte de danger',
      parametre: 'danger',
      groupes: [
        { id: 'respire', nom: 'Il respire mal' },
        { id: 'blessure', nom: 'Une blessure' },
        { id: 'accident', nom: 'Un accident' },
        { id: 'malaise', nom: 'Un malaise' },
        { id: 'morsure', nom: 'Une morsure' },
      ],
    },
    mots: 'geste gestes qui sauvent premiers secours secourisme urgence',
  },
  {
    id: 'maladies',
    nom: 'Les maladies, une par une',
    tous: 'Toutes les maladies',
    page: 'maladies',
    chemin: '/maladies',
    ancre: 'fiches',
    faits: ['Comment on l’attrape', 'Les signes', 'En Côte d’Ivoire'],
    filtre: {
      nom: 'Une sorte de maladie',
      parametre: 'sorte',
      groupes: [
        { id: 'moustiques', nom: 'Les moustiques' },
        { id: 'eau', nom: 'L’eau et la nourriture' },
        { id: 'contact', nom: 'D’une personne à l’autre' },
        { id: 'longue', nom: 'Pour longtemps' },
      ],
    },
    mots: 'maladie maladies symptômes signes soigner',
  },
  {
    id: 'problemes',
    nom: 'Un problème, une fiche',
    tous: 'Tous les problèmes',
    page: 'droits',
    chemin: '/droits',
    ancre: 'fiches',
    dAbord: true,
    faits: ['Le premier geste', 'Qui aller voir', 'Le délai'],
    filtre: {
      nom: 'Une sorte de problème',
      parametre: 'sorte',
      groupes: [
        { id: 'maison', nom: 'La maison' },
        { id: 'travail', nom: 'Le travail' },
        { id: 'argent', nom: 'L’argent' },
        { id: 'police', nom: 'Vol et police' },
        { id: 'famille', nom: 'La famille' },
        { id: 'bureaux', nom: 'Bureaux et journaux' },
      ],
    },
    mots: 'problème problèmes que faire recours litige aide',
  },
  {
    id: 'concours',
    nom: 'Les concours, un par un',
    tous: 'Tous les concours',
    page: 'concours',
    chemin: '/concours',
    ancre: 'fiches',
    faits: ['Qui peut le passer', 'Ce que ça coûte', 'Places et candidats'],
    filtre: {
      nom: 'Une sorte de concours',
      parametre: 'sorte',
      groupes: [
        { id: 'etat', nom: 'Les bureaux de l’État' },
        { id: 'uniforme', nom: 'Les corps habillés' },
        { id: 'soigner', nom: 'Soigner' },
        { id: 'enseigner', nom: 'Enseigner' },
        { id: 'ecole', nom: 'Les grandes écoles' },
      ],
    },
    mots: 'concours examen entrée inscription',
  },
  {
    id: 'filieres',
    nom: 'Après le bac, filière par filière',
    tous: 'Toutes les filières',
    page: 'etudes',
    chemin: '/etudes',
    ancre: 'filieres',
    faits: ['Combien d’années', 'Quel bac', 'Où ça mène'],
    filtre: {
      nom: 'Une sorte d’études',
      parametre: 'sorte',
      groupes: [
        { id: 'court', nom: 'Deux ans, le BTS' },
        { id: 'droit', nom: 'Droit et économie' },
        { id: 'lettres', nom: 'Lettres et société' },
        { id: 'sciences', nom: 'Sciences' },
        { id: 'sante', nom: 'Santé' },
      ],
    },
    mots: 'filière filières études après le bac orientation université licence',
  },
];

/** Une fiche n'ouvre que si on connaît au moins deux de ses trois faits. */
export const ouverte = ({ faits }: Pick<Fiche, 'faits'>): boolean => faits.filter(Boolean).length >= 2;

/** Le fichier écrit chaque source une seule fois, sous un nom court. Ici, chaque fait retrouve les siennes. */
export function lireFiches({ sources, fiches, ...commun }: FichierDeFiches): Fiche[] {
  return fiches.map(({ sources: siennes, fiabilite, debut, ...f }) => {
    const preuve = (les: readonly string[] = siennes): PreuvePrix => ({ ...commun, debut: debut ?? commun.debut, fiabilite: fiabilite ?? commun.fiabilite, sources: les.map((s) => sources[s]!) });
    return { ...f, faits: f.faits.map((x) => x && { ...x, preuve: preuve(x.sources) }), blocs: f.blocs.map((b) => ({ ...b, preuve: preuve(b.sources) })) };
  });
}

const lues = new Map<string, Promise<Fiche[]>>();
/** Les fiches ouvertes d'une série, par ordre alphabétique. */
export function ouvrirSerie(serie: Serie): Promise<Fiche[]> {
  if (!lues.has(serie.id)) {
    const lecture = Promise.all([chargerFiches(serie.id), serie.autres?.() ?? [], serie.blocs?.() ?? {}]).then(([fichier, autres, blocs]: [FichierDeFiches | null, Fiche[], Record<string, BlocDeFiche>]) => [...(fichier ? lireFiches(fichier) : []), ...autres].map((f) => (blocs[f.id] ? { ...f, blocs: [blocs[f.id]!, ...f.blocs] } : f)).filter(ouverte).toSorted((a, b) => a.nom.localeCompare(b.nom, 'fr')));
    lues.set(serie.id, lecture);
    // Sans réseau, on pourra réessayer.
    lecture.catch(() => lues.delete(serie.id));
  }
  return lues.get(serie.id)!;
}

export const cheminFiche = (serie: Pick<Serie, 'chemin'>, id: string): string => `${serie.chemin}/${id}`;

/** Trois fiches proches : la même famille d'abord, puis les suivantes de la liste. */
export function proches(fiches: readonly Fiche[], fiche: Fiche): Fiche[] {
  const ici = fiches.indexOf(fiche);
  const autres = [...fiches.slice(ici + 1), ...fiches.slice(0, ici)];
  return [...autres.filter((f) => f.groupe === fiche.groupe), ...autres.filter((f) => f.groupe !== fiche.groupe)].slice(0, 3);
}

const premier = (t: string) => `${t[0]!.toLowerCase()}${t.slice(1)}`;

/** Les faits connus d'une série, pour la recherche et le catalogue. Les fiches venues d'un autre fichier y sont déjà. */
export async function listeFiches(serie: Serie): Promise<ChiffreDePage[]> {
  const fichier = await chargerFiches(serie.id);
  const faits = (fichier ? lireFiches(fichier).filter(ouverte) : []).flatMap((f) =>
    f.faits.flatMap((x, i) =>
      x
        ? [
            {
              id: `${f.id}-${i}`,
              nom: `${f.nom}, ${premier(serie.faits[i]!)}`,
              valeur: x.valeur,
              detail: (x.detail ?? f.phrase).replace(/\.$/, '').replaceAll(' :', `${INSECABLE}:`),
              mots: `${serie.mots} ${f.mots}`,
              lien: `/${f.id}`,
              sorte: 'Petite donnée' as const,
              date: x.preuve.debut,
              preuve: x.preuve,
            },
          ]
        : [],
    ),
  );
  return [...faits, ...((await serie.chiffres?.()) ?? [])];
}

/** Le texte dans lequel on cherche une fiche. Sans le troisième fait, un lieu : « Yopougon » ne doit pas donner le garba. */
export const texteDeFiche = (serie: Serie, f: Fiche): string => normaliser([serie.mots, f.nom, f.mots, f.phrase, serie.filtre.groupes.find((g) => g.id === f.groupe)?.nom, ...f.faits.slice(0, 2).map((x) => x && `${x.valeur} ${x.detail ?? ''}`)].join(' '));
