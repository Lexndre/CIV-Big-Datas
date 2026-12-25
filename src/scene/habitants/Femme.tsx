import { plage } from '../dimensions';
import { Rect } from '../formes';
import { Bras, Jambe, PEAU, type Allure } from './Membres';

export interface FemmeProps extends Allure {
  pagne: string;
  motif: string;
  foulard?: string;
  /** Porte une bassine de fruits sur la tête. */
  charge?: boolean;
  /** Porte un bébé dans le dos. */
  bebe?: boolean;
}

const FRUITS = ['#f7a81b', '#e23c2c', '#f7c51b', '#2f9e4f'] as const;

const Losanges = ({ c, y, demi }: { c: string; y: number; demi: number }) =>
  plage(Math.floor((2 * demi - 5) / 7)).map((k) => <path key={k} d={`M${-demi + 4 + k * 7} ${y}l3 -4l3 4l-3 4z`} fill={c} />);

export function Femme({ pagne, motif, foulard, charge = false, bebe = false, pas = 0, immobile = false, peau = PEAU.caramel }: FemmeProps) {
  const allure = { pas, immobile, peau };
  return (
    <>
      <Jambe c={peau} largeur={6} fond {...allure} />
      <Jambe c={peau} largeur={6} {...allure} />
      <path d="M-9 -44h18l5 34q-14 5 -28 0z" fill={pagne} />
      <Losanges c={motif} y={-34} demi={9} />
      <Losanges c={motif} y={-24} demi={11} />
      <Losanges c={motif} y={-15} demi={12} />
      <path d="M-9 -42v-14q0 -8 7 -8h5q7 0 7 8v14z" fill={pagne} />
      {bebe && (
        <>
          <circle cx="-14" cy="-57" r="6" fill={PEAU.ebene} />
          <path d="M-20 -53q0 -4 6 -4h8v16h-6q-8 0 -8 -12z" fill={motif} />
        </>
      )}
      <Rect x={-3} y={-70} l={7} h={8} c={peau} />
      <circle cx="1" cy="-77" r="9" fill={peau} />
      {foulard ? (
        <>
          <path d="M-9 -78a10 10 0 0 1 20 -2q-10 -3 -20 2z" fill={foulard} />
          <circle cx="-8" cy="-85" r="5.5" fill={foulard} />
        </>
      ) : (
        <path d="M-10 -72a11 11 0 1 1 20 -10q-9 -2 -12 2q0 6 -8 8z" fill="#1a1115" />
      )}
      {charge ? (
        <>
          <path d="M-20 -98h42l-6 12h-30z" fill="#2563b8" />
          <path d="M-20 -98h42v3h-42z" fill="#ffffff" />
          {FRUITS.map((c, k) => (
            <circle key={c} cx={-13 + k * 9} cy={-101 - (k % 2) * 4} r="6" fill={c} />
          ))}
          <path d="M-2 -60L15 -72L13 -90" fill="none" stroke={peau} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <Bras c={pagne} {...allure} />
      )}
    </>
  );
}
