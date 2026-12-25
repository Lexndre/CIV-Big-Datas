import { SOL, plage } from '../dimensions';
import { Auvent, BoiteOblique, Fenetre, OmbreSol, Rect, Texte } from '../formes';

const L = 176;
const H = 104;
const PROFONDEUR = 100;
const CROIX = 'M-6 -17h12v11h11v12h-11v11h-12v-11h-11v-12h11z';
const FLACONS = ['#e4572e', '#2563b8', '#f5b32a'] as const;

export const Pharmacie = ({ x, ombre = true }: { x: number; ombre?: boolean }) => (
  <>
    {ombre && <OmbreSol x={x} l={L} profondeur={PROFONDEUR} />}
    <BoiteOblique
      x={x}
      y={SOL}
      l={L}
      h={H}
      profondeur={PROFONDEUR}
      c="#17a067"
      facade={
        <>
          <Rect x={0} y={0} l={L} h={30} c="#ffffff" />
          <Texte x={L / 2} y={23} taille={24} c="#0b6b42">
            PHARMACIE
          </Texte>
          <Auvent l={L} y={34} c="#0b5f43" />
          <Fenetre x={12} y={56} l={84} h={38} c="#bfe6f2" />
          {plage(6).map((k) => (
            <Rect key={k} x={18 + k * 13} y={72 + (k % 2) * 4} l={8} h={18 - (k % 2) * 4} c={FLACONS[k % 3]!} />
          ))}
          <Rect x={112} y={54} l={46} h={50} c="#0b3d29" />
          <Rect x={116} y={58} l={18} h={46} c="#bfe6f2" />
          <Rect x={137} y={58} l={18} h={46} c="#bfe6f2" />
        </>
      }
      cote={
        <g transform="translate(50 52)" fill="#ffffff">
          <path d={CROIX} />
        </g>
      }
    />
    <g transform={`translate(${x + 20} ${SOL - H - 34})`}>
      <Rect x={-3} y={14} l={6} h={22} c="#4a545a" />
      <Rect x={-24} y={-24} l={48} h={48} c="#ffffff" rayon={7} />
      <g className="clig">
        <path d={CROIX} fill="#17a067" />
      </g>
    </g>
  </>
);
