import type { Enregistrement, Liste } from './types';

/** « Sainte-Marie » et « ste marie » deviennent identiques. */
export const normaliser = (s: unknown): string =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\bsainte\b/g, 'ste')
    .replace(/\bsaint\b/g, 'st')
    .trim();

const VIDES = new Set('a au aux avec combien d dans de des du en est et il l la le les ou par pour quel quelle quels quelles sont sur un une y'.split(' '));

/** Les mots qui comptent, au singulier : « Combien de pharmacies à Bouaké ? » devient « pharmacie bouake ». */
export function motsDe(demande: string): string[] {
  const tous = normaliser(demande).split(' ').filter(Boolean);
  const utiles = tous.filter((m) => !VIDES.has(m));
  return (utiles.length ? utiles : tous).map((m) => (m.length > 3 ? m.replace(/s$/, '') : m));
}

/** Texte dans lequel on cherche, une entrée par ligne. */
export const indexer = ({ lignes, recherche }: Liste): string[] => lignes.map((l) => normaliser(recherche.map((c) => l[c] ?? '').join(' ')));

/** Garde les lignes qui contiennent tous les mots et respectent tous les filtres. */
export function chercher(liste: Liste, index: readonly string[], texte: string, filtres: Readonly<Record<string, string>>): Enregistrement[] {
  const mots = normaliser(texte).split(' ').filter(Boolean);
  const actifs = Object.entries(filtres).filter(([, v]) => v);
  return liste.lignes.filter((l, i) => mots.every((m) => index[i]!.includes(m)) && actifs.every(([champ, v]) => l[champ] === v));
}

/** Valeurs proposées par un filtre, triées. */
export const choix = (lignes: readonly Enregistrement[], champ: string): string[] =>
  [...new Set(lignes.map((l) => l[champ]).filter((v): v is string => typeof v === 'string' && v !== ''))].sort((a, b) => a.localeCompare(b, 'fr'));

/** Tableur français : point-virgule, et marque d'ordre des octets pour garder les accents dans Excel. */
export function csv(lignes: readonly Enregistrement[]): string {
  const champs = [...new Set(lignes.flatMap((l) => Object.keys(l)))];
  const cellule = (v: unknown) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[";\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  return `\ufeff${[champs, ...lignes.map((l) => champs.map((c) => l[c]))].map((r) => r.map(cellule).join(';')).join('\r\n')}\r\n`;
}
