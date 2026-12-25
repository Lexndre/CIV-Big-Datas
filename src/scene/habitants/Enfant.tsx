import { Rect } from '../formes';
import { melanger } from '../geometrie';
import { Bras, Jambe, PEAU, type Allure } from './Membres';

export interface EnfantProps extends Allure {
  fille?: boolean;
}

/** Élève en uniforme, cartable au dos. */
export function Enfant({ fille = false, pas = 0, immobile = false, peau = PEAU.brun }: EnfantProps) {
  const allure = { pas, immobile, peau };
  const haut = fille ? '#ffffff' : '#c9a66b';
  return (
    <>
      <Jambe c={peau} h={22} largeur={5} fond {...allure} />
      <Jambe c={peau} h={22} largeur={5} {...allure} />
      {fille ? <path d="M-7 -30h14l4 14h-22z" fill="#1c4d92" /> : <Rect x={-7} y={-28} l={14} h={12} c={melanger('#c9a66b', 0.85)} />}
      <path d="M-7 -28v-13q0 -6 5 -6h4q5 0 5 6v13z" fill={haut} />
      <Rect x={-14} y={-44} l={8} h={15} c="#e4572e" rayon={3} />
      <Rect x={-2} y={-51} l={5} h={6} c={peau} />
      <circle cx="1" cy="-57" r="8.5" fill={peau} />
      <path d="M-8 -57a9 9 0 0 1 17 -4q-8 -2 -17 4z" fill="#1a1115" />
      {fille && (
        <>
          <circle cx="-8" cy="-63" r="4" fill="#1a1115" />
          <circle cx="7" cy="-66" r="4" fill="#1a1115" />
        </>
      )}
      <Bras c={haut} y={-42} longueur={18} {...allure} />
    </>
  );
}
