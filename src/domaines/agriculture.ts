/** Les cinq cultures que le pays vend au monde : une liste à plat pour la recherche et le catalogue, et les mots expliqués. */
import { INSECABLE } from '../contenu/format';
import type { Agriculture, Culture, IdCulture } from '../data/types';
import type { ChiffreDePage } from './catalogue';
import { francs, nombre } from './outils';

interface Portrait {
  /** « du cacao », pour finir une phrase. */
  de: string;
  /** Ce que pèse le kilo dont on donne le prix. */
  kilo: string;
  quand: string;
  qui: string;
  mots: string;
}

export const PORTRAITS: Record<IdCulture, Portrait> = {
  cacao: { de: 'du cacao', kilo: 'fèves bien fermentées, séchées et triées', quand: 'Deux fois par an', qui: 'par le Conseil du Café-Cacao', mots: 'fève chocolat' },
  cafe: { de: 'du café', kilo: 'grains séchés, décortiqués et triés', quand: 'Une fois par an', qui: 'par le Conseil du Café-Cacao', mots: 'grain' },
  anacarde: { de: "de l'anacarde", kilo: 'noix brutes, séchées et triées', quand: 'Une fois par an', qui: "par le Conseil du Coton, de l'Anacarde et du Karité", mots: 'noix de cajou' },
  hevea: { de: "de l'hévéa", kilo: 'caoutchouc récolté', quand: 'Chaque mois', qui: "par l'APROMAC, qui réunit planteurs et usines", mots: 'caoutchouc latex' },
  coton: { de: 'du coton', kilo: 'coton graine de premier choix', quand: 'Une fois par an', qui: "par l'État, qui complète le prix", mots: 'graine textile' },
};

/** Les mots difficiles de la page, avec une phrase de tous les jours. */
export const MOTS = [
  { id: 'mot-bord-champ', nom: 'Prix bord champ', texte: "Ce que l'acheteur paie au planteur, là où il cultive. Le transport jusqu'au port n'est pas à la charge du planteur." },
  { id: 'mot-prix-garanti', nom: 'Prix garanti', texte: "Un prix minimum fixé par l'État pour toute une récolte. L'acheteur peut payer plus. Payer moins est interdit, mais cela arrive." },
  { id: 'mot-prix-plancher', nom: 'Prix plancher', texte: "Un autre nom du prix minimum : on n'a pas le droit de descendre en dessous. C'est le mot employé pour l'anacarde." },
  { id: 'mot-prix-caf', nom: 'Prix CAF', texte: "Le prix du produit arrivé au port de l'acheteur : coût, assurance et fret, c'est-à-dire le bateau. L'État veut que le planteur de cacao en touche au moins 60 %." },
  { id: 'mot-campagne', nom: 'Campagne', texte: "La période où l'on récolte et où l'on vend. Celle du cacao commence en septembre ou en octobre et finit l'année d'après. D'où son nom : 2026-2027." },
  { id: 'mot-campagne-intermediaire', nom: 'Campagne intermédiaire', texte: "La petite récolte de cacao, vers le mois d'avril. La grande, à la fin de l'année, s'appelle la campagne principale. Chacune a son prix." },
  { id: 'mot-vente-anticipation', nom: 'Vente par anticipation', texte: "Vendre le cacao avant de le récolter. Le prix est donc connu d'avance. C'est pourquoi le planteur ne suit pas tout de suite les hausses et les baisses du marché mondial." },
  { id: 'mot-culture-exportation', nom: "Culture d'exportation", texte: "Une plante cultivée surtout pour être vendue à d'autres pays. Le contraire du vivrier : l'igname, le manioc ou le riz, que l'on mange ici." },
  { id: 'mot-anacarde', nom: 'Anacarde', texte: "Le fruit de l'anacardier. La noix de cajou est à l'intérieur de sa coque. Il pousse surtout dans le Nord, le Centre et l'Est." },
  { id: 'mot-hevea', nom: 'Hévéa', texte: "L'arbre à caoutchouc. On entaille l'écorce et un lait blanc coule : le latex. En séchant, il devient du caoutchouc, qui sert surtout à faire des pneus." },
  { id: 'mot-coton-graine', nom: 'Coton graine', texte: "Le coton tel qu'on le cueille, avec ses graines. L'usine les sépare. Le premier choix est le plus propre, le mieux payé." },
  { id: 'mot-transformer', nom: 'Transformer sur place', texte: "Travailler le produit dans le pays avant de le vendre : broyer le cacao, décortiquer la noix de cajou. Le pays vend plus cher et crée des emplois." },
] as const;

export const anneeDe = ({ production }: Culture, i: number): number => production.debut_serie + i;

