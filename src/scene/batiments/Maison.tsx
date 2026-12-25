import { SOL } from '../dimensions';
import { BoiteOblique, Extrusion, OmbreSol, Polygone, Rect } from '../formes';
import { melanger, nb, type Point } from '../geometrie';

const L = 150;
const H = 72;
const PROFONDEUR = 90;
const PIGNON: readonly Point[] = [
  [-12, 0],
  [20, -44],
  [L - 20, -44],
  [L + 12, 0],
];

export function Maison({ x, mur, toit }: { x: number; mur: string; toit: string }) {
  const y = SOL - H;
  return (
    <>
      <OmbreSol x={x} l={L} profondeur={PROFONDEUR} />
      <BoiteOblique
        x={x}
        y={SOL}
        l={L}
        h={H}
        profondeur={PROFONDEUR}
        c={mur}
        facade={
          <>
            <Rect x={18} y={24} l={30} h={26} c="#20384a" />
            <Rect x={12} y={24} l={6} h={26} c="#1d7a4c" />
            <Rect x={48} y={24} l={6} h={26} c="#1d7a4c" />
            <Rect x={78} y={20} l={28} h={52} c="#7a3b1d" />
            <circle cx="101" cy="47" r="2" fill="#f5b32a" />
            <Rect x={118} y={24} l={22} h={22} c="#20384a" />
            <Rect x={0} y={66} l={L} h={6} c={melanger(mur, 0.8)} />
          </>
        }
        cote={<Rect x={30} y={24} l={28} h={24} c="#182b39" />}
      />
      <Extrusion profil={PIGNON} profondeur={PROFONDEUR} couleur={(k) => melanger(toit, k === 2 ? 0.72 : 1.12)} x={x} y={y} />
      <Polygone points={PIGNON} c={toit} x={x} y={y} />
      {[1, 2].map((k) => (
        <path
          key={k}
          d={`M${nb(x - 12 + (32 * k) / 3 + 3)} ${nb(y - (44 * k) / 3)}H${nb(x + L + 12 - (32 * k) / 3 - 3)}`}
          stroke={melanger(toit, 0.8)}
          strokeWidth="2"
        />
      ))}
    </>
  );
}
