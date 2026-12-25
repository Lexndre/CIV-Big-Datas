import { Rect } from '../formes';
import { melanger } from '../geometrie';
import { Roue } from './Roue';

export interface Motard {
  chemise: string;
  casque: string;
}

function Assis({ x, chemise, casque, conduit = false }: Motard & { x: number; conduit?: boolean }) {
  const coude = x + (conduit ? 20 : 15);
  const main = conduit ? `${x + 38} -56` : `${x + 26} -58`;
  return (
    <>
      <path d={`M${x} -46l20 6l-4 22`} fill="none" stroke="#20384a" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <Rect x={x + 13} y={-20} l={13} h={5} c="#1d1a22" rayon={2} />
      <path d={`M${x - 9} -42q-1 -34 8 -36h6q8 4 9 14l-4 22z`} fill={chemise} />
      <path
        d={`M${x + 5} -70L${coude} -56L${main}`}
        fill="none"
        stroke={melanger(chemise, 0.8)}
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={x + 5} cy="-88" r="11" fill={casque} />
      <path d={`M${x + 6} -92h11v8h-9z`} fill="#20384a" />
    </>
  );
}

interface MotoProps {
  c: string;
  conducteur: Motard;
  passager?: Motard;
}

export const Moto = ({ c, conducteur, passager }: MotoProps) => (
  <>
    <ellipse cx="48" cy="2" rx="52" ry="5" fill="#14101a" opacity=".4" />
    <Roue x={16} y={-15} />
    <Roue x={82} y={-15} />
    <path d="M82 -15L70 -52" stroke="#4a545a" strokeWidth="5" strokeLinecap="round" />
    <path d="M62 -54h14" stroke="#1d1a22" strokeWidth="4" strokeLinecap="round" />
    <path d="M16 -15L34 -30H58L66 -20H36z" fill="#4a545a" />
    <path d="M6 -38h38l8 4q14 -12 20 -8l4 12l-14 10H40L30 -28H10z" fill={c} />
    <path d="M4 -42h42v6H8z" fill="#1d1a22" />
    <circle cx="79" cy="-43" r="5" fill="#fff2b8" />
    {passager && <Assis x={12} {...passager} />}
    <Assis x={32} conduit {...conducteur} />
  </>
);
