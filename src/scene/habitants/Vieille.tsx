import { Femme } from './Femme';
import { PEAU, type Allure } from './Membres';

/** Vieille femme, avec sa canne. */
export const Vieille = ({ peau = PEAU.caramel, ...allure }: Allure) => (
  <>
    <g transform="rotate(5)">
      <Femme pagne="#7b3f8c" motif="#f5b32a" foulard="#f5b32a" peau={peau} {...allure} />
    </g>
    <path d="M14 -44L20 0" stroke="#6b3d1f" strokeWidth="3.5" strokeLinecap="round" />
  </>
);
