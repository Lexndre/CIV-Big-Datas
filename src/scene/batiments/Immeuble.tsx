import { Fragment } from 'react';
import { SOL, plage } from '../dimensions';
import { BoiteOblique, FenetresCote, OmbreSol, RangeeFenetres, Rect } from '../formes';
import { melanger } from '../geometrie';

const L = 132;
const PROFONDEUR = 90;
const LINGE = ['#e4572e', '#ffffff', '#2563b8', '#f5b32a'] as const;

/** Immeuble à balcons, avec du linge qui sèche un étage sur deux. */
export function Immeuble({ x, mur, etages }: { x: number; mur: string; etages: number }) {
  const h = etages * 38 + 34;
  const balcon = melanger(mur, 0.75);
  return (
    <>
      <OmbreSol x={x} l={L} profondeur={PROFONDEUR} />
      <BoiteOblique
        x={x}
        y={SOL}
        l={L}
        h={h}
        profondeur={PROFONDEUR}
        c={mur}
        facade={
          <>
            {plage(etages).map((j) => {
              const y = 12 + j * 38;
              return (
                <Fragment key={j}>
                  <RangeeFenetres nombre={3} x={12} y={y} pas={40} l={26} h={22} />
                  <Rect x={6} y={y + 24} l={L - 12} h={4} c={balcon} />
                  {plage(Math.floor((L - 14) / 9.6)).map((k) => (
                    <Rect key={k} x={8 + k * 9.6} y={y + 16} l={2} h={9} c={balcon} />
                  ))}
                  {j % 2 === 1 && LINGE.map((c, k) => <Rect key={c} x={14 + k * 13} y={y + 13} l={9} h={11 + (k % 2) * 3} c={c} />)}
                </Fragment>
              );
            })}
            <Rect x={L / 2 - 14} y={h - 30} l={28} h={30} c="#4b2a1c" />
            <Rect x={10} y={h - 28} l={28} h={18} c="#20384a" />
            <Rect x={L - 38} y={h - 28} l={28} h={18} c="#20384a" />
          </>
        }
        cote={<FenetresCote etages={etages} profondeur={PROFONDEUR} y={14} pas={38} h={20} />}
      />
      <Rect x={x + 34} y={SOL - h - 34} l={24} h={20} c="#4a545a" rayon={4} />
      <Rect x={x + 44} y={SOL - h - 15} l={4} h={8} c="#4a545a" />
    </>
  );
}