/** La plus grosse récolte connue. */
export function record(culture: Culture): { annee: number; tonnes: number } {
  const tonnes = Math.max(...culture.production.tonnes);
  return { annee: anneeDe(culture, culture.production.tonnes.indexOf(tonnes)), tonnes };
}

export const parMois = ({ id }: Culture): boolean => id === 'hevea';

/** Le prix en cours, et celui d'un an avant. L'hévéa change chaque mois et nous n'avons qu'une année : pas d'avant. */
export function prixDuKilo(culture: Culture): { prix: number; nom: string; avant: number | null } {
  const { liste } = culture.prix;
  const { prix, nom } = liste.at(-1)!;
  return { prix, nom, avant: parMois(culture) ? null : (liste.at(-2)?.prix ?? null) };
}

/** Un haut de courbe rond, avec sa moitié : 2 359 → 0, 1 500 et 3 000. */
export function echelle(max: number): [number, number, number] {
  const dix = 10 ** Math.floor(Math.log10(max));
  const haut = [1, 2, 3, 4, 5, 6, 8, 10].map((n) => n * dix).find((n) => n >= max)!;
  return [0, haut / 2, haut];
}

/** 36,1 → « 36,1 % », et 43 → « 43 % » : des parts plus ou moins précises selon la source. */
export const enPart = (n: number): string => `${nombre(n, 1)}${INSECABLE}%`;

export const rang = (n: number): string => (n === 1 ? '1re' : `${n}e`);

export function listeAgriculture({ cultures, filieres }: Agriculture): ChiffreDePage[] {
  const parCulture = cultures.map((culture) => {
    const { id, production, prix, monde, planteurs, transforme } = culture;
    const { de, kilo, mots: autres } = PORTRAITS[id];
    const mots = `${autres} champ planteur`;
    const vers = `?culture=${id}`;
    const actuel = prixDuKilo(culture);
    const dernier = production.tonnes.length - 1;
    const enGros = { mots, lien: `${vers}#culture`, preuve: filieres, sorte: 'Petite donnée' } as const;
    const cles: ChiffreDePage[] = [
      { id: `prix-${id}`, nom: `Prix ${de}`, valeur: `${francs(actuel.prix)} le kilo`, detail: `au planteur, ${actuel.nom.toLowerCase()}, ${kilo}`, mots, lien: `${vers}#prix`, sorte: 'Chiffre clé', date: prix.debut, preuve: prix },
      { id: `recolte-${id}`, nom: `Récolte ${de} en ${anneeDe(culture, dernier)}`, valeur: `${nombre(production.tonnes[dernier]!)}${INSECABLE}tonnes`, detail: 'dans tout le pays', mots: `${mots} production`, lien: `${vers}#recoltes`, sorte: 'Chiffre clé', date: String(anneeDe(culture, dernier)), preuve: production },
      { ...enGros, id: `monde-${id}`, nom: `Part ${de} mondial qui vient d'ici`, valeur: enPart(monde.part), detail: `${rang(monde.rang)} place dans le monde`, date: String(monde.annee), mots: `${mots} rang premier producteur` },
      { ...enGros, id: `planteurs-${id}`, nom: `Planteurs ${de}`, valeur: nombre(planteurs.nombre), detail: planteurs.note ?? 'recensés dans le pays', date: planteurs.date },
      ...(transforme ? [{ ...enGros, id: `transforme-${id}`, nom: `Part ${de} transformée sur place`, valeur: enPart(transforme.part), detail: 'de la récolte, environ', date: transforme.date, mots: `${mots} usine` }] : []),
    ];
    const points: ChiffreDePage[] = [
      ...prix.liste.slice(0, -1).toReversed().map((p): ChiffreDePage => ({ id: `prix-${id}-${p.date}`, nom: `Prix ${de}, ${p.nom.toLowerCase()}`, valeur: `${francs(p.prix)} le kilo`, detail: p.suite && p.suite !== p.prix ? `au planteur, puis ${francs(p.suite)} pour la petite récolte` : 'au planteur', mots, lien: `${vers}&campagne=${p.date}#prix-passes`, sorte: 'Point de graphique', date: p.date, preuve: prix })),
      ...production.tonnes.slice(0, dernier).map((t, i): ChiffreDePage => ({ id: `recolte-${id}-${anneeDe(culture, i)}`, nom: `Récolte ${de} en ${anneeDe(culture, i)}`, valeur: `${nombre(t)}${INSECABLE}tonnes`, detail: 'dans tout le pays', mots: `${mots} production`, lien: `${vers}&annee=${anneeDe(culture, i)}#recoltes`, sorte: 'Point de graphique', date: String(anneeDe(culture, i)), preuve: production })).toReversed(),
    ];
    return { cles, points };
  });
  return [...parCulture.flatMap((c) => c.cles), ...parCulture.flatMap((c) => c.points)];
}
