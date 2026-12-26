/** Les districts, les régions et les départements du pays, avec leurs contours. */
import { INSECABLE } from '../contenu/format';
import { charger } from '../data/chargement';
import type { Pays as Limites, Point, Population, PreuvePrix } from '../data/types';
import { nombre, somme } from '../domaines/outils';
import { CHEMIN_PAYS } from '../domaines/registre';
import { eclaircir, NUANCES } from './couleurs';
import { dedansTout, type Cadre } from './projection';

export type Niveau = 'districts' | 'regions' | 'departements';

/** Du plus grand au plus petit : chaque niveau découpe le précédent. */
export const NIVEAUX: readonly { id: Niveau; nom: string; un: string }[] = [
  { id: 'districts', nom: 'Districts', un: 'District' },
  { id: 'regions', nom: 'Régions', un: 'Région' },
  { id: 'departements', nom: 'Départements', un: 'Département' },
];

export interface Lieu {
  /** Unique sur la carte : « regions/poro ». */
  cle: string;
  id: string;
  niveau: Niveau;
  nom: string;
  /** « District autonome », « Région »… */
  sorte: string;
  chef_lieu: string | null;
  habitants: number;
  en_2014: number;
  superficie: number;
  parent: Lieu | null;
  enfants: Lieu[];
  /** Déjà projetés. */
  contours: Point[][];
  trace: string;
  cadre: Cadre;
  /** Le point le plus loin des bords : la place du nom. */
  centre: Point;
  couleur: string;
  /** 1 pour le plus peuplé de son niveau. */
  rang: number;
}

export interface Pays {
  lieux: Record<Niveau, Lieu[]>;
  /** Les limites tracées une seule fois, de la plus fine à la plus forte. */
  limites: Record<Niveau | 'frontiere', string>;
  chefsLieux: { nom: string; p: Point }[];
  cadre: Cadre;
  population: PreuvePrix;
  decoupage: Limites;
}

const OUEST = -8.7;
const NORD = 10.8;
/** Choisi pour que le zoom le plus fort de la carte s'arrête avant que les contours simplifiés se voient. */
const PAR_DEGRE = 12;
const RESSERRE = Math.cos((7.5 * Math.PI) / 180);

export const placerSurLePays = ([lon, lat]: Point): Point => [(lon - OUEST) * RESSERRE * PAR_DEGRE, (NORD - lat) * PAR_DEGRE];

