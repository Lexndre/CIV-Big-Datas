/**
 * Les entrées par besoin : douze phrases, et chacune mène à deux ou trois pages.
 * `pages` donne les identifiants dans l'ordre de préférence, y compris ceux des pages à venir :
 * seules les trois premières déjà ouvertes s'affichent. Une page qui ouvre prend donc sa place toute seule.
 */
import { CHEMIN_BESOINS, FAMILLES, SUJETS, type IdFamille, type Sujet } from '../domaines/registre';
import { INSECABLE } from './format';

export interface Besoin {
  id: string;
  phrase: string;
  pages: readonly string[];
}

export const BESOINS: readonly Besoin[] = [
  { id: 'malade', phrase: 'Je suis malade', pages: ['soins', 'maladies', 'pharmacies', 'sante'] },
  { id: 'enfant', phrase: "J'attends un enfant", pages: ['avoir-un-enfant', 'demarches', 'soins'] },
  { id: 'examen', phrase: 'Je prépare un examen', pages: ['education', 'etudes', 'concours', 'cout-de-la-vie'] },
  { id: 'travail', phrase: 'Je cherche un travail', pages: ['travail', 'fiches-metiers', 'concours', 'metiers'] },
  { id: 'activite', phrase: 'Je veux lancer mon activité', pages: ['metiers', 'creer', 'impots', 'entreprises', 'travail'] },
  { id: 'champ', phrase: 'Je cultive un champ', pages: ['agriculture', 'se-lancer-aux-champs', 'nature'] },
  { id: 'louer', phrase: 'Je cherche une maison à louer', pages: ['logement', 'quartier', 'transport'] },
  { id: 'construire', phrase: 'Je veux construire', pages: ['terrain', 'credit', 'logement', 'demarches'] },
  { id: 'papier', phrase: "J'ai besoin d'un papier", pages: ['demarches', 'qui-fait-quoi', 'vie-publique'] },
  { id: 'probleme', phrase: "J'ai un problème avec quelqu'un", pages: ['droits', 'justice', 'droits-au-travail', 'numeros-utiles', 'securite'] },
  { id: 'voyager', phrase: 'Je veux voyager dans le pays', pages: ['quoi-voir', 'week-ends', 'transport', 'metropoles'] },
  { id: 'investir', phrase: 'Je veux investir ici', pages: ['entreprises', 'creer', 'economie', 'commerce-exterieur'] },
];

/** Les quatre besoins montrés à côté des pages de chaque famille. */
const PAR_FAMILLE: Record<IdFamille, readonly [string, string, string, string]> = {
  'sante-ecole': ['malade', 'enfant', 'examen', 'travail'],
  'argent-courses': ['louer', 'activite', 'construire', 'investir'],
  'maison-trajets': ['louer', 'construire', 'papier', 'voyager'],
  'travail-economie': ['travail', 'activite', 'champ', 'investir'],
  'papiers-droits': ['papier', 'probleme', 'enfant', 'construire'],
  'culture-sorties': ['voyager', 'examen', 'activite', 'papier'],
  'pays-habitants': ['voyager', 'champ', 'enfant', 'investir'],
};

export const TU_CHERCHES = { titre: `Tu cherches quoi${INSECABLE}?`, texte: 'Douze besoins, et les pages qui y répondent.', tous: 'Tous les besoins' } as const;

export const besoinsDe = (famille: IdFamille): Besoin[] => PAR_FAMILLE[famille].map((id) => BESOINS.find((b) => b.id === id)!);

const MAX = 3;
/** Les pages déjà ouvertes qui répondent à un besoin. */
export const pagesDuBesoin = ({ pages }: Besoin): Sujet[] => pages.flatMap((id) => SUJETS.find((s) => s.id === id) ?? []).slice(0, MAX);

export const lienDuBesoin = ({ id }: Besoin) => `${CHEMIN_BESOINS}#${id}`;

/** La couleur d'un besoin est celle de la caisse où l'on va d'abord. */
export const familleDuBesoin = (b: Besoin): IdFamille => FAMILLES.find((f) => (f.pages as readonly string[]).includes(pagesDuBesoin(b)[0]!.id))!.id;
