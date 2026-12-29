/**
 * L'espace « Et toi, dans tout ça ? » de l'accueil.
 * Les chiffres vivent dans `donnees/` et dans leurs pages. Ils sont recopiés ici pour que l'accueil reste léger :
 * tests/unitaires/chez-toi.test.ts les recalcule tous et échoue dès qu'un seul ne suit plus.
 */
import { INSECABLE } from './format';

export const CHEZ_TOI = {
  titre: `Et toi, dans tout ça${INSECABLE}?`,
  age: `Tu as quel âge${INSECABLE}?`,
  question: `Tu le savais${INSECABLE}?`,
  demain: 'Une nouvelle question chaque jour.',
  situation: `Tu fais quoi en ce moment${INSECABLE}?`,
} as const;

/** Les habitants du recensement par tranche de cinq ans : de 0 à 4 ans, de 5 à 9 ans… La dernière commence à 85 ans. */
export const AGES = {
  tranches: [3696301, 3955950, 3573022, 3227831, 2997759, 2449043, 2312102, 1947902, 1531053, 1049410, 819476, 575506, 475330, 303744, 204393, 114397, 69903, 62023],
  source: 'ANStat, recensement',
  date: '2021',
  lien: '/population',
} as const;

export const AGE_MIN = 5;
export const AGE_MAX = 85;
export const AGE_DE_DEPART = 20;

/** Sur 100 habitants, combien sont plus jeunes. Dans une tranche, on compte autant de monde à chaque âge. */
export function plusJeunes(age: number): number {
  const { tranches } = AGES;
  const total = tranches.reduce((t, n) => t + n, 0);
  const avant = tranches.reduce((t, n, i) => t + n * Math.min(1, Math.max(0, (age - i * 5) / 5)), 0);
  return (avant / total) * 100;
}

/** Ce que ce chiffre veut dire à cet âge. */
export function phraseDeLAge(age: number): string {
  const jeunes = Math.round(plusJeunes(age));
  if (jeunes >= 47 && jeunes <= 53) return `À ${age}${INSECABLE}ans, tu es déjà au milieu du pays.`;
  if (jeunes < 47) return `À ${age}${INSECABLE}ans, tu fais partie de la moitié la plus jeune du pays.`;
  return jeunes >= 99 ? `À ${age}${INSECABLE}ans, tu es parmi les plus âgés du pays.` : `Seulement ${100 - jeunes} sur 100 ont ton âge ou plus.`;
}

/** Ce que le pays produit en une seconde, en francs. */
export const PRODUIT = { parSeconde: 1_841_000, annee: 2025, source: 'Banque mondiale, PIB', lien: '/calculs#chrono' } as const;

export interface LigneDuMoment {
  nom: string;
  de: number;
  /** Une fourchette, de `de` à `a`. */
  a?: number;
}

export interface BlocDuMoment {
  titre: string;
  avant?: string;
  /** En francs, en %, ou en personnes sur 100. */
  chiffre: { valeur: number; unite: 'F' | '%' | 'sur 100' };
  apres: string;
  /** Allume autant de personnes sur 100. */
  gens?: true;
  lignes?: { unite: 'F' | '%'; liste: LigneDuMoment[] };
  /** Vrai : nous l'avons calculé à partir de `source`. */
  calcul?: true;
  source: string;
  date: string;
  lien: { vers: string; nom: string };
}

export interface Situation {
  id: 'ecole' | 'fac' | 'cherche' | 'travaille' | 'lance';
  nom: string;
  blocs: [BlocDuMoment, BlocDuMoment, BlocDuMoment];
}

