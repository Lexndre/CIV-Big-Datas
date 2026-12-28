/** Les règles de nos propres relevés : assez de prix, le chiffre du milieu, pas trop vieux. */
import type { Releves } from '../data/types';

type Regles = Releves['regles'];

/** Les mots de la page, avec une phrase de tous les jours. */
export const MOTS = [
  { id: 'mot-releve', nom: 'Relevé', texte: 'Un prix vu ou demandé sur place, un jour précis, chez un vendeur précis. Nous gardons le lieu et la date, jamais le nom du vendeur.' },
  { id: 'mot-milieu', nom: 'Chiffre du milieu', texte: 'On range les prix du plus petit au plus grand et on prend celui du centre. La moitié des vendeurs est en dessous, la moitié au-dessus. On dit aussi « la médiane ».' },
  { id: 'mot-fourchette', nom: 'Fourchette', texte: 'Le prix le plus bas et le prix le plus haut que nous avons vus.' },
  { id: 'mot-indice', nom: 'Indice', texte: "Un nombre qui suit un prix dans le temps. Le premier mois vaut 100. 110, c'est 10 % de plus qu'au départ ; 90, c'est 10 % de moins." },
  { id: 'mot-marge', nom: "Marge d'erreur", texte: "On n'interroge jamais tout le monde. La marge dit de combien notre chiffre peut se tromper, si les personnes sont prises au hasard." },
] as const;

/** Le chiffre du centre. Avec un nombre pair, la moitié du chemin entre les deux du centre. */
export function milieu(nombres: readonly number[]): number {
  const ordre = nombres.toSorted((a, b) => a - b);
  const m = ordre.length / 2;
  return ordre.length % 2 ? ordre[Math.floor(m)]! : (ordre[m - 1]! + ordre[m]!) / 2;
}

export const moyenne = (nombres: readonly number[]) => nombres.reduce((t, n) => t + n, 0) / nombres.length;

/** En dessous de trois prix, on ne sait pas lequel est bizarre. */
const POUR_COMPARER = 3;

export interface Verdict {
  etat: 'attendre' | 'reverifier' | 'publier';
  /** Combien de prix il manque encore. */
  manque: number;
  /** Trop loin du milieu : une faute de frappe, ou un vrai prix à confirmer. */
  douteux: number[];
  /** null tant qu'il n'y a aucun prix. */
  milieu: number | null;
}

/** Peut-on publier ces prix ? `confirmes` : les prix étonnants ont été redemandés sur place. */
export function juger(prix: readonly number[], { prix: { vendeurs, ecart } }: Pick<Regles, 'prix'>, confirmes = false): Verdict {
  const centre = prix.length ? milieu(prix) : null;
  const douteux = centre === null || prix.length < POUR_COMPARER ? [] : prix.filter((p) => p > centre * ecart || p < centre / ecart);
  const manque = Math.max(0, vendeurs - prix.length);
  return { etat: manque ? 'attendre' : douteux.length && !confirmes ? 'reverifier' : 'publier', manque, douteux, milieu: centre };
}

/** Sur 100 fois, combien le vrai prix du milieu tombe entre le plus bas et le plus haut relevés, avec des vendeurs pris au hasard. */
export const chance = (vendeurs: number) => 100 * (1 - 2 * 0.5 ** vendeurs);

/** De combien de points un « 50 % » peut se tromper, 95 fois sur 100. */
export const marge = (reponses: number) => (1.96 * Math.sqrt(0.25 / reponses)) * 100;

export type Precision = 'rien' | 'mots' | 'pourcentage';
export const precision = (reponses: number, { reponses: r }: Pick<Regles, 'reponses'>): Precision => (reponses < r.mots ? 'rien' : reponses < r.pourcentage ? 'mots' : 'pourcentage');

export type Age = 'frais' | 'ancien' | 'retire';
export const age = (mois: number, { frais, retrait }: Regles['age'][number]): Age => (mois <= frais ? 'frais' : mois <= retrait ? 'ancien' : 'retire');
