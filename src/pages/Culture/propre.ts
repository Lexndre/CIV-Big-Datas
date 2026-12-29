import { INSECABLE } from '../../contenu/format';

/** Les espaces des guillemets, des signes doubles et des grands nombres ne se coupent pas. */
export const propre = (texte: string) => texte.replaceAll(/ ([:%»?])/g, `${INSECABLE}$1`).replaceAll(/(\d) (?=\d{3}\b)/g, `$1${INSECABLE}`).replaceAll('« ', `«${INSECABLE}`);
