/** Repères de la scène principale, en unités du viewBox. */
export const LARGEUR = 620;
export const HAUTEUR = 960;
/** Largeur maximale de la scène à l'écran, en pixels. */
export const LARGEUR_MAX = 560;
/** Ligne du sol des bâtiments. */
export const SOL = 738;
/** Haut de la route. */
export const ROUTE = 783;
/** Longueur du motif de la rue, avant répétition. */
export const PERIODE = 3000;
export const PERIODE_ROUTE = 2550;

export const plage = (n: number): number[] => Array.from({ length: Math.max(0, n) }, (_, i) => i);
