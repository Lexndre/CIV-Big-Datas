/** Ce que le pays vend au monde et ce qu'il lui achète : une liste à plat pour la recherche et le catalogue, et les mots expliqués. */
import { INSECABLE } from '../contenu/format';
import type { CommerceExterieur, Sens } from '../data/types';
import type { ChiffreDePage } from './catalogue';
import { enPart, nombre } from './outils';

/** Les mots difficiles de la page, avec une phrase de tous les jours. */
export const MOTS = [
  { id: 'mot-exportation', nom: 'Exportation', texte: "Une marchandise vendue à un autre pays. Le cacao qui part en bateau est une exportation." },
  { id: 'mot-importation', nom: 'Importation', texte: "Une marchandise achetée à un autre pays. Le riz qui arrive du Vietnam est une importation." },
  { id: 'mot-balance-commerciale', nom: 'Balance commerciale', texte: "Ce que le pays vend, moins ce qu'il achète. Comme au marché : on compte la recette, puis on enlève les courses." },
  { id: 'mot-excedent', nom: 'Excédent commercial', texte: "Le pays a vendu plus qu'il n'a acheté. S'il achète plus qu'il ne vend, on parle de déficit commercial." },
  { id: 'mot-taux-couverture', nom: 'Taux de couverture', texte: "Les ventes comparées aux achats. À 150 %, le pays vend pour 150 F chaque fois qu'il achète pour 100 F." },
  { id: 'mot-matiere-premiere', nom: 'Matière première', texte: "Un produit vendu presque comme on l'a récolté ou sorti de terre : la fève de cacao, l'or, le pétrole brut." },
  { id: 'mot-petrole-brut', nom: 'Pétrole brut', texte: "Le pétrole tel qu'il sort du sous-sol. Une usine, la raffinerie, en fait de l'essence, du gasoil et du gaz." },
  { id: 'mot-prix-fab', nom: 'Prix FAB', texte: "« Franco à bord » : le prix au port de départ, sans le bateau ni l'assurance. On compte les ventes ainsi. Les achats comptent aussi le voyage : c'est le prix CAF." },
  { id: 'mot-douane', nom: 'Droits de douane', texte: "La taxe payée à l'État quand une marchandise entre dans le pays. Elle s'ajoute au prix et rend le produit étranger plus cher." },
  { id: 'mot-negoce', nom: 'Pays de négoce', texte: "Un pays dont les sociétés achètent pour revendre ailleurs. La Suisse achète presque tout l'or ivoirien, le raffine, puis le revend." },
  { id: 'mot-transit', nom: 'Transit', texte: "Une marchandise qui traverse le pays sans y rester. Elle arrive au port d'Abidjan et repart vers le Mali ou le Burkina Faso. Elle n'est pas comptée ici." },
  { id: 'mot-cedeao', nom: 'CEDEAO', texte: "Le groupe des pays d'Afrique de l'Ouest qui commercent entre eux avec des règles communes. Le Mali, le Burkina Faso et le Niger l'ont quitté en 2025." },
] as const;

export const milliards = (n: number): string => `${nombre(n, Math.abs(n) < 10 ? 1 : 0)}${INSECABLE}milliards`;

export const enOrdre = (n: number): string => (n === 1 ? '1er' : `${n}e`);

/** Ventes moins achats, avec son signe : « +5 731 milliards » ou « −290 milliards ». */
export const ecart = (n: number): string => `${n < 0 ? '−' : '+'}${milliards(Math.abs(n))}`;

/** Ce que la liste des produits ne nomme pas, pour que le total soit juste. */
export const resteDe = ({ annees, produits }: CommerceExterieur, sens: Sens): number => annees[sens].at(-1)! - produits[sens].reduce((s, p) => s + p.montants.at(-1)!, 0);

export const nomDuProduit = ({ produits }: CommerceExterieur, sens: Sens, id: string): string => produits[sens].find((p) => p.id === id)!.nom;

