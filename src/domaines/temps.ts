/** Les prix, en temps de travail : combien d'heures au SMIG pour les payer. */
import { INSECABLE } from '../contenu/format';
import type { Demarche, PreuvePrix, TerrainsDunLieu } from '../data/types';
import { preuveDuCalcul } from './calculs';
import type { ChiffreDePage } from './catalogue';
import { francs, nombre } from './outils';
import { moinsCher, prixAliment, type BasesDuMois } from './smig';

export interface BasesDuTemps extends BasesDuMois {
  demarches: readonly Demarche[];
}

const SEMAINES = 52 / 12;
export const heuresDuMois = (semaine: number) => semaine * SEMAINES;
export const gainParHeure = (salaire: number, semaine: number) => salaire / heuresDuMois(semaine);

const JOUR = 8;
/** « 28 min », « 4 h 37 », « 8,7 jours », « 20 mois », « 278 ans ». Un mois est un mois de salaire. */
export function duree(heures: number, mois: number): string {
  const minutes = Math.round(heures * 60);
  if (heures > 0 && minutes < 1) return `moins d'une${INSECABLE}minute`;
  if (minutes < 60) return `${minutes}${INSECABLE}min`;
  if (heures < 2 * JOUR) return `${Math.floor(minutes / 60)}${INSECABLE}h${minutes % 60 ? `${INSECABLE}${String(minutes % 60).padStart(2, '0')}` : ''}`;
  const arrondi = (n: number) => nombre(n, n < 10 ? 1 : 0);
  if (heures <= mois) return `${arrondi(heures / JOUR)}${INSECABLE}jours`;
  if (heures < 24 * mois) return `${arrondi(heures / mois)}${INSECABLE}mois`;
  return `${arrondi(heures / mois / 12)}${INSECABLE}ans`;
}

export const LITRES = 40;
export const SAC = 25;
const PARCELLE = 100;

export interface Chose {
  id: string;
  nom: string;
  montant: number;
  /** Ce que dit le prix : d'où il vient, ou le calcul. */
  detail: string;
  preuve: PreuvePrix;
}

const papier = (demarches: readonly Demarche[], id: string) => {
  const cas = demarches.flatMap((d) => d.cas).find((c) => c.id === id)!;
  return { montant: cas.montant!, preuve: { debut: cas.collecte_le, fin: null, sources: cas.sources, fiabilite: cas.fiabilite, collecte_le: cas.collecte_le, verifie_le: cas.verifie_le } };
};

/** Ce qu'on paie tous les jours ou une fois dans sa vie, du moins cher au plus cher. */
export function choses(bases: BasesDuTemps): Chose[] {
  const { prix, marche, transport, logement, demarches } = bases;
  const kilo = (id: string) => prixAliment(bases, { prix: id });
  const ticket = transport.tickets.lignes.find((l) => l.id === 'monbus')!.montant;
  const litre = prix.carburant.produits.find((p) => p.id === 'super')!.montant;
  const studio = moinsCher(logement.loyers.communes, 'studio');
  const yopougon = logement.terrains.lieux.find((l) => l.id === 'yopougon')!;
  const gaz = prix.gaz.bouteilles.find((b) => b.kilos === 6)!.montant;
  return [
    { id: 'bus', nom: 'Un aller-retour en bus', montant: ticket * 2, detail: `deux tickets à ${francs(ticket)}`, preuve: transport.tickets },
    { id: 'riz', nom: 'Un kilo de riz importé', montant: kilo('riz-importe'), detail: "le prix moyen au marché d'Abidjan", preuve: marche.bulletin },
    { id: 'essence', nom: "Un litre d'essence", montant: litre, detail: 'le super, au prix du mois', preuve: prix.carburant },
    { id: 'gaz', nom: 'Une bouteille de gaz', montant: gaz, detail: 'celle de 6 kg', preuve: prix.gaz },
    { id: 'boeuf', nom: 'Un kilo de bœuf', montant: kilo('boeuf'), detail: "avec os, au marché d'Abidjan", preuve: marche.bulletin },
    { id: 'cni', nom: "Une carte d'identité", ...papier(demarches, 'cni-premiere'), detail: 'le prix officiel' },
    { id: 'sac', nom: `Un sac de riz de ${SAC} kg`, montant: kilo('riz-importe') * SAC, detail: `${SAC} fois le prix du kilo`, preuve: marche.bulletin },
    { id: 'loyer', nom: 'Un mois de loyer', montant: studio.studio[0], detail: `le studio le moins cher trouvé à ${studio.nom}`, preuve: logement.loyers },
    { id: 'plein', nom: "Un plein d'essence", montant: litre * LITRES, detail: `${LITRES} litres de super`, preuve: prix.carburant },
    { id: 'passeport', nom: 'Un passeport', ...papier(demarches, 'passeport-premier'), detail: 'le prix officiel' },
    { id: 'terrain', nom: `Un terrain de ${PARCELLE} m²`, montant: yopougon.min! * PARCELLE, detail: `à Yopougon, à ${francs(yopougon.min!)} le mètre carré`, preuve: logement.terrains },
  ].toSorted((a, b) => a.montant - b.montant);
}

