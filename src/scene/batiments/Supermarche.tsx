import { SOL, plage } from '../dimensions';
import { Auvent, BoiteOblique, Fenetre, FenetresCote, OmbreSol, Rect, Texte } from '../formes';

const L = 226;
const H = 106;
const PROFONDEUR = 120;
const FRUITS = ['#f7a81b', '#2f9e4f', '#e23c2c'] as const;

export const Supermarche = ({ x }: { x: number }) => (
  <>
    <OmbreSol x={x} l={L} profondeur={PROFONDEUR} />
    <BoiteOblique
      x={x}
      y={SOL}
      l={L}
      h={H}
      profondeur={PROFONDEUR}
      c="#e4572e"
      facade={
        <>
          <Rect x={0} y={0} l={L} h={34} c="#8e2c12" />
          <Texte x={L / 2} y={26} taille={25} c="#fff3dc">
            SUPERMARCHÉ
          </Texte>
          <Auvent l={L} y={38} c="#b8350f" />
          <Fenetre x={12} y={60} l={92} h={38} c="#bfe6f2" />
          {plage(7).map((k) => (
            <circle key={k} cx={22 + k * 12} cy={92 - (k % 2) * 8} r="6" fill={FRUITS[k % 3]} />
          ))}
          <Rect x={120} y={56} l={58} h={50} c="#5a1908" />
          <Rect x={124} y={60} l={24} h={46} c="#bfe6f2" />
          <Rect x={151} y={60} l={24} h={46} c="#bfe6f2" />
          <Rect x={190} y={62} l={26} h={34} c="#fff3dc" />
        </>
      }
      cote={<FenetresCote etages={1} profondeur={PROFONDEUR} y={48} pas={40} h={34} />}
    />
  </>
);
