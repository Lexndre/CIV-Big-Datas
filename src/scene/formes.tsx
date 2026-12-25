import { Fragment, type ReactNode } from 'react';
import { SOL, plage } from './dimensions';
import { KX, KY, contour, extruder, melanger, nb, type Point } from './geometrie';

interface RectProps {
  x: number;
  y: number;
  l: number;
  h: number;
  c: string;
  rayon?: number;
}

export const Rect = ({ x, y, l, h, c, rayon }: RectProps) => (
  <rect x={nb(x)} y={nb(y)} width={nb(l)} height={nb(h)} fill={c} rx={rayon} />
);

interface TexteProps {
  x: number;
  y: number;
  taille: number;
  c: string;
  graisse?: number;
  children: ReactNode;
}

export const Texte = ({ x, y, taille, c, graisse = 700, children }: TexteProps) => (
  <text x={x} y={y} textAnchor="middle" fontFamily="Jost, sans-serif" fontWeight={graisse} fontSize={taille} fill={c}>
    {children}
  </text>
);

const VITRE = '#20384a';

interface FenetreProps {
  x: number;
  y: number;
  l: number;
  h: number;
  c?: string;
}

/** Fenêtre avec son reflet. */
export const Fenetre = ({ x, y, l, h, c = VITRE }: FenetreProps) => (
  <>
    <Rect x={x} y={y} l={l} h={h} c={c} />
    <path
      d={`M${nb(x + l * 0.15)} ${nb(y + h)}l${nb(l * 0.35)} ${nb(-h)}h${nb(l * 0.2)}l${nb(-l * 0.35)} ${nb(h)}z`}
      fill="#5f8299"
      opacity=".6"
    />
  </>
);

interface RangeeProps extends FenetreProps {
  nombre: number;
  pas: number;
}

export const RangeeFenetres = ({ nombre, pas, x, ...fenetre }: RangeeProps) =>
  plage(nombre).map((i) => <Fenetre key={i} x={x + i * pas} {...fenetre} />);

interface FenetresCoteProps {
  etages: number;
  profondeur: number;
  y: number;
  pas: number;
  h: number;
  c?: string;
}

/** Deux colonnes de fenêtres sur la face de droite. */
export const FenetresCote = ({ etages, profondeur, y, pas, h, c = '#182b39' }: FenetresCoteProps) =>
  plage(etages).map((j) => (
    <Fragment key={j}>
      <Rect x={profondeur * 0.18} y={y + j * pas} l={profondeur * 0.24} h={h} c={c} />
      <Rect x={profondeur * 0.58} y={y + j * pas} l={profondeur * 0.24} h={h} c={c} />
    </Fragment>
  ));

export const Auvent = ({ l, y, c }: { l: number; y: number; c: string }) => (
  <>
    <Rect x={0} y={y} l={l} h={15} c="#ffffff" />
    {plage(10).map((k) => (
      <Rect key={k} x={(k * l) / 10} y={y} l={l / 20} h={15} c={c} />
    ))}
  </>
);

/** Ombre d'un bâtiment sur le trottoir. */
export const OmbreSol = ({ x, l, profondeur }: { x: number; l: number; profondeur: number }) => (
  <path
    d={`M${x - 8} ${SOL + 5}l${nb(profondeur * KX)} ${nb(-profondeur * KY)}h${l + 26}l${nb(-profondeur * KX)} ${nb(profondeur * KY)}z`}
    fill="#1c1420"
    opacity=".18"
  />
);

interface BoiteObliqueProps {
  /** Coin avant, en bas à gauche. */
  x: number;
  y: number;
  l: number;
  h: number;
  profondeur: number;
  c: string;
  facade?: ReactNode;
  cote?: ReactNode;
  /** Largeur du repère dans lequel le côté est dessiné. */
  largeurCote?: number;
  ombrage?: number;
}

/** Boîte en projection oblique : la face avant n'est jamais déformée. */
export function BoiteOblique({ x, y, l, h, profondeur, c, facade, cote, largeurCote = profondeur, ombrage = 0.72 }: BoiteObliqueProps) {
  const a = profondeur * KX;
  const b = profondeur * KY;
  const clair = melanger(c, 1.25);
  return (
    <>
      <path
        d={`M${nb(x)} ${nb(y - h)}l${nb(a)} ${nb(-b)}h${nb(l)}l${nb(-a)} ${nb(b)}z`}
        fill={clair}
        stroke={clair}
        strokeWidth="1"
      />
      <g transform={`matrix(${(a / largeurCote).toFixed(4)} ${(-b / largeurCote).toFixed(4)} 0 1 ${nb(x + l)} ${nb(y - h)})`}>
        <path d={`M0 0h${largeurCote}v${h}H0z`} fill={melanger(c, ombrage)} />
        {cote}
      </g>
      <g transform={`translate(${nb(x)} ${nb(y - h)})`}>
        <path d={`M0 0h${l}v${h}H0z`} fill={c} />
        {facade}
      </g>
    </>
  );
}

interface ExtrusionProps {
  profil: readonly Point[];
  profondeur: number;
  couleur: (arete: number) => string;
  x?: number;
  y?: number;
}

export const Extrusion = ({ profil, profondeur, couleur, x, y }: ExtrusionProps) =>
  extruder(profil, profondeur, x, y).map(({ d, arete }) => (
    <path key={arete} d={d} fill={couleur(arete)} stroke={couleur(arete)} strokeWidth=".7" />
  ));

export const Polygone = ({ points, c, x, y }: { points: readonly Point[]; c: string; x?: number; y?: number }) => (
  <path d={contour(points, x, y)} fill={c} />
);
