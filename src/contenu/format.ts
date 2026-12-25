/** Espace insécable. */
export const INSECABLE = '\u00a0';

/** Nombre au format français : 43 200. Une donnée absente s'écrit « n.d. ». */
export const formater = (n: number | null): string =>
  n === null ? 'n.d.' : String(n).replace(/\B(?=(\d{3})+$)/g, INSECABLE);
