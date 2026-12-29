/** Ouvre le menu sur une famille, depuis n'importe quel endroit de la page : l'en-tête écoute, les caisses demandent. */
import { useEffect, useEffectEvent } from 'react';
import type { IdFamille } from '../domaines/registre';

const ecoutes = new Set<(id: IdFamille) => void>();

export const ouvrirFamille = (id: IdFamille) => ecoutes.forEach((ecoute) => ecoute(id));

export function useDemandeDeFamille(repondre: (id: IdFamille) => void) {
  const ecoute = useEffectEvent(repondre);
  useEffect(() => {
    const recevoir = (id: IdFamille) => ecoute(id);
    ecoutes.add(recevoir);
    return () => void ecoutes.delete(recevoir);
  }, []);
}
