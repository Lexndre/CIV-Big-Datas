/** Tous les textes et les chiffres de la page d'accueil. */
import { INSECABLE, formater } from './format';

export interface Chiffre {
  valeur: number;
  /** null : origine introuvable dans les fichiers fournis. */
  source: string | null;
  /** Année ou jour (AAAA-MM-JJ) auquel la source se rapporte. */
  date: string | null;
}

const PORTAIL_ECONOMIE = "Portail de l'économie ivoirienne, santé publique";
const AIRP = 'Autorité ivoirienne de régulation pharmaceutique (AIRP), registre des officines privées';
const BCEAO = 'BCEAO, annuaire 2024';
const RECENSEMENT = 'Recensement 2021 (RGPH), repris par City Population';
const GROUPES = 'Sites des groupes et Le Nouvelliste Maroc (réseau CDCI)';
const RELEVE = '2026-12-23';

export const CHIFFRES = {
  centresSante: { valeur: 2907, source: PORTAIL_ECONOMIE, date: '2024' },
  pharmacies: { valeur: 1212, source: AIRP, date: RELEVE },
  guichets: { valeur: 688, source: BCEAO, date: '2024' },
  magasins: { valeur: 269, source: GROUPES, date: RELEVE },
  /** Part de la population à moins de 5 km d'un centre de santé, en %. */
  proximiteSante: { valeur: 82, source: PORTAIL_ECONOMIE, date: '2024' },
  distanceSante: { valeur: 5, source: PORTAIL_ECONOMIE, date: '2024' },
  habitantsParPharmacieAbidjan: { valeur: 9300, source: `Calcul : ${RECENSEMENT} ; ${AIRP}`, date: RELEVE },
  habitantsParPharmacieAilleurs: { valeur: 43200, source: `Calcul : ${RECENSEMENT} ; ${AIRP}`, date: RELEVE },
  habitantsParGuichetAbidjan: { valeur: 14800, source: `Calcul : ${RECENSEMENT} ; ${BCEAO}`, date: '2024' },
  habitantsParGuichetAilleurs: { valeur: 88700, source: `Calcul : ${RECENSEMENT} ; ${BCEAO}`, date: '2024' },
  /** Magasins de CDCI et Prosuma, sur dix : 241 sur 269. */
  magasinsDeuxGroupes: { valeur: 9, source: GROUPES, date: RELEVE },
} as const satisfies Record<string, Chiffre>;

const villes = [
  ['Bouaké', 44],
  ['Daloa', 27],
  ['San-Pédro', 25],
  ['Yamoussoukro', 21],
  ['Gagnoa', 17],
  ['Korhogo', 15],
  ['Man', 11],
  ['Abidjan', 678],
] as const;

export interface Ville {
  nom: string;
  pharmacies: Chiffre;
}

export const VILLES: readonly Ville[] = villes.map(([nom, valeur]) => ({
  nom,
  pharmacies: { valeur, source: AIRP, date: RELEVE },
}));

const C = CHIFFRES;
const f = (c: Chiffre) => formater(c.valeur);

export type Domaine = 'sante' | 'pharmacies' | 'banques' | 'supermarches';

/** Les sujets dont l'accueil donne le nombre de lieux. */
export const DOMAINES: Record<Domaine, { nom: string; chemin: string; nombre: Chiffre }> = {
  sante: {
    nom: 'Santé',
    chemin: '/sante',
    nombre: C.centresSante,
  },
  pharmacies: {
    nom: 'Pharmacies',
    chemin: '/pharmacies',
    nombre: C.pharmacies,
  },
  banques: {
    nom: 'Banques',
    chemin: '/banques',
    nombre: C.guichets,
  },
  supermarches: {
    nom: 'Supermarchés',
    chemin: '/supermarches',
    nombre: C.magasins,
  },
};

export const NOM_SITE = 'Ivory Coast Big Data';

export const HEROS = {
  titre: 'Le pays, bien chargé',
  texte: 'Six familles à bord du gbaka. Plus il y a de lieux, plus la caisse est grosse.',
  bouton: 'Ouvre les caisses',
  rejouer: 'Rejouer',
  pause: 'Pause',
  reprendre: 'Reprendre',
  gbaka: 'Tout le pays à bord',
  lieux: 'lieux',
  bientot: 'Bientôt à bord',
} as const;

/** Un personnage de la file d'attente représente ce nombre d'habitants. */
export const HABITANTS_PAR_PERSONNAGE = 5000;

export const BLOCS = {
  titre: `Et toi, tu vis où dans tout ça${INSECABLE}?`,
  ville: {
    titre: 'Choisis ta ville',
    unite: 'pharmacies',
    lieu: (ville: string) => `à ${ville}`,
  },
  sante: {
    titre: "Tu as de grandes chances d'avoir un centre de santé près de chez toi",
    chiffre: `${f(C.proximiteSante)}${INSECABLE}%`,
    texte: `de la population en a un à moins de ${f(C.distanceSante)}${INSECABLE}km.`,
  },
  pharmacie: {
    titre: `Tu fais la queue à la pharmacie${INSECABLE}?`,
    abidjan: 'À Abidjan, tu partages la tienne avec',
    ailleurs: 'Ailleurs dans le pays, avec',
    note: `En moyenne. Un personnage compte pour ${formater(HABITANTS_PAR_PERSONNAGE)} habitants.`,
  },
  banque: {
    titre: `Tu cherches un guichet de banque${INSECABLE}?`,
    avant: "Hors d'Abidjan, vous êtes",
    apres: `pour un seul guichet. À Abidjan, vous êtes ${f(C.habitantsParGuichetAbidjan)}.`,
  },
  supermarche: {
    titre: `Tu fais tes courses au supermarché${INSECABLE}?`,
    chiffre: `${f(C.magasinsDeuxGroupes)} sur 10`,
    texte: 'Neuf magasins sur dix appartiennent à deux groupes, CDCI et Prosuma, parmi les quatre grands du pays.',
  },
} as const;

export const CONTRIBUER = {
  titre: `Il reste de la place sur le toit. Tu montes${INSECABLE}?`,
  ajouter: 'Ajoute ta donnée',
  code: 'Regarde le code source',
} as const;
