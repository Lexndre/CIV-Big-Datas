/** Projections, couleurs et extrusion. Porté de generateur/gbaka.py. */

export type Point = readonly [x: number, y: number];

const radians = (degres: number) => (degres * Math.PI) / 180;

/** Inclinaison de la caméra pour les caisses. */
const PLONGEE = radians(17);

/** Projection oblique : décalage vers la droite et vers le haut, par unité de profondeur. */
export const KX = 0.42;
export const KY = 0.36;

/** Projection orthographique d'un point, après rotation de l'objet sur lui-même. */
export function projeter(x: number, y: number, z: number, angle: number): Point {
  const a = radians(angle);
  const fond = -x * Math.sin(a) + z * Math.cos(a);
  return [x * Math.cos(a) + z * Math.sin(a), -y * Math.cos(PLONGEE) + fond * Math.sin(PLONGEE)];
}

/** Assombrit une couleur (k ≤ 1) ou l'éclaircit vers le blanc (k > 1). */
export function melanger(couleur: string, k: number): string {
  const canal = (debut: number) => {
    const v = parseInt(couleur.slice(debut, debut + 2), 16);
    const m = k <= 1 ? v * k : 255 - (255 - v) * (2 - k);
    return Math.trunc(Math.max(0, Math.min(255, m)))
      .toString(16)
      .padStart(2, '0');
  };
  return `#${canal(1)}${canal(3)}${canal(5)}`;
}

/** Nombre court pour un attribut SVG : une décimale au plus. */
export function nb(v: number): string {
  // Python arrondit les demis au chiffre pair, JavaScript vers l'extérieur.
  const demi = Number.isInteger(v * 4) && !Number.isInteger(v * 2);
  const arrondi = demi ? (2 * Math.round((v * 10) / 2)) / 10 : v;
  return arrondi.toFixed(1).replace(/\.0$/, '');
}

/** « M x yL x y…z » */
export const contour = (points: readonly Point[], dx = 0, dy = 0): string =>
  `M${points.map(([x, y]) => `${nb(x + dx)} ${nb(y + dy)}`).join('L')}z`;

/** Matrice qui pose un dessin de largeur × hauteur sur la face d'origine o et d'arêtes o→u, o→v. */
export function matriceFace(o: Point, u: Point, v: Point, cx: number, cy: number, largeur = 100, hauteur = 100): string {
  const m = [
    (u[0] - o[0]) / largeur,
    (u[1] - o[1]) / largeur,
    (v[0] - o[0]) / hauteur,
    (v[1] - o[1]) / hauteur,
    o[0] + cx,
    o[1] + cy,
  ];
  return `matrix(${m.map((q) => q.toFixed(4)).join(' ')})`;
}

/** Éclairage d'une face : la lumière vient de l'avant gauche. */
export const eclairage = (angle: number): number => 0.7 + 0.32 * Math.max(0, Math.cos(radians(angle + 28)));

/** Les quatre coins d'un rectangle horizontal, projetés. */
export const coinsHorizontaux = (largeur: number, profondeur: number, y: number, angle: number, k = 1): Point[] =>
  (
    [
      [-largeur / 2, -profondeur / 2],
      [largeur / 2, -profondeur / 2],
      [largeur / 2, profondeur / 2],
      [-largeur / 2, profondeur / 2],
    ] as const
  ).map(([x, z]) => projeter(x * k, y, z * k, angle));

export interface FaceExtrudee {
  d: string;
  /** Rang de l'arête dans le profil, pour choisir la couleur. */
  arete: number;
}

/** Profil (sens horaire) extrudé vers le fond : ne garde que les faces visibles, de gauche à droite. */
export function extruder(profil: readonly Point[], profondeur: number, x = 0, y = 0): FaceExtrudee[] {
  const a = profondeur * KX;
  const b = -profondeur * KY;
  return profil
    .map((p, arete) => {
      const q = profil[(arete + 1) % profil.length] ?? p;
      const visible = (q[1] - p[1]) * KX + (q[0] - p[0]) * KY > 0.01;
      const d =
        `M${nb(p[0] + x)} ${nb(p[1] + y)}L${nb(q[0] + x)} ${nb(q[1] + y)}` +
        `l${nb(a)} ${nb(b)}L${nb(p[0] + x + a)} ${nb(p[1] + y + b)}z`;
      return { d, arete, visible, milieu: (p[0] + q[0]) / 2 };
    })
    .filter((f) => f.visible)
    .sort((f, g) => f.milieu - g.milieu)
    .map(({ d, arete }) => ({ d, arete }));
}

/** Arête d'une caisse : le volume est proportionnel au nombre de lieux. */
export const areteCaisse = (nombre: number): number => 15 * Math.cbrt(nombre);
