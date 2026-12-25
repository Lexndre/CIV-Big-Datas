import { PERIODE, SOL, plage } from '../dimensions';
import { Rect } from '../formes';

const DALLES = plage(Math.floor(PERIODE / 60));

export const Trottoir = () => (
  <>
    <Rect x={0} y={SOL - 2} l={PERIODE + 2} h={40} c="#d8cdbb" />
    {DALLES.map((k) => (
      <path key={k} d={`M${k * 60} ${SOL + 38}l16 -40`} stroke="#c4b7a2" strokeWidth="2" />
    ))}
    <Rect x={0} y={SOL + 36} l={PERIODE} h={9} c="#f4f1ea" />
    {DALLES.map((k) => (
      <Rect key={k} x={k * 60} y={SOL + 36} l={30} h={9} c="#2b2b33" />
    ))}
  </>
);
