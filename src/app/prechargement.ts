import { ouvrirDomaine } from '../domaines/contenus';
import { PRATIQUES, REGISTRE } from '../domaines/registre';

export const pageDomaine = () => import('../pages/Domaine/Domaine');

/** Charge la page d'un sujet pendant que sa caisse s'ouvre. */
export function precharger(chemin: string) {
  const entree = REGISTRE.find((d) => d.chemin === chemin);
  void PRATIQUES.find((d) => d.chemin === chemin)?.charger().catch(() => undefined);
  // Un échec ici sera signalé par la page elle-même.
  if (entree) void Promise.all([pageDomaine(), ouvrirDomaine(entree)]).catch(() => undefined);
}
