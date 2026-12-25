import { Rect } from '../formes';
import { melanger } from '../geometrie';
import { Bras, Jambe, PEAU, type Allure } from './Membres';

export interface HommeProps extends Allure {
  chemise: string;
  pantalon: string;
}

export function Homme({ chemise, pantalon, pas = 0, immobile = false, peau = PEAU.brun }: HommeProps) {
  const allure = { pas, immobile, peau };
  return (
    <>
      <Jambe c={pantalon} fond {...allure} />
      <Bras c={melanger(chemise, 0.8)} sens="a" {...allure} />
      <Jambe c={pantalon} {...allure} />
      <path d="M-11 -30v-26q0 -8 8 -8h6q8 0 8 8v26z" fill={chemise} />
      <Rect x={-3} y={-70} l={7} h={8} c={peau} />
      <circle cx="1" cy="-77" r="9.5" fill={peau} />
      <path d="M-9 -78a10 10 0 0 1 19 -4q-6 -2 -10 0q-4 5 -9 4z" fill="#1a1115" />
      <Bras c={chemise} {...allure} />
    </>
  );
}
