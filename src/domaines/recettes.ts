/** Une recette, les prix d'un marché d'Abidjan, et ce que coûte la marmite. */
import { INSECABLE } from '../contenu/format';
import type { PreuvePrix, PrixMarche, Recettes } from '../data/types';
import type { ChiffreDePage } from './catalogue';
import type { BlocDeFiche } from './fiches';
import { VILLE_PAR_DEFAUT } from './marche';
import { francs, nombre } from './outils';

export interface BasesDesRecettes {
  recettes: Recettes;
  marche: PrixMarche;
}
type Recette = Recettes['recettes'][number];

export const TABLE = 6;

/** Le kilo ou le litre d'un produit. Le bulletin du marché d'abord : son prix n'est écrit qu'une fois. */
export function produit({ recettes, marche }: BasesDesRecettes, id: string): { nom: string; prix: number; unite: 'kg' | 'L' } {
  const releve = marche.bulletin.produits.find((p) => p.id === id);
  if (releve) return { nom: releve.nom, prix: releve.prix[VILLE_PAR_DEFAUT]![2], unite: 'kg' };
  if (id === 'huile') {
    const b = marche.huile_raffinee.bouteilles.find((x) => x.litres === 0.9)!;
    return { nom: 'Huile', prix: b.montant / b.litres, unite: 'L' };
  }
  return recettes.prix.find((p) => p.id === id)!;
}

/** « 750 g », « 1,5 kg », « 10 cl » */
export function mesurer(quantite: number, unite: 'kg' | 'L'): string {
  if (unite === 'L') return quantite < 1 ? `${nombre(quantite * 100)}${INSECABLE}cl` : `${nombre(quantite, 1)}${INSECABLE}L`;
  return quantite < 1 ? `${nombre(quantite * 1000)}${INSECABLE}g` : `${nombre(quantite, 1)}${INSECABLE}kg`;
}

/** Au plus proche multiple de 50 : personne ne paie 1 237 F au marché. */
const auMarche = (n: number) => Math.round(n / 50) * 50;

export function marmite(bases: BasesDesRecettes, recette: Recette, personnes = TABLE) {
  const fois = personnes / (recette.pour ?? TABLE);
  const lignes = recette.ingredients.map(([id, q]) => {
    const p = produit(bases, id);
    return { id, nom: p.nom, quantite: mesurer(Math.round(q * fois * 1000) / 1000, p.unite), cout: auMarche(q * fois * p.prix) };
  });
  const total = lignes.reduce((t, l) => t + l.cout, 0);
  return { lignes, total, parPersonne: auMarche(total / personnes) };
}

/** La recette, et les relevés dont elle a besoin. */
export function preuveDeLaRecette({ recettes: r, marche }: BasesDesRecettes, recette: Recette): PreuvePrix {
  const siens = new Set(recette.ingredients.map(([id]) => id));
  const noms = [recette.source, ...r.prix.filter((p) => siens.has(p.id)).map((p) => p.source)];
  const bulletin = marche.bulletin.produits.some((p) => siens.has(p.id)) ? marche.bulletin.sources : [];
  const huile = siens.has('huile') ? marche.huile_raffinee.sources : [];
  const { debut, fin, fiabilite, collecte_le, verifie_le } = r;
  return { debut, fin, fiabilite, collecte_le, verifie_le, sources: [...new Set(noms)].map((s) => r.sources[s]!).concat(bulletin, huile) };
}

/** Le bloc « La recette, pour six » de chaque fiche. */
export const blocsDesRecettes = (bases: BasesDesRecettes): Record<string, BlocDeFiche> =>
  Object.fromEntries(
    bases.recettes.recettes.map((r) => {
      const { lignes, total, parPersonne } = marmite(bases, r);
      return [
        r.plat,
        {
          titre: 'La recette, pour six',
          texte: r.note,
          lignes: [...lignes.map((l) => [`${l.nom}, ${l.quantite}`, francs(l.cout)] as const), ['En tout, notre calcul', francs(total)], ['Par personne', francs(parPersonne)]],
          etapes: r.etapes,
          preuve: preuveDeLaRecette(bases, r),
        },
      ];
    }),
  );

export const listeRecettes = (bases: BasesDesRecettes, plats: readonly { id: string; nom: string }[]): ChiffreDePage[] =>
  bases.recettes.recettes.map((r) => ({
    id: `${r.plat}-marmite`,
    nom: `${plats.find((p) => p.id === r.plat)!.nom}, la marmite pour six`,
    valeur: francs(marmite(bases, r).total),
    detail: 'les ingrédients, aux prix du marché à Abidjan, sans le gaz ni le sel',
    mots: 'plat recette cuisine cuisiner marmite ingrédients combien coûte prix famille',
    lien: `/${r.plat}`,
    sorte: 'Notre calcul',
    date: bases.recettes.debut,
    preuve: preuveDeLaRecette(bases, r),
  }));
