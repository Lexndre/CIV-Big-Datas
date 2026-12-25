import { memo, useId, type ReactNode } from 'react';
import { HEROS } from '../contenu/accueil';
import { DESCRIPTION_GBAKA } from '../contenu/chargement';
import { HAUTEUR, LARGEUR } from './dimensions';
import { BoiteOblique } from './formes';
import { KX, KY, contour, nb } from './geometrie';
import { DecoupesPile, Pile, charger } from './Pile';

const L = 430;
const H = 170;
const PROFONDEUR = 240;
const GARDE_AU_SOL = 26;
const AXE = 300;
const MILIEU = 858;

/** Décalage du fond par rapport à l'avant. */
const DX = PROFONDEUR * KX;
const DY = PROFONDEUR * KY;
/** Coin avant, en bas à gauche. */
const X = AXE - L / 2 - DX / 2;
const Y = MILIEU + DY / 2;
const Y_TOIT = Y - GARDE_AU_SOL - H;
/** Centre du toit : la pile y est posée. */
const SOL_PILE = MILIEU - GARDE_AU_SOL - H;

const CHARGEMENT_POSE = charger(SOL_PILE);

const RoueGbaka = ({ x }: { x: number }) => (
  <g transform={`translate(${x} 166)`}>
    <circle r="33" fill="#1d1a22" />
    <g className="roue">
      <circle r="17" fill="#d9dde0" />
      <path d="M-15 0h30M0 -15v30" stroke="#7d868c" strokeWidth="5" />
    </g>
    <circle r="6" fill="#1d1a22" />
  </g>
);

const Flanc = () => (
  <>
    <path d="M0 84h430v26H0z" fill="#ef7d1a" />
    <path d="M0 110h430v6H0z" fill="#1d7a4c" />
    {[20, 102, 184, 266].map((x) => (
      <g key={x}>
        <path d={`M${x} 22h72v50H${x}z`} fill="#20384a" />
        <path d={`M${x + 8} 72l26-50h16L${x + 24} 72z`} fill="#5f8299" opacity="0.6" />
      </g>
    ))}
    <path d="M348 20h62v132h-62z" fill="none" stroke="#9aa5ab" strokeWidth="3" />
    <path d="M356 28h46v44h-46z" fill="#20384a" />
    <path d="M356 118h18v5h-18z" fill="#4a545a" />
    <text x="174" y="104" textAnchor="middle" fontFamily="Jost, sans-serif" fontWeight="700" fontSize="21" fill="#2a1200">
      {HEROS.gbaka}
    </text>
    <RoueGbaka x={84} />
    <RoueGbaka x={330} />
  </>
);

/** L'avant du véhicule, dessiné dans un repère de 100 de large. */
const Avant = () => (
  <>
    <path d="M10 18h80v56H10z" fill="#20384a" />
    <path d="M22 74l22-56h14L36 74z" fill="#5f8299" opacity="0.6" />
    <path d="M0 84h100v26H0z" fill="#d96a0c" />
    <path d="M0 110h100v6H0z" fill="#17633d" />
    <circle cx="17" cy="130" r="8" fill="#fff2b8" />
    <circle cx="83" cy="130" r="8" fill="#fff2b8" />
    <path d="M32 122h36v16H32z" fill="#3a4349" />
    <path d="M0 148h100v12H0z" fill="#4a545a" />
  </>
);

const GALERIE = contour([
  [X + 16, Y_TOIT - 5],
  [X + L - 10, Y_TOIT - 5],
  [X + L + DX - 16, Y_TOIT - DY + 5],
  [X + DX + 10, Y_TOIT - DY + 5],
]);

const Carrosserie = () => (
  <>
    <BoiteOblique
      x={X}
      y={Y - GARDE_AU_SOL}
      l={L}
      h={H}
      profondeur={PROFONDEUR}
      c="#f3f5f4"
      facade={<Flanc />}
      cote={<Avant />}
      largeurCote={100}
    />
    <path d={GALERIE} fill="none" stroke="#4a545a" strokeWidth="5" strokeLinejoin="round" />
  </>
);

const Arrivee = ({ ombre, children }: { ombre: ReactNode; children: ReactNode }) => (
  <g className="arrivee">
    {ombre}
    <g className="tasse">
      <g className="moteur">{children}</g>
    </g>
  </g>
);

/** Le gbaka et sa pile de caisses. */
export const Gbaka = memo(function Gbaka() {
  const ids = useId();
  const pile = { chargement: CHARGEMENT_POSE, ids };
  return (
    <svg
      viewBox={`0 0 ${LARGEUR} ${HAUTEUR}`}
      role="group"
      aria-label={DESCRIPTION_GBAKA}
      style={{ display: 'block', width: '100%', overflow: 'visible' }}
    >
      <defs>
        <filter id={`${ids}-flou`} x="-20%" y="-40%" width="140%" height="180%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
        <clipPath id={`${ids}-toit`}>
          <path d={`M${nb(X)} ${nb(Y_TOIT)}l${nb(DX)} ${nb(-DY)}h${L}l${nb(-DX)} ${nb(DY)}z`} />
        </clipPath>
        <DecoupesPile {...pile} />
      </defs>
      <Arrivee
        ombre={
          <path
            d={`M${nb(X - 14)} ${nb(Y + 6)}l${nb(DX)} ${nb(-DY)}h${L + 34}l${nb(-DX)} ${nb(DY)}z`}
            fill="#14101a"
            opacity=".5"
            filter={`url(#${ids}-flou)`}
          />
        }
      >
        <g aria-hidden="true">
          <Carrosserie />
        </g>
        <Pile {...pile} />
      </Arrivee>
    </svg>
  );
});
