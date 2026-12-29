/** Tous les textes et les chiffres de la page d'accueil. */
import { INSECABLE } from './format';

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
const GROUPES = 'Sites des groupes et Le Nouvelliste Maroc (réseau CDCI)';
const RELEVE = '2026-12-23';

export const CHIFFRES = {
  centresSante: { valeur: 2907, source: PORTAIL_ECONOMIE, date: '2024' },
  pharmacies: { valeur: 1212, source: AIRP, date: RELEVE },
  guichets: { valeur: 688, source: BCEAO, date: '2024' },
  magasins: { valeur: 269, source: GROUPES, date: RELEVE },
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

export const NOM_SITE = 'StatsCi';

export const HEROS = {
  titre: 'Le pays, bien chargé',
  texte: 'Sept familles à bord du gbaka. Plus il y a de lieux, plus la caisse est grosse.',
  bouton: 'Ouvre les caisses',
  rejouer: 'Rejouer',
  pause: 'Pause',
  reprendre: 'Reprendre',
  gbaka: 'Tout le pays à bord',
  lieux: 'lieux',
} as const;

export const CONTRIBUER = {
  titre: `Il reste de la place sur le toit. Tu montes${INSECABLE}?`,
  ajouter: 'Ajoute ta donnée',
  code: 'Regarde le code source',
} as const;
