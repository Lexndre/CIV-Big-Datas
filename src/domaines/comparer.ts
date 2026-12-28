/** Deux lieux de la même sorte, côte à côte, avec les mêmes chiffres. */
import { cheminCommune } from '../carte/abidjan';
import { mesuresDesCommunes } from '../carte/commune';
import { ouvrirPays, tracer } from '../carte/pays';
import { cadre, chemin, type Cadre } from '../carte/projection';
import { INSECABLE } from '../contenu/format';
import type { Point } from '../data/types';
import type { MesureDe, ThemeMesure } from './comparaison';
import { estUnCalcul, sansMarque } from './marques';
import { decroissant, jour, nombre } from './outils';
import { normaliser } from './recherche';
import { lireRegions, mesuresDesRegions, situerVille } from './regions';
import { CHEMIN_PAYS, cheminVille, VILLES } from './registre';
import { lireChiffres, mesuresDesVilles, villesComparees } from './villes';

export const SORTES = [
  { id: 'villes', nom: 'Grandes villes', une: 'une ville' },
  { id: 'regions', nom: 'Régions', une: 'une région' },
  { id: 'communes', nom: "Communes d'Abidjan", une: 'une commune' },
] as const;
export type Sorte = (typeof SORTES)[number]['id'];

export interface Comparable {
  id: string;
  nom: string;
  habitants: number;
  suite: { texte: string; lien: string };
  /** Sa place sur la petite carte : une surface, ou un point pour une ville. */
  trace?: string;
  point?: Point;
}

/** Une mesure dont on a déjà lu la valeur de chaque lieu. */
export type Mesure = Omit<MesureDe<never>, 'valeur'> & { valeurs: ReadonlyMap<string, number | null> };

export interface Comparaison {
  sorte: Sorte;
  /** Du plus peuplé au moins peuplé. */
  lieux: Comparable[];
  themes: (Omit<ThemeMesure<never>, 'mesures'> & { mesures: Mesure[] })[];
  /** Les deux lieux montrés quand on n'a rien choisi. */
  depart: readonly [string, string];
  fond: { cadre: Cadre; surface: string; lignes: string };
}

/** Lit toutes les valeurs d'avance : la page n'a plus qu'à prendre deux colonnes. */
const releverPour = <L,>(themes: readonly ThemeMesure<L>[], lieux: readonly { id: string; de: L }[]): Comparaison['themes'] =>
  themes.map(({ mesures, ...t }) => ({ ...t, mesures: mesures.map(({ valeur, ...m }) => ({ ...m, valeurs: new Map(lieux.map((l) => [l.id, valeur(l.de)])) })) }));

const adresse = (nom: string) => normaliser(nom).replaceAll(' ', '-');

async function fondDuPays(): Promise<Comparaison['fond']> {
  const pays = await ouvrirPays();
  return { cadre: pays.cadre, surface: pays.lieux.regions.map((r) => r.trace).join(''), lignes: pays.limites.regions };
}

async function lireVilles(): Promise<Comparaison> {
  const [chiffres, fond] = await Promise.all([lireChiffres(), fondDuPays()]);
  const { pays } = chiffres;
  const villes = villesComparees(chiffres).map((v): Comparable => {
    const page = VILLES.find((x) => x.nom === v.nom);
    const departement = situerVille(pays, v.nom);
    return {
      id: page?.id ?? adresse(v.nom),
      nom: v.nom,
      habitants: v.habitants,
      suite: page ? { texte: 'Vois ses quartiers', lien: cheminVille(page.id) } : { texte: 'Vois sa région', lien: `${CHEMIN_PAYS}/${v.region}${departement ? `?departement=${departement.id}` : ''}` },
      point: pays.chefsLieux.find((c) => c.nom === v.nom)?.p,
    };
  });
  return { sorte: 'villes', lieux: villes, themes: releverPour(mesuresDesVilles(chiffres), villes.map((v) => ({ id: v.id, de: v.nom }))), depart: ['bouake', 'yamoussoukro'], fond };
}

async function lireLesRegions(): Promise<Comparaison> {
  const [matiere, fond] = await Promise.all([lireRegions(), fondDuPays()]);
  const regions = matiere.pays.lieux.regions.toSorted(decroissant((r) => r.habitants));
  return {
    sorte: 'regions',
    lieux: regions.map((r) => ({ id: r.id, nom: r.nom, habitants: r.habitants, suite: { texte: 'Vois sa fiche', lien: `${CHEMIN_PAYS}/${r.id}` }, trace: tracer(r.contours) })),
    themes: releverPour(mesuresDesRegions(matiere), regions.map((r) => ({ id: r.id, de: r }))),
    depart: ['gbeke', 'poro'],
    fond,
  };
}

async function lireCommunes(): Promise<Comparaison> {
  const { donnees, themes } = await mesuresDesCommunes();
  const traces = new Map(donnees.carte.communes.map((c) => [c.nom, c.trace]));
  const communes = donnees.communes.toSorted(decroissant((c) => c.population)).map((c) => ({ id: c.id.replace('commune-', ''), de: c }));
  return {
    sorte: 'communes',
    lieux: communes.map(({ id, de: c }) => ({ id, nom: c.nom, habitants: c.population, suite: { texte: 'Vois sa page', lien: cheminCommune(c.nom) }, trace: chemin([traces.get(c.nom)!]) })),
    themes: releverPour(themes, communes),
    depart: ['cocody', 'yopougon'],
    fond: { cadre: cadre([...traces.values()].flat()), surface: chemin([...traces.values()]), lignes: chemin([...traces.values()]) },
  };
}

