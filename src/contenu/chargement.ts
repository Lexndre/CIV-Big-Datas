/** Ce que porte le gbaka : une caisse par famille de sujets. */
import { FAMILLES, pagesDe, type IdFamille } from '../domaines/registre';
import { INSECABLE, formater } from './format';

export interface FamilleABord {
  id: IdFamille;
  nom: string;
  /** Les adresses de ses pages. */
  pages: readonly string[];
  /** Total des lieux de ses sujets. null : aucun de ses sujets ne compte de lieux. */
  nombre: number | null;
}

export const CHARGEMENT: readonly FamilleABord[] = FAMILLES.map((f) => {
  const pages = pagesDe(f);
  return { id: f.id, nom: f.nom, pages: pages.map((p) => p.chemin), nombre: pages.reduce((total, p) => total + (('nombre' in p && p.nombre?.valeur) || 0), 0) || null };
});

/** Ce qu'on lit sur la caisse : ses lieux, sinon ses pages. */
export const etiquette = ({ nombre, pages }: FamilleABord) => (nombre !== null ? formater(nombre) : `${pages.length} page${pages.length > 1 ? 's' : ''}`);

/** L'ancre d'une famille : l'accueil ouvre le menu dessus. */
export const ancreFamille = (id: IdFamille) => `famille-${id}`;

export const DESCRIPTION_GBAKA = `Un gbaka porte une caisse par famille${INSECABLE}: ${CHARGEMENT.map((f) => `${f.nom.toLowerCase()} ${etiquette(f)}`).join(', ')}.`;
