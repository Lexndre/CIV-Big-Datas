/** La fiche de relevé : vérifier une saisie, compter où on en est, préparer le fichier à envoyer. */
import { INSECABLE } from '../contenu/format';
import type { FicheDeReleve, Releves } from '../data/types';
import { francs, grouper } from './outils';
import { csv } from './recherche';
import { juger, type Verdict } from './releves';

export interface Releve {
  id: string;
  produit: string;
  /** En francs, pour toute la quantité. */
  prix: number;
  quantite: number;
  /** Ou la ville, hors du District d'Abidjan. */
  commune: string;
  endroit: string;
  vendeur: string;
  /** AAAA-MM-JJ */
  date: string;
}

/** Ce qui est écrit dans les cases, avant vérification. */
export type Saisie = Record<Exclude<keyof Releve, 'id'>, string>;
export type Erreurs = Partial<Record<keyof Saisie, string>>;

const nombreDe = (texte: string) => Number(texte.replace(/\s/g, '').replace(',', '.'));
const PRIX_MAX = 9_999_999;

/** Une phrase par case à corriger. Vide : tout va bien. */
export function verifier(s: Saisie, { produits, vendeurs, communes, villes }: FicheDeReleve, aujourdhui: string): Erreurs {
  const e: Erreurs = {};
  if (!produits.some((p) => p.id === s.produit)) e.produit = 'Choisis ce que tu relèves.';
  const prix = nombreDe(s.prix);
  if (!Number.isInteger(prix) || prix <= 0 || prix > PRIX_MAX) e.prix = 'Écris le prix en francs, sans virgule.';
  const quantite = nombreDe(s.quantite);
  if (!(quantite > 0 && quantite <= 1000)) e.quantite = 'Écris une quantité, par exemple 1 ou 0,5.';
  if (!communes.some((c) => c.nom === s.commune) && !villes.includes(s.commune)) e.commune = 'Choisis la commune ou la ville.';
  if (s.endroit.trim().length < 3) e.endroit = 'Écris le marché, le carrefour ou le quartier.';
  else if (s.endroit.replace(/\D/g, '').length >= 8) e.endroit = 'Pas de numéro de téléphone, seulement un lieu.';
  if (!vendeurs.includes(s.vendeur)) e.vendeur = 'Choisis la sorte de vendeur.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s.date) || s.date > aujourdhui) e.date = 'La date ne peut pas être dans le futur.';
  return e;
}

export const enReleve = (s: Saisie, id: string): Releve => ({ id, produit: s.produit, prix: nombreDe(s.prix), quantite: nombreDe(s.quantite), commune: s.commune, endroit: s.endroit.trim().replace(/\s+/g, ' '), vendeur: s.vendeur, date: s.date });

const TEXTES = ['id', 'produit', 'commune', 'endroit', 'vendeur', 'date'] as const;
/** Relit ce que le téléphone a gardé. Ce qui est abîmé est laissé de côté. */
export function relire(texte: string | null): Releve[] {
  try {
    const liste: unknown = JSON.parse(texte ?? '[]');
    if (!Array.isArray(liste)) return [];
    return liste.filter((r): r is Releve => typeof r === 'object' && r !== null && TEXTES.every((c) => typeof r[c] === 'string') && r.prix > 0 && r.quantite > 0);
  } catch {
    return [];
  }
}

export interface Avancement {
  cle: string;
  produit: FicheDeReleve['produits'][number];
  commune: string;
  combien: number;
  endroits: number;
  verdict: Verdict;
  /** Ce qu'il reste à faire, ou le prix du milieu. */
  suite: string;
  fini: boolean;
}

/** Où on en est, produit par produit et commune par commune, selon les règles de « Nos relevés ». */
export function avancement(releves: readonly Releve[], { produits }: Pick<FicheDeReleve, 'produits'>, regles: Pick<Releves['regles'], 'prix'>): Avancement[] {
  return [...grouper(releves, (r) => `${r.produit}/${r.commune}`)].flatMap(([cle, liste]) => {
    const produit = produits.find((p) => p.id === liste[0]!.produit);
    if (!produit) return [];
    const verdict = juger(liste.map((r) => r.prix / r.quantite), regles);
    const endroits = new Set(liste.map((r) => r.endroit.toLowerCase())).size;
    const manque = Math.max(0, regles.prix.endroits - endroits);
    const suite =
      verdict.manque > 0
        ? `Encore ${verdict.manque} vendeur${verdict.manque > 1 ? 's' : ''}${manque ? ', dont un ailleurs' : ''}`
        : manque
          ? 'Encore un prix, dans un autre endroit'
          : verdict.etat === 'reverifier'
            ? `À redemander${INSECABLE}: ${[...new Set(verdict.douteux)].map((n) => francs(Math.round(n))).join(', ')}`
            : `Complet${INSECABLE}: ${francs(Math.round(verdict.milieu!))} au milieu`;
    return [{ cle, produit, commune: liste[0]!.commune, combien: liste.length, endroits, verdict, suite, fini: verdict.etat === 'publier' && !manque }];
  });
}

/** Le fichier à envoyer, lisible dans un tableur. */
export const enFichier = (releves: readonly Releve[], { produits }: Pick<FicheDeReleve, 'produits'>) =>
  csv(
    releves
      .toSorted((a, b) => a.date.localeCompare(b.date))
      .map((r) => {
        const p = produits.find((x) => x.id === r.produit);
        return { produit: r.produit, nom: p?.nom ?? r.produit, prix: r.prix, quantite: r.quantite, unite: p?.unite ?? '', commune: r.commune, endroit: r.endroit, vendeur: r.vendeur, date: r.date };
      }),
  );