const LIRE: Record<Sorte, () => Promise<Comparaison>> = { villes: lireVilles, regions: lireLesRegions, communes: lireCommunes };
const pretes = new Map<string, Promise<Comparaison>>();
/** Tout ce qu'il faut pour comparer deux villes, deux régions ou deux communes. null : cette sorte n'existe pas. */
export function ouvrirComparaison(sorte: string): Promise<Comparaison> | null {
  if (!SORTES.some((s) => s.id === sorte)) return null;
  const prete = pretes.get(sorte) ?? LIRE[sorte as Sorte]();
  pretes.set(sorte, prete);
  return prete;
}

/** Les deux lieux demandés. S'il en manque un, celui qui a le nombre d'habitants le plus proche. */
export function choisirDeux({ lieux, depart }: Comparaison, a: string | null, b: string | null): [Comparable, Comparable] {
  const trouver = (id: string | null) => lieux.find((l) => l.id === id);
  const [x, y] = [trouver(a), trouver(b)];
  if (x && y && x !== y) return [x, y];
  const voisin = (l: Comparable) => lieux.filter((v) => v !== l).sort((v, w) => Math.abs(v.habitants - l.habitants) - Math.abs(w.habitants - l.habitants))[0]!;
  if (x) return [x, voisin(x)];
  if (y) return [voisin(y), y];
  return [trouver(depart[0])!, trouver(depart[1])!];
}

/** « 1 234,5 F » → 1234,5 : l'écart se calcule sur ce qui est affiché, pour tomber juste. */
const lu = (texte: string): number => Number(texte.replace(/[−–]/g, '-').replace(/[^\d,-]/g, '').replace(',', '.'));

export interface Ecart {
  /** Le côté du plus grand nombre. null : aucun. */
  cote: 0 | 1 | null;
  texte: string;
}

/** De combien le plus grand dépasse l'autre. null : l'écart ne voudrait rien dire. */
export function mesurerEcart(a: number, b: number, ecrire: (n: number) => string): Ecart | null {
  const [ta, tb] = [ecrire(a), ecrire(b)];
  if (ta === tb) return { cote: null, texte: 'Pareil' };
  if (ta.endsWith('fois')) return null;
  const cote = a > b ? 0 : 1;
  const [grand, petit] = [Math.max(a, b), Math.min(a, b)];
  const difference = Math.abs(lu(ta) - lu(tb));
  if (ta.endsWith('%')) return { cote, texte: `${nombre(difference, 1)}${INSECABLE}point${difference >= 2 ? 's' : ''} de plus` };
  if (ta.endsWith('F')) return { cote, texte: `${nombre(difference)}${INSECABLE}F de plus` };
  if (petit <= 0) return null;
  const rapport = grand / petit;
  if (rapport < 1.05) return { cote: null, texte: 'Presque pareil' };
  return { cote, texte: rapport < 1.95 ? `${nombre((rapport - 1) * 100)}${INSECABLE}% de plus` : `${nombre(rapport, rapport < 10 ? 1 : 0)} fois plus` };
}

export interface Cote {
  valeur: string;
  /** Longueur de la barre, de 0 à 1. */
  part: number;
  /** Le même compte, ramené aux habitants. */
  pour: string | null;
}
export interface Rangee {
  mesure: Mesure;
  cotes: readonly [Cote, Cote];
  ecart: Ecart | null;
}

/** Les lignes d'un thème. Celles où aucun des deux lieux n'a de chiffre sont mises à part. */
export function mettreCoteACote(mesures: readonly Mesure[], lieux: readonly [Comparable, Comparable]): { rangees: Rangee[]; vides: Mesure[] } {
  const rangees: Rangee[] = [];
  const vides: Mesure[] = [];
  for (const mesure of mesures) {
    const valeurs = lieux.map((l) => mesure.valeurs.get(l.id) ?? null);
    if (valeurs.every((v) => v === null)) {
      vides.push(mesure);
      continue;
    }
    const max = Math.max(...valeurs.map((v) => v ?? 0));
    const cotes = valeurs.map((v, i): Cote => ({
      valeur: v === null ? 'n.d.' : mesure.ecrire(v),
      part: v === null || max <= 0 ? 0 : Math.max(0, v / max),
      pour: mesure.compte && v ? `1 pour ${nombre(lieux[i]!.habitants / v)} habitants` : null,
    }));
    const [a, b] = valeurs;
    rangees.push({ mesure, cotes: [cotes[0]!, cotes[1]!], ecart: a == null || b == null ? null : mesurerEcart(a, b, mesure.ecrire) });
  }
  return { rangees, vides };
}

/** Les sources d'un tableau, chacune une fois. Un calcul reprend celles de ses deux chiffres. */
export function citer(mesures: readonly Mesure[]): string {
  const dates = new Map<string, string | null>();
  const calcul = (m: Mesure) => estUnCalcul(m.source);
  for (const m of [...mesures].sort((a, b) => Number(calcul(a)) - Number(calcul(b))))
    for (const nom of sansMarque(m.source).split(' ; ')) if (!dates.has(nom)) dates.set(nom, calcul(m) ? null : m.date);
  return [...dates].map(([nom, date]) => (date ? `${nom}, ${jour(date)}` : nom)).join(`${INSECABLE}; `);
}

/** La première phrase de la page. */
export function dire([a, b]: readonly [Comparable, Comparable]): string {
  const e = mesurerEcart(a.habitants, b.habitants, nombre)!;
  if (e.cote === null) return `${a.nom} et ${b.nom} ont presque le même nombre d'habitants.`;
  const [grand, petit] = e.cote === 0 ? [a, b] : [b, a];
  return `${grand.nom} a ${e.texte.replace(/ de plus$/, ` d'habitants de plus`).replace(/ fois plus$/, " fois plus d'habitants")} que ${petit.nom}.`;
}
