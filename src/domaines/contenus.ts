import type { EntreeDomaine } from './registre';
import type { Contenu, Definition } from './types';

export interface DomaineCharge {
  definition: Definition;
  contenu: Contenu;
}

const enMemoire = new Map<string, Promise<DomaineCharge>>();

/**
 * Charge un domaine une seule fois. Un échec est gardé aussi : sinon React relancerait le chargement sans fin.
 * Le bouton « Réessaie » recharge la page.
 */
export function ouvrirDomaine(entree: EntreeDomaine): Promise<DomaineCharge> {
  const deja = enMemoire.get(entree.id);
  if (deja) return deja;
  const chargement = entree.charger().then(async ({ default: definition }) => ({ definition, contenu: await definition.construire() }));
  enMemoire.set(entree.id, chargement);
  return chargement;
}
