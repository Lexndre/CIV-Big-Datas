import type { ReactNode } from 'react';
import type { IdFamille } from '../domaines/registre';
import { eclairage, matriceFace, melanger, nb, projeter, type Point } from './geometrie';

interface Habillage {
  c: string;
  /** Rotation de la caisse sur elle-même, en degrés. */
  angle: number;
  /** Les dessins occupent un carré de 100 × 100, plaqué sur chaque face. */
  devant: (nombre: string) => ReactNode;
  cote: ReactNode;
  dessus?: ReactNode;
}

const Nombre = ({ y, taille, c, children }: { y: number; taille: number; c: string; children: string }) => (
  <text x="50" y={y} textAnchor="middle" fontFamily="Jost, sans-serif" fontWeight="600" fontSize={taille} fill={c}>
    {children}
  </text>
);

/** Petites caisses : le nombre de pages. */
const Mention = ({ c, children }: { c: string; children: string }) => (
  <Nombre y={92} taille={19} c={c}>
    {children}
  </Nombre>
);

export const HABILLAGES: Record<IdFamille, Habillage> = {
  'sante-ecole': {
    c: '#f4f1ea',
    angle: -12,
    devant: (nombre) => (
      <>
        <path d="M0 78h100v22H0z" fill="#2563b8" />
        <path d="M50 68C20 48 18 34 22 24c5-12 21-13 28-1 7-12 23-11 28 1 4 10 2 24-28 44z" fill="#d8362a" />
        <path d="M26 41h14l5-12 8 22 5-10h16" fill="none" stroke="#ffffff" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
        <Nombre y={96} taille={19} c="#ffffff">
          {nombre}
        </Nombre>
      </>
    ),
    // Un crayon, pour l'école.
    cote: (
      <>
        <path d="M0 78h100v22H0z" fill="#1c4d92" />
        <path d="M26 26h48v36H26z" fill="#f5b32a" />
        <path d="M42 26h16v36H42z" fill="#d9930f" />
        <path d="M26 26L50 6l24 20z" fill="#ffe3c2" />
        <path d="M41 13.5L50 6l9 7.5z" fill="#2b1a2e" />
        <path d="M26 62h48v9H26z" fill="#d8362a" />
      </>
    ),
  },
  'argent-courses': {
    c: '#f5b32a',
    angle: 14,
    devant: (nombre) => (
      <>
        <rect x="7" y="7" width="86" height="86" rx="6" fill="none" stroke="#7a4a00" strokeWidth="3" />
        <circle cx="50" cy="36" r="22" fill="#7a4a00" />
        <circle cx="50" cy="36" r="16" fill="#ffe08a" />
        <path d="M50 36V23M50 36l11 7M50 36l-11 7" stroke="#7a4a00" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="50" cy="36" r="5" fill="#7a4a00" />
        <Nombre y={86} taille={28} c="#3d2500">
          {nombre}
        </Nombre>
      </>
    ),
    // Un cageot de fruits, pour les courses.
    cote: (
      <>
        <circle cx="28" cy="38" r="18" fill="#e23c2c" />
        <circle cx="72" cy="38" r="18" fill="#2f9e4f" />
        <circle cx="50" cy="28" r="18" fill="#ef7d1a" />
        <path d="M8 46h84v44H8z" fill="#8e2c12" />
        <path d="M8 58h84v5H8zM8 74h84v5H8z" fill="#e4572e" />
      </>
    ),
  },
  'maison-trajets': {
    c: '#2f9fb5',
    angle: 14,
    devant: (mention) => (
      <>
        <path d="M50 8L86 40H76V72H24V40H14z" fill="#fff6e4" />
        <path d="M42 48h16v24H42z" fill="#0d5566" />
        <Mention c="#06303a">{mention}</Mention>
      </>
    ),
    cote: (
      <>
        <path d="M0 40h100v24H0z" fill="#3a4349" />
        <path d="M6 50h18v4H6zM40 50h18v4H40zM74 50h18v4H74z" fill="#ffffff" />
      </>
    ),
  },
  'travail-economie': {
    c: '#c98a52',
    angle: -10,
    devant: (mention) => (
      <>
        <path d="M38 24v-10h24v10" fill="none" stroke="#3b1f0a" strokeWidth="6" />
        <path d="M16 24h68v46H16z" fill="#6b3a16" />
        <path d="M16 44h68" stroke="#3b1f0a" strokeWidth="4" />
        <path d="M43 39h14v11H43z" fill="#ffd25e" />
        <Mention c="#2a1200">{mention}</Mention>
      </>
    ),
    cote: <path d="M14 76V54h16v22zM42 76V36h16v40zM70 76V18h16v58z" fill="#6b3a16" />,
  },
  'pays-habitants': {
    c: '#8e4fa8',
    angle: -14,
    devant: (mention) => (
      <>
        <g fill="#ffe3c2">
          <circle cx="24" cy="30" r="10" />
          <circle cx="76" cy="30" r="10" />
          <path d="M8 70c0-34 32-34 32 0zM60 70c0-34 32-34 32 0z" />
        </g>
        <circle cx="50" cy="22" r="12" fill="#ffffff" />
        <path d="M30 72c0-44 40-44 40 0z" fill="#ffffff" />
        <Mention c="#ffffff">{mention}</Mention>
      </>
    ),
    cote: (
      <>
        <path d="M20 14v72" stroke="#ffffff" strokeWidth="5" />
        <path d="M23 16h20v32H23z" fill="#ef7d1a" />
        <path d="M43 16h20v32H43z" fill="#ffffff" />
        <path d="M63 16h20v32H63z" fill="#1d7a4c" />
      </>
    ),
  },
  'papiers-droits': {
    c: '#e0609f',
    angle: -9,
    devant: (mention) => (
      <>
        <path d="M28 8h32l14 14v50H28z" fill="#ffffff" />
        <path d="M60 8v14h14z" fill="#f3c3da" />
        <path d="M36 30h28M36 39h28M36 48h16" stroke="#7a1f4c" strokeWidth="4" strokeLinecap="round" />
        <circle cx="62" cy="58" r="9" fill="#f5b32a" />
        <Mention c="#3a0820">{mention}</Mention>
      </>
    ),
    cote: (
      <>
        <path d="M47 18h6v58h-6zM30 76h40v7H30z" fill="#4a0f2c" />
        <path d="M20 28h60" stroke="#4a0f2c" strokeWidth="6" />
        <path d="M8 54a13 11 0 0 0 26 0zM66 54a13 11 0 0 0 26 0z" fill="#ffd25e" />
        <path d="M21 28L9 54M21 28l12 26M79 28L67 54M79 28l12 26" stroke="#4a0f2c" strokeWidth="2.5" />
      </>
    ),
  },
  'culture-sorties': {
    c: '#6fae3c',
    angle: 18,
    devant: (mention) => (
      <>
        {/* Un djembé. */}
        <path d="M24 12q4 28 17 34l-6 26h30l-6-26q13-6 17-34z" fill="#8a4a1c" />
        <path d="M27 24l12 18M73 24L61 42M50 20v24" stroke="#fff3dc" strokeWidth="3" />
        <ellipse cx="50" cy="12" rx="26" ry="8" fill="#fff3dc" />
        <Mention c="#12300a">{mention}</Mention>
      </>
    ),
    // Un djembé, pour la culture.
    cote: (
      <>
        <path d="M24 20q4 30 17 36l-6 28h30l-6-28q13-6 17-36z" fill="#8a4a1c" />
        <ellipse cx="50" cy="20" rx="26" ry="8" fill="#fff3dc" />
      </>
    ),
  },
};

