/** Reconnaître un chiffre que nous avons calculé : sa source commence par « Calcul : ». */
import { INSECABLE } from '../contenu/format';

const CALCUL = /^Calcul\s?:\s/;
const MARQUE = /^(?:Calcul|Notre relevé)\s?:\s/;

export const estUnCalcul = (source: string | null | undefined): boolean => CALCUL.test(source ?? '');
/** La source sans sa marque, quand la marque est dessinée à côté. */
export const sansMarque = (source: string): string => source.replace(MARQUE, '');
/** Dans une ligne de sources, sous une page. */
export const enMots = (source: string): string => (estUnCalcul(source) ? `notre calcul, à partir de${INSECABLE}: ${sansMarque(source)}` : source);
