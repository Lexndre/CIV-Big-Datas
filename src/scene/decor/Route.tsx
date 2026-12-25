import { TACHES_ROUTE } from '../composition';
import { HAUTEUR, PERIODE_ROUTE, ROUTE, plage } from '../dimensions';
import { Rect } from '../formes';

export const Route = () => (
  <>
    <Rect x={0} y={ROUTE} l={PERIODE_ROUTE + 2} h={HAUTEUR - ROUTE} c="#4a4b55" />
    <Rect x={0} y={ROUTE + 5} l={PERIODE_ROUTE} h={4} c="#e9e6dc" />
    {plage(Math.floor(PERIODE_ROUTE / 150)).map((k) => (
      <path key={k} d={`M${k * 150} ${ROUTE + 62}h78l-9 7h-78z`} fill="#ffffff" />
    ))}
    <Rect x={0} y={HAUTEUR - 9} l={PERIODE_ROUTE} h={4} c="#e9e6dc" />
    {TACHES_ROUTE.map(([x, y, rayon, c]) => (
      <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={rayon} ry="1.6" fill={c} />
    ))}
  </>
);