export const tracer = (contours: readonly (readonly Point[])[], ferme = true): string =>
  contours.map((c) => c.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(3)} ${y.toFixed(3)}`).join('') + (ferme ? 'z' : '')).join('');

/** Deux districts voisins ne se ressemblent jamais. */
const COULEURS: Record<string, string> = {
  abidjan: '#d9666f',
  yamoussoukro: '#f79f5e',
  'bas-sassandra': '#cfa078',
  comoe: '#a68cd8',
  denguele: '#f79f5e',
  'goh-djiboua': '#c3a5e3',
  lacs: '#93c44f',
  lagunes: '#f0bd4a',
  montagnes: '#63c0a8',
  'sassandra-marahoue': '#ee8dbb',
  savanes: '#f5d34f',
  'vallee-du-bandama': '#84a7e6',
  woroba: '#b9d56b',
  zanzan: '#e8806d',
};

const cadreDe = (contours: readonly (readonly Point[])[]): Cadre => {
  const xs = contours.flatMap((c) => c.map((p) => p[0]));
  const ys = contours.flatMap((c) => c.map((p) => p[1]));
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, l: Math.max(...xs) - x, h: Math.max(...ys) - y };
};

/** Met bout à bout les limites d'un lieu jusqu'à fermer ses contours. */
export function assembler(limites: readonly (readonly Point[])[]): Point[][] {
  const cle = (p: Point) => p.join();
  const bouts = new Map<string, Set<readonly Point[]>>();
  const noter = (p: Point, l: readonly Point[]) => bouts.set(cle(p), (bouts.get(cle(p)) ?? new Set()).add(l));
  for (const l of limites) {
    noter(l[0]!, l);
    noter(l.at(-1)!, l);
  }
  const restent = new Set(limites);
  const contours: Point[][] = [];
  for (const depart of limites) {
    if (!restent.delete(depart)) continue;
    const contour = [...depart];
    while (cle(contour.at(-1)!) !== cle(contour[0]!)) {
      const bout = cle(contour.at(-1)!);
      const suite = [...bouts.get(bout)!].find((l) => restent.has(l));
      if (!suite) break;
      restent.delete(suite);
      contour.push(...(cle(suite[0]!) === bout ? suite : suite.toReversed()).slice(1));
    }
    contours.push(contour);
  }
  return contours;
}

const auBord = ([x, y]: Point, contours: readonly (readonly Point[])[]): number => {
  let pres = Infinity;
  for (const c of contours)
    for (let i = 1; i < c.length; i++) {
      const [x1, y1] = c[i - 1]!;
      const [dx, dy] = [c[i]![0] - x1, c[i]![1] - y1];
      const t = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1)));
      pres = Math.min(pres, Math.hypot(x - x1 - t * dx, y - y1 - t * dy));
    }
  return pres;
};

const PAS = 14;
function milieuDe(contours: Point[][], c: Cadre): Point {
  let [mieux, loin]: [Point, number] = [[c.x + c.l / 2, c.y + c.h / 2], -1];
  for (let i = 1; i < PAS; i++)
    for (let j = 1; j < PAS; j++) {
      const p: Point = [c.x + (c.l * i) / PAS, c.y + (c.h * j) / PAS];
      if (!dedansTout(p, contours)) continue;
      const d = auBord(p, contours);
      if (d > loin) [mieux, loin] = [p, d];
    }
  return mieux;
}

export function construirePays(carte: Limites, { regions, villes }: Population): Pays {
  const { districts, departements } = carte;
  const districtDe = new Map(districts.flatMap((d) => d.regions.map((r) => [r, d] as const)));
  const arcs = carte.limites.map(([a, b, x = 0, y = 0, ...suite]) => {
    let [lon, lat] = [x, y];
    const points: Point[] = [placerSurLePays([lon / 1000, lat / 1000])];
    for (let i = 0; i < suite.length; i += 2) {
      lon += suite[i]!;
      lat += suite[i + 1]!;
      points.push(placerSurLePays([lon / 1000, lat / 1000]));
    }
    return { cotes: [a!, b!].map((i) => departements[i] ?? null), points };
  });
  type Cote = (typeof arcs)[number]['cotes'][number];
  const appartenance: Record<Niveau, (d: Cote) => string | null> = {
    districts: (d) => d && districtDe.get(d.region)!.id,
    regions: (d) => d && d.region,
    departements: (d) => d && d.id,
  };
  const separe = (niveau: Niveau) => arcs.filter(({ cotes }) => appartenance[niveau](cotes[0]!) !== appartenance[niveau](cotes[1]!));

  /** Les nuances séparent deux voisins du même district. */
  function nuancer(niveau: Niveau, lieux: Lieu[]) {
    const voisins = new Map<string, Set<string>>();
    for (const { cotes } of separe(niveau)) {
      const [a, b] = cotes.map(appartenance[niveau]);
      if (!a || !b) continue;
      voisins.set(a, (voisins.get(a) ?? new Set()).add(b));
      voisins.set(b, (voisins.get(b) ?? new Set()).add(a));
    }
    const district = new Map(lieux.map((l) => [l.id, l.couleur]));
    const prises = new Map<string, number>();
    for (const l of lieux) {
      const autour = new Set([...(voisins.get(l.id) ?? [])].filter((v) => district.get(v) === district.get(l.id)).map((v) => prises.get(v)));
      const n = NUANCES.findIndex((_, i) => !autour.has(i));
      prises.set(l.id, Math.max(0, n));
      l.couleur = eclaircir(l.couleur, NUANCES[Math.max(0, n)]!);
    }
  }

  function dessiner(niveau: Niveau, faits: (Pick<Lieu, 'id' | 'nom' | 'sorte' | 'chef_lieu' | 'habitants' | 'en_2014' | 'superficie' | 'parent'> & { district: string })[]): Lieu[] {
    const siens = new Map<string, Point[][]>();
    for (const { cotes, points } of separe(niveau))
      for (const id of cotes.map(appartenance[niveau])) if (id) siens.set(id, [...(siens.get(id) ?? []), points]);
    const ordre = faits.toSorted((a, b) => b.habitants - a.habitants);
    const lieux = faits.map(({ district, ...f }): Lieu => {
      const contours = assembler(siens.get(f.id)!);
      const cadre = cadreDe(contours);
      return { ...f, cle: `${niveau}/${f.id}`, niveau, enfants: [], contours, trace: tracer(contours), cadre, centre: milieuDe(contours, cadre), couleur: COULEURS[district]!, rang: ordre.findIndex((o) => o.id === f.id) + 1 };
    });
    for (const l of lieux) l.parent?.enfants.push(l);
    if (niveau !== 'districts') nuancer(niveau, lieux);
    return lieux;
  }

  const total = (ids: readonly string[], champ: 'habitants' | 'en_2014' | 'superficie') => somme(regions.liste.filter((r) => ids.includes(r.id)), (r) => r[champ]);
  const D = dessiner(
    'districts',
    districts.map((d) => ({ id: d.id, nom: d.nom, sorte: d.supprime_le ? 'District' : 'District autonome', chef_lieu: d.chef_lieu, habitants: total(d.regions, 'habitants'), en_2014: total(d.regions, 'en_2014'), superficie: total(d.regions, 'superficie'), parent: null, district: d.id })),
  );
  const R = dessiner(
    'regions',
    regions.liste.map((r) => {
      const district = districtDe.get(r.id)!.id;
      return { id: r.id, nom: r.nom, sorte: r.autonome ? 'District autonome' : 'Région', chef_lieu: r.chef_lieu, habitants: r.habitants, en_2014: r.en_2014, superficie: r.superficie, parent: D.find((d) => d.id === district)!, district };
    }),
  );
  const P = dessiner(
    'departements',
    departements.map((d) => ({ id: d.id, nom: d.nom, sorte: 'Département', chef_lieu: null, habitants: d.habitants, en_2014: d.en_2014, superficie: d.superficie, parent: R.find((r) => r.id === d.region)!, district: districtDe.get(d.region)!.id })),
  );
  for (const l of [...D, ...R, ...P]) l.enfants.sort((a, b) => b.habitants - a.habitants);
  const bord = arcs.filter(({ cotes }) => cotes.includes(null)).map((a) => a.points);
  const interieur = (niveau: Niveau) => tracer(separe(niveau).filter(({ cotes }) => !cotes.includes(null)).map((a) => a.points), false);
  return {
    lieux: { districts: D, regions: R, departements: P },
    limites: { districts: interieur('districts'), regions: interieur('regions'), departements: interieur('departements'), frontiere: tracer(bord, false) },
    chefsLieux: regions.liste.filter((r) => carte.chefs_lieux[r.id]).map((r) => ({ nom: r.chef_lieu, p: placerSurLePays(carte.chefs_lieux[r.id]!) })),
    cadre: cadreDe(bord),
    population: villes,
    decoupage: carte,
  };
}

let pret: Promise<Pays> | null = null;
export const ouvrirPays = (): Promise<Pays> => (pret ??= Promise.all([charger('pays'), charger('population')]).then(([carte, population]) => construirePays(carte, population)));

/** Ce que peuvent dire les couleurs. Pour ajouter une mesure : une entrée ici. */
export interface MesurePays {
  id: string;
  nom: string;
  unite: string;
  valeur: (l: Lieu) => number;
  ecrire: (n: number) => string;
  /** Début de chaque tranche, après la première. */
  seuils: Record<Niveau, readonly [number, number, number, number]>;
}

const DENSITES = [25, 50, 100, 200] as const;
const HAUSSES = [0, 15, 30, 45] as const;
export const signe = (n: number): string => `${n > 0 ? '+' : n < 0 ? '−' : ''}${nombre(Math.abs(n))}${INSECABLE}%`;

export const MESURES_PAYS: readonly MesurePays[] = [
  {
    id: 'habitants',
    nom: 'Habitants',
    unite: 'Habitants fin 2021',
    valeur: (l) => l.habitants,
    ecrire: nombre,
    seuils: { districts: [1_000_000, 1_500_000, 2_000_000, 2_500_000], regions: [300_000, 500_000, 750_000, 1_000_000], departements: [75_000, 125_000, 200_000, 400_000] },
  },
  {
    id: 'densite',
    nom: 'Au km²',
    unite: 'Habitants au km²',
    valeur: (l) => Math.round(l.habitants / l.superficie),
    ecrire: nombre,
    seuils: { districts: DENSITES, regions: DENSITES, departements: DENSITES },
  },
  {
    id: 'evolution',
    nom: 'Depuis 2014',
    unite: 'Habitants en plus ou en moins, 2014-2021',
    valeur: (l) => Math.round((l.habitants / l.en_2014 - 1) * 100),
    ecrire: signe,
    seuils: { districts: HAUSSES, regions: HAUSSES, departements: HAUSSES },
  },
];

export const trancheDe = (m: MesurePays, l: Lieu): number => m.seuils[l.niveau].filter((s) => m.valeur(l) >= s).length;

export function nomDeTranche(m: MesurePays, niveau: Niveau, i: number): string {
  const s = m.seuils[niveau];
  if (i === 0) return s[0] === 0 ? 'En baisse' : `Moins de ${m.ecrire(s[0])}`;
  return i === s.length ? `${m.ecrire(s[i - 1]!)} et plus` : `${m.ecrire(s[i - 1]!)} à ${m.ecrire(s[i]!)}`;
}

/** L'adresse d'un lieu : une région a sa page, un département s'ouvre dans la sienne, un district sur la carte. */
export const cheminLieu = ({ niveau, id, parent }: Lieu): string =>
  niveau === 'districts' ? `${CHEMIN_PAYS}?niveau=districts&lieu=${id}#carte` : niveau === 'regions' ? `${CHEMIN_PAYS}/${id}` : `${CHEMIN_PAYS}/${parent!.id}?departement=${id}`;
