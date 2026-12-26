/** La carte d'une grande ville hors d'Abidjan : une seule commune, avec ses quartiers et ses villages. */
import { chargerVille } from '../data/chargement';
import type { CarteVille, Point } from '../data/types';
import { normaliser } from '../domaines/recherche';
import { alphabet, lireServices, type CommuneCarte, type Lieux, type Quartier, type Service } from './abidjan';
import { eclaircir } from './couleurs';
import type { Decor } from './decor';
import { projeter } from './projection';

export interface Ville extends Lieux {
  carte: CarteVille;
  commune: CommuneCarte;
  quartiers: Quartier[];
  services: Service[];
  decor: Decor;
}

/** Sept teintes franches : les quartiers voisins n'ont jamais la même. */
const TEINTES = ['#f5d34f', '#63c0a8', '#ee8dbb', '#84a7e6', '#f79f5e', '#a68cd8', '#b9d56b'] as const;
const TERRE = '#ece7d3';

const estEnVille = (q: Quartier) => q.genre === 'quartier' || q.genre === 'cite';

/** Les quartiers proches reçoivent des teintes différentes. */
function teindre(quartiers: readonly Quartier[]) {
  const faits: Quartier[] = [];
  for (const q of quartiers.filter((x) => !x.parent)) {
    const voisins = faits
      .map((v) => ({ v, d: Math.hypot(v.p[0] - q.p[0], v.p[1] - q.p[1]) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, TEINTES.length - 1);
    // La teinte libre la moins employée, pour qu'aucune ne domine.
    const libres = TEINTES.map((_, i) => i).filter((i) => !voisins.some(({ v }) => v.nuance === i));
    const emplois = (i: number) => faits.filter((v) => v.nuance === i).length;
    q.nuance = libres.sort((a, b) => emplois(a) - emplois(b))[0]!;
    faits.push(q);
  }
  for (const q of quartiers) if (q.parent) q.nuance = q.parent.nuance;
}

/** Du quartier à la page : son nom, plus celui qu'écrit l'autre source. */
function lireQuartiers({ quartiers: lus, cites }: CarteVille): Quartier[] {
  const quartiers = lus.map((q): Quartier => {
    const ailleurs = cites.noms.filter((c) => c.carte === q.nom && normaliser(c.nom) !== normaliser(q.nom) && !q.autres?.some((a) => normaliser(a) === normaliser(c.nom))).map((c) => c.nom);
    const autres = [...(q.autres ?? []), ...ailleurs];
    return { ...q, ...(autres.length ? { autres } : {}), p: projeter(q.lon, q.lat), nuance: 0, parent: null, decret: null, desaccord: null, homonymes: [], trompeur: null };
  });
  const parId = new Map(quartiers.map((q) => [q.id, q]));
  for (const q of quartiers) {
    q.parent = (q.dans && parId.get(q.dans)) || null;
    q.homonymes = quartiers.filter((v) => v !== q && normaliser(v.nom) === normaliser(q.nom));
  }
  return quartiers.sort(alphabet);
}

function decorer(carte: CarteVille, quartiers: readonly Quartier[]): Decor {
  const points = quartiers.filter(estEnVille).map((q) => q.p);
  const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
  const bord = 6;
  const [x, y] = [Math.min(...xs) - bord, Math.min(...ys) - bord];
  return {
    titre: `Carte des quartiers de ${carte.nom}`,
    tout: 'Toute la commune',
    ville: { x, y, l: Math.max(...xs) + bord - x, h: Math.max(...ys) + bord - y },
    marge: 0,
    centres: {},
    auLarge: {},
    attendre: {},
    eaux: carte.noms_eau.map(({ nom, lon, lat }) => ({ nom, ou: [lon, lat] as Point, k: 5 })),
    lieux: [],
    arbres: [],
    palmiers: [],
    fond: () => TERRE,
    // Une cité est plus claire que le quartier qui la contient, un village plus clair que la ville.
    teinte: (q) => eclaircir(TEINTES[q.nuance]!, q.parent ? 0.45 : estEnVille(q) ? 0 : 0.4),
  };
}

export function construireVille(carte: CarteVille): Ville {
  const quartiers = lireQuartiers(carte);
  teindre(quartiers);
  const services = lireServices(carte.services, quartiers);
  const commune: CommuneCarte = { id: `commune-${carte.id}`, nom: carte.nom, quartiers, services, nonPlaces: carte.cites.noms.filter((c) => !c.carte).map((c) => c.nom) };
  return { carte, commune, communes: [commune], quartiers, services, decor: decorer(carte, quartiers) };
}

const enMemoire = new Map<string, Promise<Ville | null>>();
/** Prépare la carte d'une ville une seule fois. null : nous ne l'avons pas encore. */
export function lireVille(id: string): Promise<Ville | null> {
  const ville = enMemoire.get(id) ?? chargerVille(id).then((carte) => carte && construireVille(carte));
  enMemoire.set(id, ville);
  return ville;
}
