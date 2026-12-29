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

const VIDES = new Set("a ai au aux avec avoir besoin c ca cherche chercher combien comment coute coutent d dans de des du elle en est et faire faut il j je l la le les ma me mes moi mon n nos notre on ou par payer pour pourquoi prendre qu que quel quelle quels quelles s sa ses son sont suis sur ta tes ton trouver un une veut veux y".split(' '));

/** Les mots qui comptent, au singulier : « Combien de pharmacies à Bouaké ? » devient « pharmacie bouake ». */
export function motsDe(demande: string): string[] {
  const tous = normaliser(demande).split(' ').filter(Boolean);
  const utiles = tous.filter((m) => !VIDES.has(m));
  return (utiles.length ? utiles : tous).map((m) => (m.length > 3 ? m.replace(/s$/, '') : m));
}

/** « Port-Bouët » devient « port-bouet » : un nom, tel qu'on l'écrit dans une adresse. */
export const enAdresse = (nom: string): string => normaliser(nom).replaceAll(' ', '-');

/** Combien de lettres séparent deux mots : une de trop, une de moins, une à la place d'une autre. */
function ecart(a: string, b: string): number {
  let ligne = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const suivante = [i];
    for (let j = 1; j <= b.length; j++) suivante[j] = Math.min(ligne[j]! + 1, suivante[j - 1]! + 1, ligne[j - 1]! + Number(a[i - 1] !== b[j - 1]));
    ligne = suivante;
  }
  return ligne[b.length]!;
}

/** « paludime » devient « paludisme » : le mot connu le plus proche. Le même mot s'il n'y en a pas. */
export function corriger(mot: string, connus: ReadonlySet<string>): string {
  if (mot.length < 4 || connus.has(mot)) return mot;
  const permis = mot.length < 7 ? 1 : 2;
  let meilleur = { mot, ecart: permis + 1 };
  for (const c of connus) {
    if (c[0] !== mot[0] || c.length < 4 || Math.abs(c.length - mot.length) > permis) continue;
    const e = ecart(mot, c);
    if (e < meilleur.ecart) meilleur = { mot: c, ecart: e };
  }
  return meilleur.mot;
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