/** Le prix de départ d'un mètre carré ; à défaut, le plus haut. */
export const prixDuMetre = ({ min, max }: Pick<TerrainsDunLieu, 'min' | 'max'>) => min ?? max;
export const terrains = ({ logement }: Pick<BasesDuTemps, 'logement'>) =>
  logement.terrains.lieux.map((l) => ({ ...l, metre: prixDuMetre(l) })).sort((a, b) => a.metre - b.metre || a.nom.localeCompare(b.nom, 'fr'));

const NOMS: Readonly<Record<string, string>> = {
  'riz-importe': 'Riz importé, le kilo',
  'riz-local': 'Riz local, le kilo',
  boeuf: 'Bœuf avec os, le kilo',
  tomate: 'Tomate, le kilo',
  huile: 'Huile, le litre',
  gaz: 'Gaz, la bouteille de 6 kg',
  super: 'Essence, le litre',
};

/** Les mêmes achats en heures de SMIG, fin 2013 et aujourd'hui, de la plus forte hausse à la plus forte baisse. */
export function hierEtAujourdhui(bases: BasesDuMois) {
  const { prix, budget } = bases;
  const { en_2013: avant, duree: d } = budget;
  const [hier, maintenant] = [avant.smig, prix.smig.montant].map((s) => gainParHeure(s, d.semaine)) as [number, number];
  const actuel = (id: string) =>
    id === 'gaz' ? prix.gaz.bouteilles.find((b) => b.kilos === 6)!.montant : id === 'super' ? prix.carburant.produits.find((p) => p.id === 'super')!.montant : prixAliment(bases, { prix: id });
  return avant.prix.map((p) => ({ id: p.id, nom: NOMS[p.id]!, avant: p.montant / hier, apres: actuel(p.id) / maintenant })).sort((a, b) => b.apres / b.avant - a.apres / a.avant);
}

export const preuveDeLheure = ({ budget, prix }: BasesDuMois) => preuveDuCalcul(prix.smig, budget.duree);
export const preuveDHier = (b: BasesDuMois) => preuveDuCalcul(b.budget.en_2013, preuveDeLheure(b), b.marche.bulletin, b.marche.huile_raffinee, b.prix.gaz, b.prix.carburant);

export function listeTemps(bases: BasesDuTemps): ChiffreDePage[] {
  const { prix, budget } = bases;
  const { montant, debut } = prix.smig;
  const { semaine, garde } = budget.duree;
  const heure = gainParHeure(montant, semaine);
  const commun = { sorte: 'Notre calcul', mots: 'smig smic temps de travail heures jours travailler combien gagner', date: debut, preuve: preuveDeLheure(bases) } as const;
  return [
    { ...commun, id: 'heure-smig', nom: "Une heure de travail au SMIG", valeur: francs(Math.round(heure)), detail: `pour ${semaine}${INSECABLE}heures par semaine, avant les retenues`, mots: `${commun.mots} taux horaire`, lien: '#temps' },
    { ...commun, id: 'heure-garde', nom: 'Une heure de gardien ou d\'employé de maison au SMIG', valeur: francs(Math.round(gainParHeure(montant, garde))), detail: `pour ${garde}${INSECABLE}heures par semaine, le maximum permis`, mots: `${commun.mots} gardiennage domestique vigile nounou taux horaire`, lien: '#temps' },
    ...choses(bases).map((c): ChiffreDePage => ({ ...commun, id: `temps-${c.id}`, nom: `${c.nom}, en temps de travail`, valeur: duree(c.montant / heure, heuresDuMois(semaine)), detail: `au SMIG, pour ${francs(c.montant)} : ${c.detail}`, date: c.preuve.debut, lien: '#temps', preuve: preuveDuCalcul(preuveDeLheure(bases), c.preuve) })),
  ];
}
