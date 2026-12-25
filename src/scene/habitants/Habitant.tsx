import { Enfant, type EnfantProps } from './Enfant';
import { Femme, type FemmeProps } from './Femme';
import { Homme, type HommeProps } from './Homme';
import type { Allure } from './Membres';
import { Vieille } from './Vieille';
import { Vieux } from './Vieux';

export type Personnage =
  | ({ type: 'homme' } & HommeProps)
  | ({ type: 'femme' } & FemmeProps)
  | ({ type: 'enfant' } & EnfantProps)
  | ({ type: 'vieux' } & Allure)
  | ({ type: 'vieille' } & Allure);

function Dessin(p: Personnage) {
  switch (p.type) {
    case 'homme':
      return <Homme {...p} />;
    case 'femme':
      return <Femme {...p} />;
    case 'enfant':
      return <Enfant {...p} />;
    case 'vieux':
      return <Vieux {...p} />;
    case 'vieille':
      return <Vieille {...p} />;
  }
}

export interface Place {
  x: number;
  y?: number;
  echelle?: number;
  versLaGauche?: boolean;
}

/** Pose un personnage dans la rue, les pieds en (x, y), avec son ombre. */
export const Habitant = ({ x, y = 0, echelle = 1, versLaGauche = false, qui }: Place & { qui: Personnage }) => (
  <g transform={`translate(${x} ${y}) scale(${versLaGauche ? -echelle : echelle} ${echelle})`}>
    <ellipse cx="0" cy="1" rx="15" ry="4" fill="#1c1420" opacity=".25" />
    <Dessin {...qui} />
  </g>
);
