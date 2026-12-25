export interface Etiquette {
  cle: string;
  texte: string;
  /** Position en pixels, avant déplacement de la carte. */
  x: number;
  y: number;
  taille: number;
  /** Un chiffre écrit juste dessous. */
  sous?: string;
  genre: 'commune' | 'quartier' | 'repere' | 'eau';
  /** Trait vers l'endroit nommé, quand le nom ne tient pas dessus. */
  vers?: { x: number; y: number };
  /** Passe même si la place est prise. */
  toujours?: boolean;
  /** Déplacements verticaux possibles si la place est prise. */
  sinon?: readonly number[];
}

export interface Boite {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** Hauteur de la ligne du chiffre. */
export const SOUS = 17;

const LARGEUR_LETTRE = { commune: 0.72, quartier: 0.53, repere: 0.55, eau: 0.55 };

/** La place que prend un nom à l'écran. */
export function boite({ texte, x, y, taille, genre, sous }: Etiquette): Boite {
  const l = (Math.max(texte.length, sous?.length ?? 0) * taille * LARGEUR_LETTRE[genre]) / 2 + 3;
  const h = taille * 0.62;
  return { x1: x - l, y1: y - h, x2: x + l, y2: y + h + (sous ? SOUS : 0) };
}

const touche = (a: Boite, b: Boite) => a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;

/** Garde les étiquettes dans l'ordre reçu, et retire celles qui en couvriraient une autre ou un dessin. */
export function placer(etiquettes: readonly Etiquette[], obstacles: readonly Boite[] = []): Etiquette[] {
  const prises = [...obstacles];
  /** Les communes nommées, dans l'ordre reçu : sur un petit écran, une suivante ne couvre pas une précédente. */
  const noms: { cle: string; b: Boite }[] = [];
  for (const e of etiquettes) {
    if (e.genre !== 'commune') continue;
    const b = boite({ ...e, sous: undefined });
    if (!noms.some((n) => touche(b, n.b))) noms.push({ cle: e.cle, b });
  }
  const chiffres: Boite[] = [];
  return etiquettes.flatMap((recue) => {
    let e = recue;
    if (e.genre === 'commune' && !noms.some((n) => n.cle === e.cle)) return [];
    if (e.sous) {
      const b = boite(e);
      const dessous = { ...b, y1: b.y2 - SOUS };
      // Sur un petit écran, le chiffre s'efface plutôt que de couvrir un nom. La légende le donne aussi.
      if (noms.some((n) => n.cle !== e.cle && touche(dessous, n.b)) || chiffres.some((c) => touche(dessous, c))) e = { ...e, sous: undefined };
      else chiffres.push(dessous);
    }
    for (const dy of [0, ...(e.sinon ?? [])]) {
      const essai = dy ? { ...e, y: e.y + dy } : e;
      const b = boite(essai);
      // Le nom d'une commune passe avant les dessins, et le lieu choisi passe toujours.
      if (e.genre !== 'commune' && !e.toujours && prises.some((p) => touche(b, p))) continue;
      prises.push(b);
      return [essai];
    }
    return [];
  });
}
