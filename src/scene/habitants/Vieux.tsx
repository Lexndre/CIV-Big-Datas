import { Rect } from '../formes';
import { melanger } from '../geometrie';
import { Jambe, PEAU, type Allure } from './Membres';

const BOUBOU = '#f4f1ea';

/** Vieil homme en boubou, avec sa canne. */
export function Vieux({ pas = 0, immobile = false, peau = PEAU.brun }: Allure) {
  const allure = { pas, immobile, peau };
  return (
    <>
      <g transform="rotate(4)">
        <Jambe c="#efe6d2" h={26} largeur={7} fond {...allure} />
        <Jambe c="#efe6d2" h={26} largeur={7} {...allure} />
        <path d="M-15 -14q3 -34 6 -42q2 -7 9 -7q8 0 10 7q4 10 5 42z" fill={BOUBOU} />
        <path d="M-2 -62l3 16l4 -16z" fill="#f5b32a" />
        <Rect x={-2} y={-68} l={7} h={8} c={peau} />
        <circle cx="3" cy="-75" r="9" fill={peau} />
        <path d="M3 -67q10 2 9 -8q3 12 -5 14q-5 0 -4 -6z" fill="#ffffff" />
        <path d="M-6 -78l1 -9h16l1 8z" fill="#b8350f" />
        <path d="M4 -56L18 -40" stroke={melanger(BOUBOU, 0.85)} strokeWidth="8" strokeLinecap="round" />
        <circle cx="19" cy="-39" r="4" fill={peau} />
      </g>
      <path d="M22 -42L25 0" stroke="#6b3d1f" strokeWidth="3.5" strokeLinecap="round" />
    </>
  );
}
