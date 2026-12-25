import { SOL } from '../dimensions';
import { Rect, Texte } from '../formes';

/** Panneau routier : une ville et son nombre de pharmacies. */
export const Panneau = ({ x, ville, pharmacies }: { x: number; ville: string; pharmacies: number }) => (
  <g transform={`translate(${x} ${SOL + 16})`}>
    <Rect x={-3} y={-92} l={6} h={92} c="#5b646a" />
    <rect x="-66" y="-120" width="132" height="48" rx="6" fill="#ffffff" />
    <rect x="-62" y="-116" width="124" height="40" rx="4" fill="#17633d" />
    <Texte x={0} y={-98} taille={16} c="#ffffff">
      {ville}
    </Texte>
    <Texte x={0} y={-82} taille={12.5} c="#ffffff" graisse={500}>
      {`${pharmacies} pharmacies`}
    </Texte>
  </g>
);
