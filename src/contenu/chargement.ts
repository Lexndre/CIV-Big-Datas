/** Ce que porte le gbaka : une caisse par famille de sujets. */
import { FAMILLES, SUJETS, type IdFamille } from '../domaines/registre';
import { INSECABLE, formater } from './format';

export interface FamilleABord {
  id: IdFamille;
  nom: string;
  sujets: { nom: string; chemin: string; nombre: number | null }[];
  /** Total des lieux de ses sujets. null : aucun de ses sujets ne compte de lieux. */
  nombre: number | null;
}

export const CHARGEMENT: readonly FamilleABord[] = FAMILLES.map(({ id, nom }) => {
  const sujets = SUJETS.filter((d) => d.famille === id && !('horsAccueil' in d)).map((d) => ({ nom: d.nom, chemin: d.chemin, nombre: ('nombre' in d && d.nombre?.valeur) || null }));
  return { id, nom, sujets, nombre: sujets.reduce((total, d) => total + (d.nombre ?? 0), 0) || null };
});

export const PRETES = CHARGEMENT.filter((f) => f.sujets.length > 0);
export const BIENTOT_A_BORD = CHARGEMENT.filter((f) => f.sujets.length === 0);

/** Ce qu'on lit sur la caisse : ses lieux, sinon ses sujets. */
export const etiquette = ({ nombre, sujets }: FamilleABord) =>
  nombre !== null ? formater(nombre) : sujets.length ? `${sujets.length} sujet${sujets.length > 1 ? 's' : ''}` : 'bientôt';

/** L'ancre de la carte qui donne les sujets d'une famille. */
export const ancreFamille = (id: IdFamille) => `famille-${id}`;

export const DESCRIPTION_GBAKA =
  `Un gbaka porte une caisse par famille${INSECABLE}: ${PRETES.map((f) => `${f.nom.toLowerCase()} ${etiquette(f)}`).join(', ')}.` +
  (BIENTOT_A_BORD.length ? ` Bientôt${INSECABLE}: ${BIENTOT_A_BORD.map((f) => f.nom).join(', ')}.` : '');
