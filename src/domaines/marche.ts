/** Les prix du marché : leur liste à plat, et la comparaison des villes. */
import { INSECABLE } from '../contenu/format';
import type { PreuvePrix, PrixMarche, ProduitMarche } from '../data/types';
import { nombre } from './outils';

export interface PrixReleve {
  id: string;
  nom: string;
  montant: number;
  unite: string;
  mots: string;
  /** Où le voir dans la page : la ville choisie ou la caisse. */
  ancre: string;
  date: string;
  /** Fixé par l'État, au lieu d'être relevé sur un marché. */
  fixe: boolean;
  preuve: PreuvePrix;
}

export const VILLE_PAR_DEFAUT = 'abidjan';

export const fourchette = (mini: number, maxi: number) => `de ${nombre(mini)} à ${nombre(maxi)}${INSECABLE}F`;

export function listeMarche({ bulletin, pain, huile_raffinee, huile_rouge, attieke }: PrixMarche): PrixReleve[] {
  // Abidjan d'abord : c'est là qu'on cherche le plus.
  const villes = bulletin.villes.toSorted((a, b) => Number(b.id === VILLE_PAR_DEFAUT) - Number(a.id === VILLE_PAR_DEFAUT));
  const surPlace = (id: string, nom: string, mots: string, liste: PrixMarche['attieke']) =>
    (liste?.releves ?? []).map((r, i): PrixReleve => ({ id: `${id}-${i}`, nom: `${nom} à ${r.lieu}`, montant: r.montant, unite: `le ${r.unite}`, mots, ancre: id, date: r.date, fixe: false, preuve: liste! }));
  return [
    ...villes.flatMap((v) =>
      bulletin.produits.flatMap((p): PrixReleve[] => {
        const prix = p.prix[v.id];
        if (!prix) return [];
        const [mini, maxi, moyen] = prix;
        return [{ id: `${p.id}-${v.id}`, nom: `${p.nom} à ${v.nom}`, montant: moyen, unite: mini === maxi ? 'le kilo' : `le kilo en moyenne, ${fourchette(mini, maxi)}`, mots: `${p.precision ?? ''} ${p.mots} ${v.region}`, ancre: v.id, date: bulletin.fin, fixe: false, preuve: bulletin }];
      }),
    ),
    ...pain.baguettes.map((b): PrixReleve => ({ id: `pain-${b.grammes}`, nom: `Baguette de pain de ${b.grammes}${INSECABLE}g`, montant: b.montant, unite: 'la baguette', mots: 'boulangerie', ancre: 'pain', date: pain.debut, fixe: true, preuve: pain })),
    ...huile_raffinee.bouteilles.map((b): PrixReleve => ({ id: `huile-${b.litres}`, nom: `Huile raffinée, ${nombre(b.litres, 1)}${INSECABLE}L`, montant: b.montant, unite: 'prix maximum de 2022', mots: 'palme bouteille', ancre: 'huile', date: huile_raffinee.debut, fixe: true, preuve: huile_raffinee })),
    ...surPlace('huile-rouge', 'Huile rouge', 'palme', huile_rouge),
    ...surPlace('attieke', 'Attiéké', 'manioc', attieke),
  ];
}

/** Les villes où ce produit est relevé, de la moins chère à la plus chère. */
export const classer = (villes: PrixMarche['bulletin']['villes'], produit: ProduitMarche) =>
  villes
    .flatMap((v) => {
      const prix = produit.prix[v.id];
      return prix ? [{ ...v, mini: prix[0], maxi: prix[1], moyen: prix[2] }] : [];
    })
    .sort((a, b) => a.moyen - b.moyen || a.nom.localeCompare(b.nom, 'fr'));

/** « à Man », « à Man et Daloa », « dans 5 villes » */
export const lieux = (noms: readonly string[]) => (noms.length > 3 ? `dans ${noms.length} villes` : `à ${new Intl.ListFormat('fr').format(noms)}`);

const dire = (date: string, options: Intl.DateTimeFormatOptions) => new Date(date).toLocaleDateString('fr-FR', { ...options, timeZone: 'UTC' });

/** « du 14 au 20 décembre 2026 » */
export function semaine(debut: string, fin: string): string {
  if (debut === fin) return `le ${dire(fin, { day: 'numeric', month: 'long', year: 'numeric' })}`;
  const memeMois = debut.slice(0, 7) === fin.slice(0, 7);
  return `du ${dire(debut, memeMois ? { day: 'numeric' } : { day: 'numeric', month: 'long', year: 'numeric' })} au ${dire(fin, { day: 'numeric', month: 'long', year: 'numeric' })}`;
}

/** Au marché, un prix d'il y a un mois ne vaut plus grand-chose. */
export const ancien = (date: string, aujourdhui: string) => Date.parse(aujourdhui) - Date.parse(date) > 31 * 86_400_000;
