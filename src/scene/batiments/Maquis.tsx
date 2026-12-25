import { SOL, plage } from '../dimensions';
import { BoiteOblique, Rect, Texte } from '../formes';

const BOUTEILLES = ['#2f9e4f', '#e4572e', '#f5b32a'] as const;

/** Parasol, table et deux tabourets. */
const Table = ({ x, c }: { x: number; c: string }) => (
  <g transform={`translate(${x} ${SOL + 8})`}>
    <Rect x={-2} y={-74} l={4} h={74} c="#8a5a3c" />
    <path d="M-38 -62Q0 -100 38 -62z" fill={c} />
    <path d="M-13 -62Q-8 -84 0 -81Q8 -84 13 -62z" fill="#ffffff" />
    <Rect x={-20} y={-26} l={40} h={5} c="#ffffff" />
    <Rect x={-26} y={-14} l={12} h={14} c="#2563b8" />
    <Rect x={14} y={-14} l={12} h={14} c="#2563b8" />
  </g>
);

export const Maquis = ({ x }: { x: number }) => (
  <>
    <BoiteOblique
      x={x}
      y={SOL}
      l={150}
      h={78}
      profondeur={70}
      c="#f7e2b8"
      facade={
        <>
          <Rect x={0} y={0} l={150} h={20} c="#1c4d92" />
          <Texte x={75} y={16} taille={16} c="#ffffff">
            MAQUIS
          </Texte>
          <Rect x={8} y={28} l={134} h={22} c="#5a1908" />
          {plage(10).map((k) => (
            <Rect key={k} x={16 + k * 12} y={33} l={5} h={17} c={BOUTEILLES[k % 3]!} rayon={2} />
          ))}
          <Rect x={0} y={50} l={150} h={8} c="#8a5a3c" />
        </>
      }
    />
    <Table x={x + 34} c="#e4572e" />
    <Table x={x + 122} c="#1d7a4c" />
  </>
);
