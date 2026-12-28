/** Ce que les fiches gardent dans le téléphone, et comment elles l'envoient. */
import { telecharger } from '../../ui/telecharger';

/** Abidjan est à l'heure universelle. */
export const aujourdhui = () => new Date().toISOString().slice(0, 10);

export function lireGardes<T>(cle: string, relire: (texte: string | null) => T[]): T[] {
  try {
    return relire(localStorage.getItem(cle));
  } catch {
    return [];
  }
}

/** Faux si le téléphone refuse : navigation privée, ou plus de place. */
export function garder(cle: string, liste: readonly unknown[]): boolean {
  try {
    localStorage.setItem(cle, JSON.stringify(liste));
    return true;
  } catch {
    return false;
  }
}

export const enregistrerFichier = (nom: string, contenu: string) => telecharger(nom, contenu, 'text/csv;charset=utf-8');

/** Ouvre le partage du téléphone. Sans partage possible, télécharge. */
export async function envoyer(nom: string, contenu: string, titre: string) {
  const fichier = new File([contenu], nom, { type: 'text/csv' });
  if (!navigator.canShare?.({ files: [fichier] })) return enregistrerFichier(nom, contenu);
  // Un refus n'est pas une erreur : la personne a fermé la fenêtre.
  await navigator.share({ files: [fichier], title: titre }).catch(() => undefined);
}