export const SITUATIONS: readonly Situation[] = [
  {
    id: 'ecole',
    nom: 'Collège ou lycée',
    blocs: [
      {
        titre: 'Le bac 2026',
        avant: 'Parmi les candidats présents',
        chiffre: { valeur: 40.6, unite: '%' },
        apres: "ont réussi. C'est un peu plus chez les filles que chez les garçons.",
        gens: true,
        source: 'KOACI, les trois examens de 2026 ; Afrique sur 7, bac 2026',
        date: '2026',
        lien: { vers: '/education?annee=2026#annee', nom: 'Tous les examens, année par année' },
      },
      {
        titre: 'Une rentrée en 6e',
        chiffre: { valeur: 46_000, unite: 'F' },
        apres: 'dans le public : inscription, livres loués, cahiers et une tenue.',
        lignes: { unite: 'F', liste: [{ nom: 'Public', de: 46_000 }, { nom: 'Privé', de: 123_000 }] },
        calcul: true,
        source: "Koaci, les frais d'écolage dans le privé",
        date: '2026-09',
        lien: { vers: '/famille#rentree', nom: 'Compte ta rentrée' },
      },
      {
        titre: "La bourse de l'État",
        chiffre: { valeur: 36_000, unite: 'F' },
        apres: 'par an au collège et au lycée, selon tes notes et les moyens de ta famille.',
        lignes: { unite: 'F', liste: [{ nom: 'La bourse', de: 36_000 }, { nom: 'La rentrée en 6e', de: 46_000 }] },
        source: 'KOACI, la bourse scolaire',
        date: '2026-04-29',
        lien: { vers: '/education#bourse-scolaire', nom: 'Les bourses' },
      },
    ],
  },
  {
    id: 'fac',
    nom: 'À la fac',
    blocs: [
      {
        titre: "Ton mois d'étudiant, à Abidjan",
        avant: 'Il te manque environ',
        chiffre: { valeur: 12_700, unite: 'F' },
        apres: 'avec la bourse de licence 1 et 2, sans compter la santé ni les habits.',
        lignes: { unite: 'F', liste: [{ nom: 'Ce que tu dépenses', de: 32_700 }, { nom: 'La bourse, par mois', de: 20_000 }] },
        calcul: true,
        source: 'Le Grand Frère, guide des bourses 2025 ; CROU de Daloa ; France 24',
        date: '2026-12-20',
        lien: { vers: '/cout-de-la-vie#budgets', nom: 'Refais le calcul avec tes prix' },
      },
      {
        titre: "T'inscrire en licence",
        chiffre: { valeur: 30_000, unite: 'F' },
        apres: "par an à l'université publique, sans les frais de la faculté.",
        lignes: { unite: 'F', liste: [{ nom: "L'inscription", de: 30_000 }, { nom: 'La bourse, par an', de: 240_000 }] },
        source: 'ErooambaHub, frais 2026-2027 ; Le Grand Frère, les bourses',
        date: '2026',
        lien: { vers: '/education#universite', nom: "L'université et ses frais" },
      },
      {
        titre: 'Après, dans la fonction publique',
        avant: 'Au plus bas',
        chiffre: { valeur: 181_418, unite: 'F' },
        apres: 'brut par mois.',
        lignes: { unite: 'F', liste: [{ nom: 'Au plus bas', de: 181_418 }, { nom: 'Au milieu', de: 365_926 }] },
        source: 'ANStat, bulletin du marché du travail',
        date: '2026-07',
        lien: { vers: '/travail#salaires', nom: 'Les salaires des fonctionnaires' },
      },
    ],
  },
  {
    id: 'cherche',
    nom: 'Je cherche un travail',
    blocs: [
      {
        titre: "Être salarié, c'est encore rare",
        avant: 'Sur 100 personnes qui travaillent',
        chiffre: { valeur: 19, unite: 'sur 100' },
        apres: 'sont salariées.',
        gens: true,
        lignes: { unite: '%', liste: [{ nom: 'Salariées', de: 19 }, { nom: 'À leur compte', de: 72.6 }] },
        source: 'ANStat, bulletin du marché du travail',
        date: '2026-07',
        lien: { vers: '/travail#emploi', nom: 'Qui travaille, et comment' },
      },
      {
        titre: 'Le chômage des jeunes',
        avant: 'De 16 à 24 ans',
        chiffre: { valeur: 9.6, unite: '%' },
        apres: 'de ceux qui travaillent ou cherchent.',
        lignes: { unite: '%', liste: [{ nom: '16 à 24 ans', de: 9.6 }, { nom: '25 à 35 ans', de: 5.2 }, { nom: '36 à 64 ans', de: 2 }] },
        source: 'ANStat, bulletin du marché du travail',
        date: '2026-07',
        lien: { vers: '/travail#chomage', nom: 'Le chômage en détail' },
      },
      {
        titre: 'Une première paie, dans le privé',
        avant: 'À partir de',
        chiffre: { valeur: 100_000, unite: 'F' },
        apres: 'par mois, dans les écoles privées. Des estimations de presse.',
        lignes: { unite: 'F', liste: [{ nom: 'Écoles', de: 100_000, a: 200_000 }, { nom: 'BTP', de: 150_000, a: 300_000 }, { nom: 'Banque', de: 250_000, a: 450_000 }] },
        source: 'Les Afriques, les salaires en 2026',
        date: '2026-06',
        lien: { vers: '/travail#prive', nom: 'Les autres secteurs' },
      },
    ],
  },
  {
    id: 'travaille',
    nom: 'Je travaille',
    blocs: [
      {
        titre: 'Le SMIG, à Abidjan',
        avant: 'Tu reçois',
        chiffre: { valeur: 99_775, unite: 'F' },
        apres: "par mois, une fois retirées la retraite et l'assurance maladie.",
        lignes: { unite: 'F', liste: [{ nom: 'Le SMIG', de: 75_000 }, { nom: 'La prime de transport', de: 30_000 }, { nom: 'Ce qui est retenu', de: 5_225 }] },
        calcul: true,
        source: 'Juriste CI, le SMIG ; Cleiss, cotisations ; Africa Paie RH, barèmes de paie 2026',
        date: '2026-10',
        lien: { vers: '/calculs#paie', nom: 'La feuille de paie, ligne par ligne' },
      },
      {
        titre: 'Vivre en studio à Yopougon',
        avant: 'Au SMIG, il te reste',
        chiffre: { valeur: 11_000, unite: 'F' },
        apres: "à la fin du mois, après le loyer, la nourriture, le bus, le courant, le gaz et l'eau.",
        lignes: { unite: 'F', liste: [{ nom: 'Ce que tu reçois', de: 99_775 }, { nom: 'Ce que tu dépenses', de: 88_800 }] },
        calcul: true,
        source: "Juriste CI, le SMIG ; Bulletin des prix de l'OCPV ; GuidePratiques.ci, louer à Abidjan ; CIE, tarifs des particuliers",
        date: '2026-12-20',
        lien: { vers: '/calculs#smig', nom: 'Mets tes propres dépenses' },
      },
      {
        titre: 'Aller au travail en bus',
        chiffre: { valeur: 11.7, unite: '%' },
        apres: 'du SMIG, pour un aller-retour pendant 22 jours.',
        lignes: { unite: 'F', liste: [{ nom: 'Le bus', de: 8_800 }, { nom: 'Le gbaka de Bingerville', de: 22_000 }] },
        calcul: true,
        source: 'Juriste CI, le SMIG ; Afrik Soir, liste publiée par la SOTRA ; Linfodrome, novembre 2026',
        date: '2024-07-31',
        lien: { vers: '/transport#selon-le-trajet', nom: 'Compte ton trajet' },
      },
    ],
  },
  {
    id: 'lance',
    nom: 'Je me lance',
    blocs: [
      {
        titre: "L'argent pour commencer",
        avant: 'Selon le métier, compte à partir de',
        chiffre: { valeur: 4_390, unite: 'F' },
        apres: 'Des prix vus en ligne ou dans la presse, pour le matériel seul.',
        lignes: { unite: 'F', liste: [{ nom: 'Cirage : un petit kit', de: 4_390 }, { nom: 'Couture : une machine à pédale', de: 89_900 }, { nom: 'Garba : les ustensiles, sans le local', de: 250_000 }, { nom: 'Livraison : une moto', de: 500_000 }] },
        source: "Jumia, l'entretien des chaussures ; Jumia, les machines à coudre ; Educarriere, la vente de garba ; Le Banco, les mototaxis de Bouaké",
        date: '2021 à 2026',
        lien: { vers: '/metiers#ton-metier', nom: 'Quinze métiers, avec leurs dépenses' },
      },
      {
        titre: 'Ce qui reste dans la poche',
        avant: 'En cirant des chaussures, au Plateau',
        chiffre: { valeur: 4_000, unite: 'F' },
        apres: 'par jour, environ. À comparer avec le marché de Bouaké et la livraison à Abobo.',
        lignes: { unite: 'F', liste: [{ nom: 'Au marché', de: 1_000 }, { nom: 'En livrant', de: 7_000, a: 10_000 }] },
        source: 'Regards suds, les cireurs du Plateau ; Banque mondiale, enquête ; Connectionivoirienne, les coursiers à moto',
        date: '2022 à 2026',
        lien: { vers: '/metiers#cote-a-cote', nom: 'Compare les métiers' },
      },
      {
        titre: "La patente d'un garbadrome",
        avant: 'À Yopougon, en 2022, elle coûtait',
        chiffre: { valeur: 8_000, unite: 'F' },
        apres: 'par mois, au plus haut. Autant que 16 plats de garba, au prix payé par un élève la même année.',
        lignes: { unite: 'F', liste: [{ nom: 'La patente', de: 7_000, a: 8_000 }, { nom: 'Un garba', de: 500 }] },
        source: 'Connectionivoirienne, reportage sur les garbadromes',
        date: '2022-01-19',
        lien: { vers: '/metiers?metier=garba#ton-metier', nom: 'Le métier du garba' },
      },
    ],
  },
];

export const SITUATION_DE_DEPART: Situation['id'] = 'fac';
