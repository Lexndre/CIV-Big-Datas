/** L'argent du pays et de l'État : une liste à plat pour la recherche et le catalogue, les mots expliqués et le calcul des prix. */
import { INSECABLE } from '../contenu/format';
import type { Economie, EconomieAnnee } from '../data/types';
import type { ChiffreDePage } from './catalogue';
import { taux } from './education';
import { francs, nombre } from './outils';

export const SECTEURS = [
  { id: 'agriculture', nom: 'Agriculture' },
  { id: 'industrie', nom: 'Industrie' },
  { id: 'services', nom: 'Services' },
] as const;

/** Les mots difficiles de la page, avec une phrase de tous les jours. */
export const MOTS = [
  { id: 'mot-pib', nom: 'PIB', texte: "La valeur de tout ce que le pays produit en un an, du cacao aux coupes de cheveux. En entier : produit intérieur brut. C'est ce que cette page appelle la richesse du pays." },
  { id: 'mot-par-habitant', nom: 'PIB par habitant', texte: "Le PIB partagé en parts égales entre tous les habitants. C'est une moyenne, pas un salaire : personne ne reçoit cette somme. Compté en francs de 2015, il ne monte pas juste parce que les prix montent." },
  { id: 'mot-croissance', nom: 'Croissance', texte: "De combien la production augmente en un an, une fois retirée la hausse des prix. Si la population grandit aussi vite, chacun n'a pas plus." },
  { id: 'mot-inflation', nom: 'Inflation', texte: 'De combien les prix montent en un an, en moyenne. Quand elle baisse, les prix ne baissent pas : ils montent moins vite.' },
  { id: 'mot-devaluation', nom: 'Dévaluation', texte: "La décision de baisser la valeur d'une monnaie. En janvier 1994, il a fallu 100 F CFA pour un franc français, au lieu de 50. Ce qui vient de l'étranger a coûté bien plus cher." },
  { id: 'mot-budget', nom: "Budget de l'État", texte: "Le plan de l'année : l'argent que l'État compte recevoir, et ce qu'il compte en faire. Les députés et les sénateurs le votent." },
  { id: 'mot-deficit', nom: 'Déficit', texte: "Ce que l'État dépense en plus de ce qu'il encaisse. Il emprunte la différence." },
  { id: 'mot-dette', nom: 'Dette publique', texte: "Tout ce que l'État a emprunté et n'a pas encore remboursé. Elle grossit à chaque déficit." },
  { id: 'mot-interets', nom: 'Intérêts', texte: "Le prix payé à ceux qui prêtent, en plus de la somme prêtée. C'est la même chose pour un crédit à la banque." },
  { id: 'mot-part-du-pib', nom: 'Part du PIB', texte: "Une dette se compare à ce qu'on gagne. Pour un pays, on la compare à ce qu'il produit en un an, comme on compare un crédit au revenu d'une famille." },
  { id: 'mot-tresorerie', nom: 'Trésorerie', texte: "L'argent que l'État fait rentrer pour boucler l'année sans que ce soit un revenu. Ce sont surtout des emprunts." },
  { id: 'mot-comptes-speciaux', nom: 'Comptes spéciaux', texte: "De l'argent réservé à un usage précis, tenu à part du reste du budget." },
] as const;

/** Ce que coûterait aujourd'hui ce qui coûtait `montant` cette année-là. */
export const enPrixDe = (montant: number, avant: EconomieAnnee, apres: EconomieAnnee): number => (montant * apres.prix) / avant.prix;

/** Les prix ne se calculent pas au franc près : trois chiffres suffisent. */
export const arrondir = (n: number): number => Number(n.toPrecision(3));

export const milliards = (n: number): string => `${nombre(n)}${INSECABLE}milliards${INSECABLE}F`;

/** La part que les trois secteurs laissent : des impôts, comme la TVA et la douane. */
export const resteDesSecteurs = (a: EconomieAnnee): number => 100 - SECTEURS.reduce((t, { id }) => t + (a[id] ?? 0), 0);