const VERBES = { ventes: { titre: 'Ventes', mots: 'export exportation exporter vend vendre' }, achats: { titre: 'Achats', mots: 'import importation importer achète acheter' } } as const;

export function listeCommerce(donnees: CommerceExterieur): ChiffreDePage[] {
  const { annees, produits, pays } = donnees;
  const SENS = ['ventes', 'achats'] as const;
  const fin = annees.debut_serie + annees.ventes.length - 1;
  const solde = annees.ventes.at(-1)! - annees.achats.at(-1)!;
  const enTout = (sens: Sens, annee: number): ChiffreDePage => ({
    id: `commerce-${sens}-${annee}`,
    nom: `${VERBES[sens].titre} du pays en ${annee}`,
    valeur: `${milliards(annees[sens][annee - annees.debut_serie]!)} de francs`,
    detail: sens === 'ventes' ? "toutes les marchandises vendues à d'autres pays" : "toutes les marchandises achetées à d'autres pays",
    mots: `${VERBES[sens].mots} total`,
    lien: annee === fin ? '#balance' : `?annee=${annee}#balance`,
    sorte: annee === fin ? 'Chiffre clé' : 'Point de graphique',
    date: String(annee),
    preuve: annees,
  });
  const duProduit = (sens: Sens, i: number, annee: number): ChiffreDePage => {
    const { id, nom, montants } = produits[sens][i]!;
    const dernier = annee === fin;
    return {
      id: `commerce-${sens}-${id}-${annee}`,
      nom: `${VERBES[sens].titre} en ${annee}, ${nom.toLowerCase()}`,
      valeur: `${milliards(montants[annee - produits.debut_serie]!)} de francs`,
      detail: dernier ? `${enPart((montants.at(-1)! / annees[sens].at(-1)!) * 100)} des ${sens} du pays` : `dans les ${sens} du pays`,
      mots: VERBES[sens].mots,
      lien: `?sens=${sens}&produit=${id}${dernier ? '' : `&en=${annee}`}#produit`,
      sorte: dernier ? 'Chiffre clé' : 'Point de graphique',
      date: String(annee),
      preuve: produits,
    };
  };
  const ans = Array.from({ length: fin - annees.debut_serie }, (_, n) => fin - 1 - n);
  return [
    enTout('ventes', fin),
    enTout('achats', fin),
    { id: 'commerce-solde', nom: `Ventes moins achats en ${fin}`, valeur: `${ecart(solde)} de francs`, detail: solde < 0 ? 'le pays achète plus au monde' : 'le pays vend plus au monde', mots: 'balance commerciale excédent déficit solde', lien: '#balance', sorte: 'Chiffre clé', date: String(fin), preuve: annees },
    ...SENS.flatMap((sens) => produits[sens].map((_, i) => duProduit(sens, i, fin))),
    ...pays.liste.flatMap((p) =>
      SENS.map((sens): ChiffreDePage => ({
        id: `commerce-${sens}-pays-${p.id}`,
        nom: `${sens === 'ventes' ? 'Client' : 'Fournisseur'} du pays, ${p.nom}`,
        valeur: `${milliards(p[sens])} de francs`,
        detail: sens === 'ventes' ? `de ventes, ${enOrdre(p.rang_client)} client en ${pays.annee}` : `d'achats, ${enOrdre(p.rang_fournisseur)} fournisseur en ${pays.annee}`,
        mots: `${VERBES[sens].mots} pays client fournisseur`,
        lien: `?pays=${p.id}#pays`,
        sorte: 'Petite donnée',
        date: String(pays.annee),
        preuve: pays,
      })),
    ),
    ...SENS.flatMap((sens) => ans.map((a) => enTout(sens, a))),
    ...SENS.flatMap((sens) => produits[sens].flatMap((_, i) => ans.filter((a) => a >= produits.debut_serie).map((a) => duProduit(sens, i, a)))),
  ];
}
