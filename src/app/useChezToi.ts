import { useSyncExternalStore } from 'react';
import { LIEUX_CHEZ_TOI, type LieuChezToi } from '../contenu/lieux-chez-toi';
import { enAdresse } from '../domaines/recherche';
import { garderChoix, lireChoix, oublierChoix } from './memoire';

const CLE = 'statsci-chez-toi';
const abonnes = new Set<() => void>();
const abonner = (prevenir: () => void) => {
  abonnes.add(prevenir);
  // Un autre onglet a changé de lieu.
  addEventListener('storage', prevenir);
  return () => {
    abonnes.delete(prevenir);
    removeEventListener('storage', prevenir);
  };
};

/** Le lieu choisi, gardé dans cet appareil seulement. null : rien de choisi. */
export const lireChezToi = (): LieuChezToi | null => LIEUX_CHEZ_TOI.find((l) => l.id === lireChoix(CLE)) ?? null;

/** Choisit un lieu, ou l'oublie. */
export function changerChezToi(id: string | null): void {
  if (id) garderChoix(CLE, id);
  else oublierChoix(CLE);
  for (const prevenir of abonnes) prevenir();
}

export const useChezToi = (): LieuChezToi | null => useSyncExternalStore(abonner, lireChezToi, () => null);

/** Ce lieu, tel qu'une page le connaît : sa commune, sinon sa région, sa ville ou son district. undefined : la page ne l'a pas. */
export function chezToiDans<T extends { id?: string; nom: string }>(lieu: LieuChezToi | null, liste: readonly T[]): T | undefined {
  for (const cle of lieu?.cles ?? []) {
    const trouve = liste.find((x) => (x.id ?? enAdresse(x.nom)) === cle || enAdresse(x.nom) === cle);
    if (trouve) return trouve;
  }
  return undefined;
}

/** Le nom sous lequel une fiche de relevé connaît ce lieu : la commune, ou la ville de la région. */
export const nomChezToi = (lieu: LieuChezToi | null, noms: readonly string[]): string => noms.find((n) => n === (lieu?.ville ?? lieu?.nom)) ?? '';
