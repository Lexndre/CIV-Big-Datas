import { charger } from '../data/chargement';
import type { CarteAbidjan, Decret, Point, QuartierCarte, ServiceCarte } from '../data/types';
import { champ, champNombre, decroissant, enregistrements, grouper, nombre, pourcent, somme, texteOu } from '../domaines/outils';
import { normaliser } from '../domaines/recherche';
import { CHEMIN_ABIDJAN } from '../domaines/registre';
import type { Fait, Liste } from '../domaines/types';
import { NUANCES } from './couleurs';
import { dedansTout, projeter } from './projection';

export interface Quartier extends QuartierCarte {
  /** Position sur la carte. */
  p: Point;
  nuance: number;
  /** Le grand quartier qui le contient. */
  parent: Quartier | null;
  /** Nom écrit dans le décret de 1980, s'il y figure. */
  decret: string | null;
  /** Le décret le donne à une autre commune. */
  desaccord: string | null;
  /** Même nom ailleurs, parfois dans la même commune. */
  homonymes: Quartier[];
  /** Commune citée dans le nom, alors qu'il n'y est pas. */
  trompeur: string | null;
}

export interface Service extends ServiceCarte {
  p: Point;
  /** Le quartier dont la surface contient ce lieu. */
  quartier: Quartier | null;
}

/** Ce que la carte doit savoir d'une commune, à Abidjan ou ailleurs. */
export interface CommuneCarte {
  id: string;
  nom: string;
  quartiers: Quartier[];
  services: Service[];
  /** Quartiers cités par une autre source, que la carte ne place pas. */
  nonPlaces: string[];
}

export interface Commune extends CommuneCarte {
  population: number;
  superficie: number;
  terre: number;
  /** Habitants par km² de terre. */
  densite: number;
}

/** Tout ce qu'on peut trouver sur une carte. */
export interface Lieux {
  communes: readonly CommuneCarte[];
  quartiers: readonly Quartier[];
  services: readonly Service[];
}

export interface Abidjan {
  sourcePopulation: string;
  carte: CarteAbidjan;
  decret: Decret;
  communes: Commune[];
  quartiers: Quartier[];
  services: Service[];
  faits: Fait[];
  listes: Liste[];
}

export const GENRES: Record<QuartierCarte['genre'], string> = { quartier: 'Quartier', village: 'Village', cite: 'Cité ou résidence', hameau: 'Hameau' };
export const SERVICES: Record<ServiceCarte['type'], string> = {
  commissariat: 'Police',
  gendarmerie: 'Gendarmerie',
  pompiers: 'Pompiers',
  chu: 'CHU',
  hopital: 'Hôpital',
  centre: 'Centre de santé',
  clinique: 'Clinique ou centre médical',
  grandmarche: 'Grand marché',
  marche: 'Marché',
  gare: 'Gare',
  lagunaire: 'Gare lagunaire',
  arret: 'Petite gare ou compagnie',
  mairie: 'Mairie',
  universite: 'Université ou école publique',
  ecole: 'Autre université ou école',
  pharmacie: 'Pharmacie',
  banque: 'Banque ou microfinance',
  magasin: 'Supermarché ou centre commercial',
};
export const FAMILLES: readonly { id: string; nom: string; exemple: string; types: readonly ServiceCarte['type'][] }[] = [
  { id: 'mairies', nom: 'Mairies', exemple: 'Mairie, commune', types: ['mairie'] },
  { id: 'lieux-de-sante', nom: 'Santé', exemple: 'Hôpital, clinique, quartier', types: ['chu', 'hopital', 'centre', 'clinique'] },
  { id: 'universites', nom: 'Universités et grandes écoles', exemple: 'Université, commune, quartier', types: ['universite', 'ecole'] },
  { id: 'marches', nom: 'Marchés', exemple: 'Marché, commune, quartier', types: ['grandmarche', 'marche'] },
  { id: 'gares', nom: 'Transport', exemple: 'Gare, compagnie, commune', types: ['gare', 'lagunaire', 'arret'] },
  { id: 'police-et-secours', nom: 'Police et secours', exemple: 'Commissariat, commune, quartier', types: ['commissariat', 'gendarmerie', 'pompiers'] },
];
/** Les familles de points que l'on choisit d'afficher, une seule à la fois. */
export const CHOIX: readonly { type: ServiceCarte['type']; nom: string }[] = [
  { type: 'pharmacie', nom: 'Pharmacies' },
  { type: 'banque', nom: 'Banques' },
  { type: 'magasin', nom: 'Supermarchés' },
  { type: 'clinique', nom: 'Cliniques' },
  { type: 'ecole', nom: 'Écoles supérieures' },
  { type: 'marche', nom: 'Petits marchés' },
  { type: 'arret', nom: 'Petites gares' },
];
/** Un lieu nombreux est un simple rond. Les autres ont un dessin. */
export const estRond = (s: Pick<ServiceCarte, 'type'>) => CHOIX.some((c) => c.type === s.type);
export const fiabiliteDe = (s: ServiceCarte) => (s.doute ? 'D' : s.deux ? 'B' : 'C');
export const PRECISIONS = { contour: 'Contour relevé', zone: 'Zone approximative', point: 'Point seulement' };
export const precision = (q: QuartierCarte): string => PRECISIONS[q.trace ? 'contour' : q.zone ? 'zone' : 'point'];

