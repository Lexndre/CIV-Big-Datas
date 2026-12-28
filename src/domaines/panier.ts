/** La même marmite dans chaque ville : ce qu'elle coûte, et ce qu'il reste d'un SMIG. */
import { INSECABLE } from '../contenu/format';
import type { Aliment, Population } from '../data/types';
import { preuveDuCalcul } from './calculs';
import type { ChiffreDePage } from './catalogue';
import { arrondir } from './economie';
import { VILLE_PAR_DEFAUT } from './marche';
import { francs, nombre } from './outils';
import { factureEau } from './prix';
import { courant, habitudes, paie, prixAliment, type BasesDuMois } from './smig';

type Marche = Pick<BasesDuMois, 'marche' | 'budget'>;

/** Fixés pour tout le pays, ou pris au même prix partout. */
const PARTOUT = ['pain', 'huile'];

/** Le kilo dans cette ville. Pour le riz, le moins cher des deux. null : pas relevé. */
export function prixIci(bases: Marche, ville: string, { prix }: Pick<Aliment, 'prix'>): number | null {
  if (PARTOUT.includes(prix)) return prixAliment(bases, { prix });
  const { produits } = bases.marche.bulletin;
  const lu = (id: string) => produits.find((p) => p.id === id)?.prix[ville]?.[2];
  const trouves = (prix === 'riz-importe' ? ['riz-importe', 'riz-local'] : [prix]).map(lu).filter((n) => n != null);
  return trouves.length ? Math.min(...trouves) : null;
}

export interface Panier {
  id: string;
  nom: string;
  region: string;
  lignes: (Aliment & { kilo: number | null; cout: number | null })[];
  /** Sans les aliments qui n'ont pas de prix ici. */
  total: number;
  /** Les aliments sans prix. */
  manque: string[];
}

export function panier(bases: Marche, ville: string): Panier {
  const { id, nom, region } = bases.marche.bulletin.villes.find((v) => v.id === ville)!;
  const lignes = bases.budget.aliments.liste.map((a) => {
    const kilo = prixIci(bases, ville, a);
    return { ...a, nom: a.id === 'riz' ? 'Riz' : a.nom, kilo, cout: kilo === null ? null : kilo * a.quantite };
  });
  return { id, nom, region, lignes, total: lignes.reduce((t, l) => t + (l.cout ?? 0), 0), manque: lignes.filter((l) => l.cout === null).map((l) => l.nom.toLowerCase()) };
}

/** Les villes où tout a un prix, de la moins chère à la plus chère, puis les autres. */
export const paniers = (bases: Marche): Panier[] =>
  bases.marche.bulletin.villes.map((v) => panier(bases, v.id)).sort((a, b) => Number(a.manque.length > 0) - Number(b.manque.length > 0) || a.total - b.total || a.nom.localeCompare(b.nom, 'fr'));

/** « sans oignon ni tomate » */
export const sans = (manque: readonly string[]) => `sans ${manque.join(' ni ')}`;

/** Le bulletin écrit « District d'Abidjan » là où la carte dit « Abidjan ». */
export const regionDe = (nom: string, regions: Population['regions']['liste']) => regions.find((r) => r.nom === nom.replace(/^District (de |d')/, ''))?.id;

/** Un mois au SMIG dans cette ville, avant le loyer et les trajets : leurs prix ne sont connus qu'à Abidjan. */
export function avecUnSmig(bases: BasesDuMois, ville: string, personnes: number) {
  const { prix } = bases;
  const h = habitudes(personnes);
  const p = panier(bases, ville);
  const { net } = paie(bases, { personnes, salaires: 1, contrat: 'declare' });
  const nourriture = p.total * personnes;
  const charges = courant(prix, h.kwh, ville === VILLE_PAR_DEFAUT ? 'abidjan' : 'ailleurs') + prix.gaz.bouteilles.find((b) => b.kilos === 6)!.montant * h.gaz + factureEau(prix.eau, h.m3 * 3).eau / 3;
  return { net, nourriture, charges, reste: net - nourriture - charges, complet: !p.manque.length };
}

export const preuveDesPaniers = ({ budget, marche }: Marche) => preuveDuCalcul(budget.aliments, marche.bulletin, marche.pain, marche.huile_raffinee);
export const preuveIci = (b: BasesDuMois) => preuveDuCalcul(b.prix.smig, b.budget.paie, preuveDesPaniers(b), b.prix.electricite, b.prix.eau, b.prix.gaz);

export function listePaniers(bases: BasesDuMois): ChiffreDePage[] {
  const liste = paniers(bases);
  const ici = liste.find((p) => p.id === VILLE_PAR_DEFAUT)!;
  const commun = { sorte: 'Notre calcul', date: bases.marche.bulletin.fin } as const;
  return liste.flatMap((p): ChiffreDePage[] => {
    const lien = `?ville=${p.id}#ici`;
    const mots = `marmite panier manger courses vivre budget mois ville région ${p.region}`;
    const ecart = Math.round((p.total / ici.total - 1) * 100);
    const smig = avecUnSmig(bases, p.id, 1);
    return [
      { ...commun, id: `panier-${p.id}`, nom: `Nourriture du mois à ${p.nom}`, valeur: francs(arrondir(p.total)), detail: p.manque.length ? `pour une personne, ${sans(p.manque)}${INSECABLE}: pas de prix relevé` : `pour une personne${p === ici || !ecart ? '' : `, ${nombre(Math.abs(ecart))}${INSECABLE}% ${ecart < 0 ? 'de moins' : 'de plus'} qu'à ${ici.nom}`}`, mots, lien, preuve: preuveDesPaniers(bases) },
      ...(smig.complet ? [{ ...commun, id: `avant-loyer-${p.id}`, nom: `Ce qui reste d'un SMIG à ${p.nom}, avant le loyer`, valeur: francs(arrondir(smig.reste)), detail: 'pour une personne seule, sans prime, une fois payés la nourriture, le courant, le gaz et l\'eau', mots: `${mots} smig salaire minimum`, lien, preuve: preuveIci(bases) }] : []),
    ];
  });
}

/** Ce que la carte compare : la marmite entière, ou le kilo d'un aliment. */
export const mesures = ({ budget }: Marche) => [{ id: 'panier', nom: 'Toute la marmite' }, ...budget.aliments.liste.filter((a) => !PARTOUT.includes(a.prix)).map((a) => ({ id: a.id, nom: a.id === 'riz' ? 'Le kilo de riz' : `Le kilo : ${a.nom.toLowerCase()}` }))];

export interface Classee {
  id: string;
  nom: string;
  region: string;
  /** null : un prix manque. */
  valeur: number | null;
}

/** Les villes pour une mesure, de la moins chère à la plus chère, puis celles où un prix manque. */
export const classerPar = (bases: Marche, mesure: string): Classee[] =>
  paniers(bases)
    .map((p) => ({ id: p.id, nom: p.nom, region: p.region, valeur: mesure === 'panier' ? (p.manque.length ? null : p.total) : (p.lignes.find((l) => l.id === mesure)?.kilo ?? null) }))
    .sort((a, b) => (a.valeur ?? Infinity) - (b.valeur ?? Infinity) || a.nom.localeCompare(b.nom, 'fr'));
