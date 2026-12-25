import { NUAGES } from '../composition';

export const Nuages = () =>
  NUAGES.map(({ x, y, echelle }) => (
    <path
      key={x}
      transform={`translate(${x} ${y}) scale(${echelle})`}
      d="M0 40a22 22 0 0 1 20 -30a34 34 0 0 1 60 -4a26 26 0 0 1 42 16a16 16 0 0 1 4 18z"
      fill="#f6fbfb"
    />
  ));