export const idCommune = (nom: string) => `commune-${normaliser(nom).replaceAll(' ', '-')}`;
/** La page d'une commune : « /abidjan/port-bouet ». */
export const cheminCommune = (nom: string) => `${CHEMIN_ABIDJAN}/${normaliser(nom).replaceAll(' ', '-')}`;
export const alphabet = (a: { nom: string }, b: { nom: string }) => a.nom.localeCompare(b.nom, 'fr', { numeric: true });

/** Les quartiers proches reçoivent des nuances différentes. */
function nuancer(quartiers: readonly Quartier[]) {
  const faits: Quartier[] = [];
  for (const q of quartiers) {
    const voisins = faits
      .filter((v) => v.commune === q.commune)
      .map((v) => ({ v, d: Math.hypot(v.p[0] - q.p[0], v.p[1] - q.p[1]) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, NUANCES.length - 1);
    q.nuance = NUANCES.findIndex((_, i) => !voisins.some(({ v }) => v.nuance === i));
    faits.push(q);
  }
}

function lireQuartiers(carte: CarteAbidjan, decret: Decret): Quartier[] {
  const cites = Object.entries(decret.communes).flatMap(([commune, noms]) => noms.map((n) => ({ ...n, commune })));
  const communes = carte.communes.map((c) => ({ nom: c.nom, cle: normaliser(c.nom) }));
  const quartiers = carte.quartiers.map((q): Quartier => {
    // Le décret d'abord dans la même commune, puis ailleurs : c'est alors un désaccord.
    const lignes = cites.filter((c) => c.carte === q.nom);
    const ligne = lignes.find((c) => c.commune === q.commune) ?? lignes[0];
    const mots = ` ${normaliser(q.nom)} `;
    return {
      ...q,
      p: projeter(q.lon, q.lat),
      nuance: 0,
      parent: null,
      decret: ligne?.nom ?? null,
      desaccord: ligne && ligne.commune !== q.commune ? ligne.commune : null,
      homonymes: [],
      trompeur: communes.find((c) => c.nom !== q.commune && mots.includes(` ${c.cle} `))?.nom ?? null,
    };
  });
  const parId = new Map(quartiers.map((q) => [q.id, q]));
  const parNom = grouper(quartiers, (q) => normaliser(q.nom));
  for (const q of quartiers) {
    q.parent = (q.dans && parId.get(q.dans)) || null;
    q.homonymes = parNom.get(normaliser(q.nom))!.filter((v) => v !== q);
  }
  nuancer(quartiers);
  return quartiers;
}

export function lireServices(lieux: readonly ServiceCarte[], quartiers: readonly Quartier[]): Service[] {
  // Du plus précis au moins précis : la cité, le quartier, puis la zone approximative.
  const surfaces = quartiers
    .filter((q) => q.trace ?? q.zone)
    .sort((a, b) => Number(!a.trace) - Number(!b.trace) || Number(!a.parent) - Number(!b.parent))
    .map((q) => ({ q, traces: (q.trace ?? q.zone)!.map((t) => t.map(([x, y]) => projeter(x, y))) }));
  return lieux.map((s) => {
    const p = projeter(s.lon, s.lat);
    return { ...s, p, quartier: surfaces.find(({ q, traces }) => q.commune === s.commune && dedansTout(p, traces))?.q ?? null };
  });
}

async function preparer(): Promise<Abidjan> {
  const [carte, decret, { population }] = await Promise.all([charger('abidjan'), charger('decret-1980'), charger('reperes')]);
  const quartiers = lireQuartiers(carte, decret);
  const services = lireServices(carte.services, quartiers);
  const communes = carte.communes.map(({ nom, superficie, terre }): Commune => {
    // Le tracé d'Anyama contient la sous-préfecture de Brofodoumé, comptée à part au recensement.
    const habitants = somme(nom === 'Anyama' ? ['Anyama', 'Brofodoumé'] : [nom], (n) => population.communes[n]);
    return {
      id: idCommune(nom),
      nom,
      population: habitants,
      superficie,
      terre,
      densite: habitants / terre,
      quartiers: quartiers.filter((q) => q.commune === nom).sort(alphabet),
      services: services.filter((s) => s.commune === nom),
      nonPlaces: (decret.communes[nom] ?? []).filter((q) => q.carte === null).map((q) => q.nom),
    };
  });
  return { sourcePopulation: population.source, carte, decret, communes, quartiers, services, faits: faits(carte, communes, quartiers, population), listes: listes(carte, communes, quartiers, services) };
}

function faits(carte: CarteAbidjan, communes: readonly Commune[], quartiers: readonly Quartier[], population: { source: string }): Fait[] {
  const OSM = { source: carte.source, date: carte.date };
  const calcul = { source: `Calcul : ${population.source} ; ${carte.source}`, date: carte.date };
  const total = somme(communes, (c) => c.superficie);
  const parDensite = [...communes].sort(decroissant((c) => c.densite));
  const [dense, vide] = [parDensite[0]!, parDensite.at(-1)!];
  const parTaille = [...communes].sort(decroissant((c) => c.superficie));
  const [grande, petite] = [parTaille[0]!, parTaille.at(-1)!];
  return [
    { id: 'noms-de-quartiers', valeur: nombre(quartiers.length), texte: 'quartiers, cités et villages sont rattachés à leur commune sur la carte', ...OSM },
    { id: 'cites', valeur: nombre(quartiers.filter((q) => q.genre === 'cite').length), texte: "d'entre eux sont des cités ou des résidences", ...OSM },
    { id: 'eau', valeur: pourcent((total - somme(communes, (c) => c.terre)) / total), texte: "du district d'Abidjan est couvert par l'eau, surtout la lagune Ébrié", ...OSM },
    { id: 'grande-petite', valeur: `${nombre(grande.superficie / petite.superficie)} fois`, texte: `${petite.nom} tiendrait dans ${grande.nom}`, ...OSM },
    { id: 'commune-dense', valeur: nombre(Math.round(dense.densite / 100) * 100), texte: `habitants par km² de terre à ${dense.nom}, la commune la plus serrée`, ...calcul },
    { id: 'commune-etalee', valeur: nombre(vide.densite), texte: `habitants par km² de terre à ${vide.nom}, la commune la plus étalée`, ...calcul },
  ];
}

const origine = (carte: CarteAbidjan) => ({ source: `${carte.source} (${carte.licence})`, collecte_le: carte.date });

/** La page d'une seule commune : son adresse, et le début du nom des fichiers. */
export interface Seule {
  chemin: string;
  fichier: string;
}
const prefixe = (seule?: Seule) => seule?.fichier ?? 'abidjan';
// Sur la page d'une commune, la répéter à chaque ligne ne sert à rien.
const FILTRE_COMMUNE = (seule?: Seule) => (seule ? [] : [{ nom: 'Commune', champ: 'commune' }]);
const COLONNE_COMMUNE = (seule?: Seule) => (seule ? [] : [{ nom: 'Commune', cellule: champ('commune') }]);

/** Les lieux d'une famille, dans tout le district ou dans une commune. */
export function listeLieux(carte: CarteAbidjan, f: (typeof FAMILLES)[number], choix: readonly Service[], seule?: Seule): Liste {
  return {
    id: f.id,
    nom: f.nom,
    exemple: f.exemple,
    fichier: `${prefixe(seule)}-${f.id}`,
    lignes: enregistrements(
      choix.map((s) => ({
        id: s.id,
        nom: s.nom,
        sorte: SERVICES[s.type],
        commune: s.commune,
        quartier: s.quartier?.nom ?? null,
        remarque: s.doute ? `À vérifier : deux positions à ${s.doute} m` : (s.note?.texte ?? null),
        lon: s.lon,
        lat: s.lat,
        ...origine(carte),
        verifie_le: null,
        fiabilite: fiabiliteDe(s),
      })),
    ),
    recherche: ['nom', 'commune', 'quartier'],
    filtres: [...FILTRE_COMMUNE(seule), { nom: 'Sorte', champ: 'sorte' }],
    colonnes: [
      { nom: 'Nom', cellule: (o) => ({ texte: texteOu(o.nom), sous: o.remarque as string | null, lien: `${seule?.chemin ?? CHEMIN_ABIDJAN}#${o.id}` }) },
      { nom: 'Sorte', cellule: champ('sorte') },
      ...COLONNE_COMMUNE(seule),
      { nom: 'Quartier', cellule: (o) => ({ texte: texteOu(o.quartier, '') }) },
      { nom: 'Fiabilité', cellule: champ('fiabilite') },
    ],
  };
}

export function listeQuartiers(carte: CarteAbidjan, quartiers: readonly Quartier[], seule?: Seule): Liste {
  return {
    id: 'quartiers',
    nom: 'Quartiers',
    exemple: seule ? 'Nom du quartier' : 'Quartier, commune',
    fichier: `${prefixe(seule)}-quartiers`,
    lignes: enregistrements(
      quartiers.toSorted(alphabet).map((q) => ({
        id: q.id,
        nom: q.nom,
        commune: q.commune,
        dans: q.parent?.nom ?? null,
        sorte: GENRES[q.genre],
        precision: precision(q),
        autres_noms: q.autres?.join(', ') ?? null,
        decret_1980: q.desaccord ?? (q.decret ? q.commune : null),
        lon: q.lon,
        lat: q.lat,
        ...origine(carte),
      })),
    ),
    recherche: ['nom', 'commune', 'autres_noms', 'dans'],
    filtres: [...FILTRE_COMMUNE(seule), { nom: 'Sorte', champ: 'sorte' }, { nom: 'Précision', champ: 'precision' }],
    colonnes: [
      { nom: 'Quartier', cellule: (o) => ({ texte: texteOu(o.nom), sous: o.autres_noms ? `Aussi écrit : ${o.autres_noms}` : null, lien: `${seule?.chemin ?? CHEMIN_ABIDJAN}#${o.id}` }) },
      ...COLONNE_COMMUNE(seule),
      { nom: 'Fait partie de', cellule: (o) => ({ texte: texteOu(o.dans, '') }) },
      { nom: 'Sorte', cellule: champ('sorte') },
      { nom: 'Précision', cellule: champ('precision') },
    ],
  };
}

function listes(carte: CarteAbidjan, communes: readonly Commune[], quartiers: readonly Quartier[], services: readonly Service[]): Liste[] {
  return [
    listeQuartiers(carte, quartiers),
    ...FAMILLES.map((f) => listeLieux(carte, f, services.filter((s) => f.types.includes(s.type)))),
    {
      id: 'communes',
      nom: 'Communes',
      exemple: 'Commune',
      fichier: 'abidjan-communes',
      lignes: enregistrements(
        communes.map((c) => ({
          id: c.id,
          nom: c.nom,
          note: c.nom === 'Anyama' ? 'Sous-préfecture de Brofodoumé comprise' : null,
          quartiers: c.quartiers.length,
          population_2021: c.population,
          superficie_km2: c.superficie,
          terre_km2: c.terre,
          habitants_par_km2_de_terre: Math.round(c.densite),
          ...origine(carte),
        })),
      ),
      recherche: ['nom'],
      filtres: [],
      colonnes: [
        { nom: 'Commune', cellule: (o) => ({ texte: texteOu(o.nom), sous: o.note as string | null, lien: cheminCommune(o.nom as string) }) },
        { nom: 'Quartiers sur la carte', cellule: champNombre('quartiers') },
        { nom: 'Population 2021', cellule: champNombre('population_2021') },
        { nom: 'Superficie (km²)', cellule: champNombre('superficie_km2') },
        { nom: 'Habitants par km² de terre', cellule: champNombre('habitants_par_km2_de_terre') },
      ],
    },
  ];
}

export interface Reponse {
  cle: string;
  nom: string;
  commune: string;
  /** Précision affichée sous le nom. */
  detail: string | null;
  /** null : le quartier n'est pas placé, on va à sa commune. */
  quartier: Quartier | null;
  service?: Service;
}

/** « À quelle commune appartient… ? » Les noms qui commencent par la demande passent devant. */
export function chercherQuartier({ communes, quartiers, services }: Lieux, demande: string): Reponse[] {
  const d = normaliser(demande).replace(/^quartier (?=.)/, '');
  if (!d) return [];
  const reponses: (Reponse & { rang: number })[] = [];
  const noter = (noms: readonly string[], r: Reponse, apres = 0) => {
    const rangs = noms.map((n) => {
      const c = normaliser(n).replace(/^quartier /, '');
      return c === d ? 0 : c.startsWith(d) ? 1 : ` ${c}`.includes(` ${d}`) ? 2 : c.includes(d) ? 3 : 9;
    });
    const rang = Math.min(...rangs);
    if (rang < 9) reponses.push({ ...r, rang: rang + apres });
  };
  for (const c of communes) {
    noter([c.nom], { cle: c.id, nom: c.nom, commune: c.nom, detail: 'Commune', quartier: null });
    for (const nom of c.nonPlaces) noter([nom], { cle: `${c.id}-${nom}`, nom, commune: c.nom, detail: 'Pas encore placé sur la carte', quartier: null });
  }
  for (const q of quartiers)
    noter([q.nom, ...(q.autres ?? []), ...(q.decret ? [q.decret] : [])], { cle: q.id, nom: q.nom, commune: q.commune, detail: q.parent ? `Dans ${q.parent.nom}` : null, quartier: q });
  // Les lieux viennent après les quartiers. On trouve un commissariat par son numéro, et « chu cocody » sans le « de ».
  for (const s of services) {
    const n = s.numero;
    const autres = n ? [`commissariat ${n}`, ...['e', 'eme', 'ème', ...(n === 1 ? ['er'] : [])].flatMap((f) => [`commissariat du ${n}${f} arrondissement`, `commissariat ${n}${f}`])] : [];
    const court = normaliser(s.nom).replace(/\b(d|de|du|des|la|le|les|l)\b/g, '').replace(/ +/g, ' ');
    noter([s.nom, court, ...autres], { cle: s.id, nom: s.nom, commune: s.commune, detail: s.quartier ? `${SERVICES[s.type]}, vers ${s.quartier.nom}` : SERVICES[s.type], quartier: null, service: s }, 10);
  }
  return reponses.sort((a, b) => a.rang - b.rang || alphabet(a, b));
}

let points: Promise<Service[]> | null = null;
/** Pharmacies, banques et supermarchés. Hors ligne, on pourra redemander. */
export const ouvrirPoints = (): Promise<Service[]> =>
  (points ??= Promise.all([charger('abidjan-points'), ouvrirAbidjan()])
    .then(([lus, { quartiers }]) => lireServices(lus.points, quartiers))
    .catch((e: unknown) => {
      points = null;
      throw e;
    }));

let enMemoire: Promise<Abidjan> | null = null;
/** Prépare la carte une seule fois. */
export const ouvrirAbidjan = (): Promise<Abidjan> => (enMemoire ??= preparer());