interface FaceProps {
  /** Coins : origine, bout de la largeur, bout de la hauteur. */
  coins: readonly [Point, Point, Point];
  cx: number;
  cy: number;
  c: string;
  children?: ReactNode;
}

const Face = ({ coins: [o, u, v], cx, cy, c, children }: FaceProps) => (
  <g transform={matriceFace(o, u, v, cx, cy)}>
    <path d="M0 0h100v100H0z" fill={c} stroke={c} strokeWidth="0.6" />
    {children}
  </g>
);

interface CaisseProps {
  famille: IdFamille;
  /** Ce qui est écrit devant. */
  etiquette: string;
  arete: number;
  /** Centre de la base à l'écran. */
  x: number;
  sol: number;
  /** Hauteur de la base au-dessus du sol. */
  y?: number;
  /** Classes des parties mobiles, si la caisse peut s'ouvrir. */
  ouvrable?: Partial<Record<string, string>>;
}

const polygone = (points: readonly Point[], x: number, sol: number) => `M${points.map(([a, b]) => `${nb(a + x)} ${nb(b + sol)}`).join('L')}z`;

/** Une caisse cubique, avec le dessin de sa famille. */
export function Caisse({ famille, etiquette, arete, x, sol, y = 0, ouvrable }: CaisseProps) {
  const { c, angle, devant, cote, dessus } = HABILLAGES[famille];
  const d = arete / 2;
  const haut = y + arete;
  const p = (px: number, py: number, pz: number) => projeter(px, py, pz, angle);
  const position = { cx: x, cy: sol };
  const bord = [p(-d, haut, -d), p(d, haut, -d), p(d, haut, d), p(-d, haut, d)];
  const derriere = angle < 0 ? d : -d;
  const silhouette = [
    bord,
    [p(-d, haut, d), p(d, haut, d), p(d, y, d), p(-d, y, d)],
    [p(derriere, haut, -d), p(derriere, haut, d), p(derriere, y, d), p(derriere, y, -d)],
  ];
  return (
    <>
      {ouvrable && (
        <g className={ouvrable.lisere} data-ajout="" fill="#2b1a2e" stroke="#2b1a2e" strokeWidth="12" strokeLinejoin="round">
          {silhouette.map((face, i) => (
            <path key={i} d={polygone(face, x, sol)} />
          ))}
        </g>
      )}
      {ouvrable && <path className={ouvrable.dedans} data-ajout="" d={polygone(bord, x, sol)} fill={melanger(c, 0.4)} />}
      <g className={ouvrable?.couvercle}>
        <Face {...position} coins={[p(-d, haut, -d), p(d, haut, -d), p(-d, haut, d)]} c={melanger(c, 1.22)}>
          {dessus}
        </Face>
      </g>
      {angle < 0 ? (
        <Face {...position} coins={[p(d, haut, d), p(d, haut, -d), p(d, y, d)]} c={melanger(c, eclairage(angle + 90))}>
          {cote}
        </Face>
      ) : (
        <Face {...position} coins={[p(-d, haut, -d), p(-d, haut, d), p(-d, y, -d)]} c={melanger(c, eclairage(angle - 90))}>
          {cote}
        </Face>
      )}
      <Face {...position} coins={[p(-d, haut, d), p(d, haut, d), p(-d, y, d)]} c={melanger(c, eclairage(angle))}>
        {devant(etiquette)}
      </Face>
    </>
  );
}
