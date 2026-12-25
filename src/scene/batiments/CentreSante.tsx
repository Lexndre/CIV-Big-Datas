import { SOL } from '../dimensions';
import { BoiteOblique, Fenetre, FenetresCote, OmbreSol, RangeeFenetres, Rect, Texte } from '../formes';

const L = 206;
const H = 146;
const PROFONDEUR = 110;
const BLEU = '#2563b8';
const BLEU_SOMBRE = '#1c4d92';

export const CentreSante = ({ x }: { x: number }) => (
  <>
    <OmbreSol x={x} l={L} profondeur={PROFONDEUR} />
    <BoiteOblique
      x={x}
      y={SOL}
      l={L}
      h={H}
      profondeur={PROFONDEUR}
      c="#f4f1ea"
      facade={
        <>
          <Rect x={0} y={116} l={L} h={30} c={BLEU} />
          <RangeeFenetres nombre={4} x={14} y={14} pas={46} l={30} h={24} c={BLEU} />
          <Rect x={0} y={48} l={L} h={26} c="#ffffff" />
          <Texte x={L / 2} y={68} taille={20} c={BLEU_SOMBRE}>
            CENTRE DE SANTÉ
          </Texte>
          <Fenetre x={14} y={84} l={44} h={26} c={BLEU} />
          <Fenetre x={148} y={84} l={44} h={26} c={BLEU} />
          <Rect x={78} y={84} l={50} h={62} c={BLEU_SOMBRE} />
          <Rect x={82} y={88} l={20} h={58} c="#bfe6f2" />
          <Rect x={105} y={88} l={20} h={58} c="#bfe6f2" />
        </>
      }
      cote={
        <>
          <FenetresCote etages={2} profondeur={PROFONDEUR} y={14} pas={68} h={26} c={BLEU_SOMBRE} />
          <Rect x={0} y={116} l={PROFONDEUR} h={30} c={BLEU_SOMBRE} />
        </>
      }
    />
    <g transform={`translate(${x + L / 2} ${SOL - H - 22})`}>
      <Rect x={-27} y={-24} l={54} h={46} c="#ffffff" rayon={8} />
      <path d="M0 17C-20 3 -21 -7 -18 -13c4 -7 14 -7 18 0c4 -7 14 -7 18 0c3 6 2 16 -18 30z" fill="#d8362a" />
    </g>
  </>
);