export function listeEconomie({ annees, etat, budget }: Economie): ChiffreDePage[] {
  const derniere = annees.liste.at(-1)!;
  const courante = etat.previsions_des - 1;
  const parAnnee = (a: EconomieAnnee): ChiffreDePage[] => {
    const commun = { lien: `?annee=${a.annee}#annee`, sorte: a === derniere ? 'Chiffre clé' : 'Point de graphique', date: String(a.annee), preuve: annees } as const;
    return [
      { ...commun, id: `pib-${a.annee}`, nom: `PIB ${a.annee}`, valeur: milliards(a.pib), detail: `richesse produite dans le pays, ${francs(a.par_habitant)} par habitant`, mots: 'produit intérieur brut richesse' },
      ...(a.croissance === null ? [] : [{ ...commun, id: `croissance-${a.annee}`, nom: `Croissance ${a.annee}`, valeur: taux(a.croissance), detail: 'de richesse en un an, sans la hausse des prix', mots: 'pib' }]),
      ...(a.inflation === null ? [] : [{ ...commun, id: `inflation-${a.annee}`, nom: `Inflation ${a.annee}`, valeur: taux(a.inflation), detail: 'de hausse des prix en un an, en moyenne', mots: 'vie chère prix' }]),
      { ...commun, id: `dollar-${a.annee}`, nom: `Un dollar en ${a.annee}`, valeur: francs(Math.round(a.dollar)), detail: "en moyenne sur l'année", mots: 'cours change devise franc cfa', lien: `?depuis=${a.annee}#valeur`, sorte: 'Petite donnée' },
    ];
  };
  const part = (liste: 'ressources' | 'depenses' | 'domaines', detail: string) =>
    budget[liste].map((p, i): ChiffreDePage => ({ id: `budget-${liste}-${i}`, nom: `Budget ${budget.annee}, ${p.nom[0]!.toLowerCase()}${p.nom.slice(1)}`, valeur: taux(p.part), detail, mots: 'état', lien: '#budget', sorte: 'Petite donnée', date: budget.vote_le, preuve: budget }));
  return [
    ...annees.liste.toReversed().flatMap(parAnnee),
    ...etat.liste.toReversed().flatMap((e): ChiffreDePage[] => {
      const prevu = e.annee >= etat.previsions_des;
      const commun = { lien: `?budget=${e.annee}#etat`, sorte: e.annee === courante ? 'Chiffre clé' : prevu ? 'Estimation' : 'Point de graphique', date: String(e.annee), preuve: etat } as const;
      const prevision = prevu ? ', prévision' : '';
      return [
        { ...commun, id: `budget-${e.annee}`, nom: `Budget de l'État ${e.annee}`, valeur: milliards(e.budget), detail: "prévus pour les dépenses de l'année", mots: 'impôts' },
        ...(e.dette === null ? [] : [{ ...commun, id: `dette-${e.annee}`, nom: `Dette de l'État ${e.annee}`, valeur: taux(e.dette), detail: `du PIB${prevision}`, mots: 'publique emprunt' }]),
        { ...commun, id: `deficit-${e.annee}`, nom: `Déficit de l'État ${e.annee}`, valeur: taux(e.deficit), detail: `du PIB${prevision}`, mots: 'budget emprunt' },
      ];
    }),
    ...part('ressources', "de l'argent prévu"),
    ...part('depenses', 'des dépenses prévues'),
    ...part('domaines', 'des dépenses prévues, sans la dette'),
    ...SECTEURS.map(({ id, nom }): ChiffreDePage => ({ id: `secteur-${id}`, nom: `${nom} dans le PIB`, valeur: taux(derniere[id]!), detail: `de la richesse du pays en ${derniere.annee}`, mots: 'secteur part', lien: '#secteurs', sorte: 'Petite donnée', date: String(derniere.annee), preuve: annees })),
  ];
}
