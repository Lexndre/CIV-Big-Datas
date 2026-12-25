import { HORIZON } from '../composition';
import { SOL, plage } from '../dimensions';
import { BoiteOblique, Rect } from '../formes';

/** Grands immeubles au loin, en teintes de brume. */
export const Horizon = () =>
  HORIZON.map(({ x, l, h, c }) => (
    <BoiteOblique
      key={x}
      x={x}
      y={SOL}
      l={l}
      h={h}
      profondeur={44}
      c={c}
      ombrage={0.93}
      facade={plage(Math.floor((l - 8) / 16)).flatMap((i) =>
        plage(Math.floor((h - 20) / 20)).map((j) => (
          <Rect key={`${i}-${j}`} x={8 + i * 16} y={12 + j * 20} l={9} h={11} c="#d6e8ec" />
        )),
      )}
    />
  ));
