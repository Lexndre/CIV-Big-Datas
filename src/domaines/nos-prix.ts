/** Nos prix à nous : ce que les relevés permettent de publier, avec le lieu, les dates et le nombre de vendeurs. */
import type { FicheDeReleve, NosReleves, PreuvePrix, Releves } from '../data/types';
import type { ChiffreDePage } from './catalogue';
import { semaine } from './marche';
import { aCommune, francs, grouper, nombre } from './outils';
import { CHEMIN_FICHE } from './registre';
import { age, juger, milieu } from './releves';

export interface PrixANous {
  /** produit/commune */
  cle: string;
  produit: FicheDeReleve['produits'][number];
  commune: string;
  /** En francs, pour une unité du produit. */
  milieu: number;
  mini: number;
  maxi: number;
  combien: number;
  endroits: number;
  debut: string;
  fin: string;
  /** Plus à jour, mais pas encore retiré. */
  ancien: boolean;
}

const enMois = (date: string) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7)) + Number(date.slice(8, 10)) / 31;

/** Seulement ce qui respecte toutes les règles. Le reste est n.d. : il n'apparaît pas. */
export function nosPrix({ releves, confirmes }: Pick<NosReleves, 'releves' | 'confirmes'>, { produits }: Pick<FicheDeReleve, 'produits'>, regles: Pick<Releves['regles'], 'prix' | 'age'>, aujourdhui: string): PrixANous[] {
  const duree = (famille: string) => regles.age.find((a) => a.id === (famille === 'Services' ? 'services' : 'courses'))!;
  return [...grouper(releves, (r) => `${r.produit}/${r.commune}`)].flatMap(([cle, tous]) => {
    const produit = produits.find((p) => p.id === tous[0]!.produit);
    if (!produit) return [];
    const etat = (date: string) => age(enMois(aujourdhui) - enMois(date), duree(produit.famille));
    // D'abord avec les relevés à jour seulement. S'il n'y en a pas assez, avec les anciens, et on le dit.
    for (const ancien of [false, true]) {
      const liste = tous.filter((r) => etat(r.date) === 'frais' || (ancien && etat(r.date) === 'ancien'));
      const prix = liste.map((r) => r.prix / r.quantite);
      const endroits = new Set(liste.map((r) => r.endroit.toLowerCase())).size;
      if (juger(prix, regles, confirmes.includes(cle)).etat !== 'publier' || endroits < regles.prix.endroits) continue;
      const dates = liste.map((r) => r.date).sort();
      return [{ cle, produit, commune: tous[0]!.commune, milieu: Math.round(milieu(prix)), mini: Math.round(Math.min(...prix)), maxi: Math.round(Math.max(...prix)), combien: liste.length, endroits, debut: dates[0]!, fin: dates.at(-1)!, ancien }];
    }
    return [];
  });
}

export interface Recherche {
  commune: string;
  combien: number;
  /** La fiche, déjà réglée sur le bon produit et la bonne commune. */
  lien: string;
}

/** L'essai en cours : ce qu'il reste à relever. Une commune déjà publiée n'y est plus. */
export function enCours({ essai, releves }: NosReleves, { produits }: Pick<FicheDeReleve, 'produits'>, publies: readonly PrixANous[]): { produit: FicheDeReleve['produits'][number]; communes: Recherche[] } | null {
  const produit = produits.find((p) => p.id === essai?.produit);
  if (!essai || !produit) return null;
  const communes = essai.communes
    .filter((c) => !publies.some((p) => p.cle === `${produit.id}/${c}`))
    .map((commune) => ({ commune, combien: releves.filter((r) => r.produit === produit.id && r.commune === commune).length, lien: `${CHEMIN_FICHE}?${new URLSearchParams({ produit: produit.id, commune })}` }));
  return communes.length ? { produit, communes } : null;
}

/** « 5 vendeurs, dans 2 endroits, à Abobo, le 3 janvier 2027 ». */
export const dOu = (p: PrixANous): string => `${p.combien} vendeurs, dans ${p.endroits} endroits, ${aCommune(p.commune)}, ${semaine(p.debut, p.fin)}`;

export const preuveDuReleve = (p: PrixANous): PreuvePrix => ({
  debut: p.debut,
  fin: p.fin,
  sources: [{ nom: `Notre relevé : ${dOu(p)}`, adresse: '/releves', date: p.fin }],
  fiabilite: 'A',
  collecte_le: p.fin,
  verifie_le: null,
});

export const listeNosPrix = (prix: readonly PrixANous[]): ChiffreDePage[] =>
  prix.map((p) => ({
    id: p.cle.replace('/', '-'),
    nom: `${p.produit.nom}, ${p.commune}`,
    valeur: francs(p.milieu),
    detail: `${p.produit.unite}, prix du milieu, de ${nombre(p.mini)} à ${francs(p.maxi)}${p.ancien ? ', prix ancien' : ''}`,
    mots: 'prix relevé marché terrain',
    lien: '#nos-prix',
    sorte: 'Notre relevé',
    date: p.fin,
    preuve: preuveDuReleve(p),
  }));
