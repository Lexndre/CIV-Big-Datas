import { INSECABLE } from '../contenu/format';
import type { Fiche } from '../data/types';
import type { Cellule, Enregistrement, Liste } from './types';

/** Range les éléments par clé, dans l'ordre où elles apparaissent. */
export function grouper<T>(liste: readonly T[], cle: (x: T) => string): Map<string, T[]> {
  const groupes = new Map<string, T[]>();
  for (const x of liste) {
    const groupe = groupes.get(cle(x));
    if (groupe) groupe.push(x);
    else groupes.set(cle(x), [x]);
  }
  return groupes;
}

export const somme = <T>(liste: readonly T[], f: (x: T) => number | null | undefined): number =>
  liste.reduce((t, x) => t + (f(x) ?? 0), 0);

/** Compte les valeurs, de la plus fréquente à la plus rare. */
export const compter = <T>(liste: readonly T[], f: (x: T) => string | null | undefined): [nom: string, nombre: number][] => {
  const comptes = new Map<string, number>();
  for (const x of liste) {
    const cle = f(x);
    if (cle) comptes.set(cle, (comptes.get(cle) ?? 0) + 1);
  }
  return [...comptes].sort((a, b) => b[1] - a[1]);
};

export const decroissant =
  <T>(f: (x: T) => number) =>
  (a: T, b: T) =>
    f(b) - f(a);

/** 1234,5 → « 1 234,5 » */
export const nombre = (n: number, decimales = 0): string => {
  const [entier = '', reste] = String(Number(n.toFixed(decimales))).split('.');
  return entier.replace(/\B(?=(\d{3})+$)/g, INSECABLE) + (reste ? `,${reste}` : '');
};

/** 5000 → « 5 000 F ». 31,72 → « 31,72 F ». 0 → « Gratuit ». */
export const francs = (montant: number | null): string => (montant === null ? 'n.d.' : montant === 0 ? 'Gratuit' : `${nombre(montant, 2)}${INSECABLE}F`);

/** 0,62 → « 62 % » */
export const pourcent = (part: number): string => `${nombre(part * 100)}${INSECABLE}%`;

export const centaine = (n: number): string => nombre(Math.round(n / 100) * 100);

export const texteOu = (v: unknown, sinon = 'n.d.'): string => (v === null || v === undefined || v === '' ? sinon : String(v));

export const FIABILITES = {
  A: 'Vérifiée sur le terrain',
  B: 'Présente dans deux sources concordantes',
  C: 'Présente dans une seule source',
  D: 'Source ancienne ou information douteuse',
} as const;

const NOMS_FIABILITE = { A: 'A : terrain', B: 'B : deux sources', C: 'C : une source', D: 'D : ancien ou douteux' } as const;

/** Barres « combien de fiches par niveau de fiabilité ». */
export const barresFiabilite = (fiches: readonly Fiche[]) => ({
  type: 'barres' as const,
  lignes: (['A', 'B', 'C', 'D'] as const).map((k) => {
    const valeur = fiches.filter((f) => f.fiabilite === k).length;
    return { nom: NOMS_FIABILITE[k], parts: [{ valeur, serie: 1 as const }], libelle: nombre(valeur) };
  }),
});

/** 2026-12-23 → 23/12/2026 ; 2025-10 → 10/2025. */
export const jour = (date: string | null): string => (date ? date.split('-').reverse().join('/') : 'n.d.');

/** Colonnes communes à toutes les fiches relevées : fiabilité, source et dates. */
export const COLONNES_FICHE: Liste['colonnes'] = [
  { nom: 'Fiabilité', cellule: (o) => ({ texte: texteOu(o.fiabilite), fiabilite: true }) },
  {
    nom: 'Source',
    cellule: (o) => ({
      texte: texteOu(o.source),
      sous: `Relevée le ${jour(o.collecte_le as string)}, ${o.verifie_le ? `vérifiée le ${jour(o.verifie_le as string)}` : 'pas encore vérifiée'}`,
    }),
  },
];

export const champ =
  (nom: string, sous?: string, sinon?: string) =>
  (o: Enregistrement): Cellule => ({ texte: texteOu(o[nom], sinon), sous: sous ? (o[sous] as string | null) : null });

export const champNombre =
  (nom: string) =>
  (o: Enregistrement): Cellule => ({ texte: typeof o[nom] === 'number' ? nombre(o[nom] as number, 1) : 'n.d.', nombre: true });

export const champTelephone = (o: Enregistrement): Cellule => ({ texte: texteOu(o.telephone), telephone: Boolean(o.telephone) });

/** Les fichiers JSON donnent des objets typés ; les listes n'ont besoin que de champs. */
export const enregistrements = (liste: readonly object[]): readonly Enregistrement[] => liste as readonly Enregistrement[];

/** Un haut de courbe rond, avec sa moitié : 2 359 → 0, 1 500 et 3 000. */
export function echelle(max: number): [number, number, number] {
  const dix = 10 ** Math.floor(Math.log10(max));
  const haut = [1, 2, 3, 4, 5, 6, 8, 10].map((n) => n * dix).find((n) => n >= max)!;
  return [0, haut / 2, haut];
}

/** 36,1 → « 36,1 % », et 43 → « 43 % » : des parts plus ou moins précises selon la source. */
export const enPart = (n: number): string => `${nombre(n, 1)}${INSECABLE}%`;

export const rang = (n: number): string => (n === 1 ? '1re' : `${n}e`);

/** « à Abobo », « au Plateau ». */
export const aCommune = (nom: string): string => (nom === 'Plateau' ? 'au Plateau' : `à ${nom}`);
