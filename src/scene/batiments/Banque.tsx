import { Fragment } from 'react';
import { SOL, plage } from '../dimensions';
import { BoiteOblique, Extrusion, FenetresCote, OmbreSol, Rect, Texte } from '../formes';
import type { Point } from '../geometrie';

const L = 196;
const H = 112;
const PROFONDEUR = 110;
const FRONTON: readonly Point[] = [
  [-8, 0],
  [L / 2, -36],
  [L + 8, 0],
];

export function Banque({ x, ombre = true }: { x: number; ombre?: boolean }) {
  const y = SOL - H;
  return (
    <>
      {ombre && <OmbreSol x={x} l={L} profondeur={PROFONDEUR} />}
      <BoiteOblique
        x={x}
        y={SOL}
        l={L}
        h={H}
        profondeur={PROFONDEUR}
        c="#f5b32a"
        facade={
          <>
            <Rect x={0} y={0} l={L} h={26} c="#7a4a00" />
            <Texte x={L / 2} y={21} taille={22} c="#ffe08a">
              BANQUE
            </Texte>
            <Rect x={10} y={34} l={176} h={70} c="#fbd57e" />
            {plage(6).map((k) => (
              <Fragment key={k}>
                <Rect x={16 + k * 33} y={34} l={13} h={70} c="#ffffff" />
                <Rect x={13 + k * 33} y={34} l={19} h={6} c="#ffffff" />
                <Rect x={13 + k * 33} y={98} l={19} h={6} c="#ffffff" />
              </Fragment>
            ))}
            <Rect x={82} y={50} l={30} h={54} c="#3d2500" />
            <Rect x={0} y={104} l={L} h={8} c="#c98a12" />
          </>
        }
        cote={<FenetresCote etages={1} profondeur={PROFONDEUR} y={40} pas={40} h={40} />}
      />
      <Extrusion profil={FRONTON} profondeur={PROFONDEUR} couleur={() => '#c98a12'} x={x} y={y} />
      <path d={`M${x - 8} ${y}L${x + L / 2} ${y - 36}L${x + L + 8} ${y}z`} fill="#ffcf5c" />
      <circle cx={x + L / 2} cy={y - 14} r="9" fill="#7a4a00" />
      <circle cx={x + L / 2} cy={y - 14} r="5" fill="#ffe08a" />
    </>
  );
}
