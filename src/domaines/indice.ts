/** Un même produit suivi mois après mois, commune par commune. 100, c'est le prix du premier mois. */
import { INSECABLE } from '../contenu/format';
import type { FicheDeReleve, NosReleves, PreuvePrix, Releves } from '../data/types';
import type { ChiffreDePage } from './catalogue';
import { moisEnClair } from './cout';
import { aCommune, francs, grouper, nombre } from './outils';
import { CHEMIN_FICHE } from './registre';
import { juger, milieu } from './releves';

type Regles = Pick<Releves['regles'], 'prix'>;

export interface MoisSuivi {
  /** AAAA-MM */
  mois: string;
  /** Le prix du milieu, au franc près. */
  prix: number;
  vendeurs: number;
  indice: number;
}

export interface Suivi {
  commune: string;
  /** Du premier au dernier, seulement les mois qui respectent les règles. */
  mois: MoisSuivi[];
  /** Combien de vendeurs ont déjà répondu ce mois-ci. */
  ceMois: number;
  /** La fiche, déjà réglée sur le bon produit et la bonne commune. */
  lien: string;
}

/** 110 : c'est 10 % de plus qu'au départ. */
export const indice = (depart: number, prix: number): number => (prix / depart) * 100;

/** « + 10 % », « − 5 % », « 0 % ». */
export function ecart(valeur: number): string {
  const n = Math.round(valeur) - 100;
  return `${n > 0 ? `+${INSECABLE}` : n < 0 ? `−${INSECABLE}` : ''}${Math.abs(n)}${INSECABLE}%`;
}

export function suivre({ essai, releves, confirmes }: NosReleves, { produits }: Pick<FicheDeReleve, 'produits'>, regles: Regles, id: string, aujourdhui: string): { produit: FicheDeReleve['produits'][number]; communes: Suivi[] } {
  const produit = produits.find((p) => p.id === id)!;
  const parCommune = grouper(releves.filter((r) => r.produit === id), (r) => r.commune);
  const noms = new Set([...(essai?.produit === id ? essai.communes : []), ...parCommune.keys()]);
  return {
    produit,
    communes: [...noms].map((commune) => {
      const parMois = grouper(parCommune.get(commune) ?? [], (r) => r.date.slice(0, 7));
      const mois = [...parMois].sort(([a], [b]) => a.localeCompare(b)).flatMap(([m, liste]) => {
        const prix = liste.map((r) => r.prix / r.quantite);
        const endroits = new Set(liste.map((r) => r.endroit.toLowerCase())).size;
        if (juger(prix, regles, confirmes.includes(`${id}/${commune}`)).etat !== 'publier' || endroits < regles.prix.endroits) return [];
        return [{ mois: m, prix: milieu(prix), vendeurs: liste.length }];
      });
      return {
        commune,
        mois: mois.map((m) => ({ ...m, prix: Math.round(m.prix), indice: indice(mois[0]!.prix, m.prix) })),
        ceMois: parMois.get(aujourdhui.slice(0, 7))?.length ?? 0,
        lien: `${CHEMIN_FICHE}?${new URLSearchParams({ produit: id, commune })}`,
      };
    }),
  };
}

/**
 * Toutes les communes ensemble. Chacune est comparée avec elle-même d'un mois à l'autre, puis on fait la moyenne :
 * une commune qui arrive en route ne fait pas bouger l'indice. Rien tant qu'il n'y a pas assez de communes.
 */
export function ensemble(communes: readonly Suivi[], { prix: { communes: assez } }: Regles): { mois: string; communes: number; indice: number }[] {
  const tous = [...new Set(communes.flatMap((c) => c.mois.map((m) => m.mois)))].sort();
  const suite: { mois: string; communes: number; indice: number }[] = [];
  for (const mois of tous) {
    const presentes = communes.filter((c) => c.mois.some((m) => m.mois === mois));
    if (presentes.length < assez) continue;
    const avant = suite.at(-1);
    if (!avant) {
      suite.push({ mois, communes: presentes.length, indice: 100 });
      continue;
    }
    const rapports = presentes.flatMap((c) => {
      const la = c.mois.find((m) => m.mois === avant.mois);
      return la ? [c.mois.find((m) => m.mois === mois)!.indice / la.indice] : [];
    });
    if (rapports.length < assez) continue;
    suite.push({ mois, communes: rapports.length, indice: avant.indice * rapports.reduce((t, r) => t * r, 1) ** (1 / rapports.length) });
  }
  return suite;
}

const finDuMois = (mois: string): string => new Date(Date.UTC(Number(mois.slice(0, 4)), Number(mois.slice(5, 7)), 0)).toISOString().slice(0, 10);

export const preuveDeLIndice = (produit: string, { commune, mois }: Suivi): PreuvePrix => {
  const [premier, dernier] = [mois[0]!, mois.at(-1)!];
  return {
    debut: premier.mois,
    fin: dernier.mois,
    sources: [{ nom: `Nos relevés : ${produit.toLowerCase()}, ${aCommune(commune)}, ${mois.reduce((t, m) => t + m.vendeurs, 0)} vendeurs en ${mois.length} mois`, adresse: '/releves', date: finDuMois(dernier.mois) }],
    fiabilite: 'A',
    collecte_le: finDuMois(dernier.mois),
    verifie_le: null,
  };
};

/** Une commune entre dans la liste à son deuxième mois : avant, il n'y a rien à comparer. */
export const listeIndice = ({ produit, communes }: ReturnType<typeof suivre>): ChiffreDePage[] =>
  communes.filter((c) => c.mois.length > 1).map((c) => {
    const [premier, dernier] = [c.mois[0]!, c.mois.at(-1)!];
    return {
      id: `indice-${produit.id}-${c.commune}`,
      nom: `Indice du ${produit.nom.toLowerCase()}, ${c.commune}`,
      valeur: nombre(Math.round(dernier.indice)),
      detail: `${ecart(dernier.indice)} depuis ${moisEnClair(premier.mois)}, de ${francs(premier.prix)} à ${francs(dernier.prix)}`,
      mots: 'indice prix hausse inflation mois évolution relevé',
      lien: '#indice',
      sorte: 'Notre calcul',
      date: dernier.mois,
      preuve: preuveDeLIndice(produit.nom, c),
    };
  });
