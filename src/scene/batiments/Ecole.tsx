import { SOL } from '../dimensions';
import { BoiteOblique, FenetresCote, OmbreSol, RangeeFenetres, Rect, Texte } from '../formes';

const L = 216;
const H = 82;
const PROFONDEUR = 90;

/** École et son drapeau. */
export const Ecole = ({ x }: { x: number }) => (
  <>
    <OmbreSol x={x} l={L} profondeur={PROFONDEUR} />
    <BoiteOblique
      x={x}
      y={SOL}
      l={L}
      h={H}
      profondeur={PROFONDEUR}
      c="#f0c98c"
      facade={
        <>
          <Rect x={0} y={0} l={L} h={22} c="#c4552d" />
          <Texte x={L / 2} y={18} taille={19} c="#ffffff">
            ÉCOLE
          </Texte>
          <RangeeFenetres nombre={2} x={14} y={34} pas={38} l={26} h={24} />
          <RangeeFenetres nombre={2} x={138} y={34} pas={38} l={26} h={24} />
          <Rect x={94} y={30} l={30} h={52} c="#1c4d92" />
        </>
      }
      cote={<FenetresCote etages={1} profondeur={PROFONDEUR} y={34} pas={30} h={24} />}
    />
    <g transform={`translate(${x + L + 58} ${SOL + 4})`}>
      <Rect x={-2} y={-150} l={4} h={150} c="#5b646a" />
      <Rect x={2} y={-148} l={16} h={32} c="#ef7d1a" />
      <Rect x={18} y={-148} l={16} h={32} c="#ffffff" />
      <Rect x={34} y={-148} l={16} h={32} c="#1d7a4c" />
    </g>
  </>
);
