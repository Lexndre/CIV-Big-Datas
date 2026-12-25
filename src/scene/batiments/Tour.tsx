import { SOL, plage } from '../dimensions';
import { BoiteOblique, OmbreSol, Rect } from '../formes';

const L = 118;
const H = 262;
const PROFONDEUR = 96;
const VITRES = ['#8fc3dc', '#6fa9c8', '#b9deee'] as const;

export const Tour = ({ x }: { x: number }) => (
  <>
    <OmbreSol x={x} l={L} profondeur={PROFONDEUR} />
    <BoiteOblique
      x={x}
      y={SOL}
      l={L}
      h={H}
      profondeur={PROFONDEUR}
      c="#2d6f95"
      facade={
        <>
          {plage(6).flatMap((i) =>
            plage(11).map((j) => (
              <Rect key={`${i}-${j}`} x={8 + i * 18} y={12 + j * 19} l={14} h={14} c={VITRES[((i * 2 + j * 3) % 5) % 3]!} />
            )),
          )}
          <Rect x={L / 2 - 20} y={H - 34} l={40} h={34} c="#16324a" />
          <Rect x={L / 2 - 16} y={H - 30} l={15} h={30} c="#bfe6f2" />
          <Rect x={L / 2 + 1} y={H - 30} l={15} h={30} c="#bfe6f2" />
        </>
      }
      cote={plage(4).flatMap((i) =>
        plage(12).map((j) => <Rect key={`${i}-${j}`} x={10 + i * 21} y={12 + j * 19} l={15} h={14} c="#4c8cad" />),
      )}
    />
  </>
);
