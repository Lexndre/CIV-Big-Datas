import { chercherPartout, type Matiere, type Resultat } from '../../src/recherche/moteur';

/** Les résultats de la recherche pour une ou plusieurs pages, par leur nom. */
export const surLesPages = (matiere: Matiere, demande: string, ...pages: string[]): Resultat[] => chercherPartout(matiere, demande).flatMap((g) => (pages.includes(g.nom) ? g.resultats : []));
