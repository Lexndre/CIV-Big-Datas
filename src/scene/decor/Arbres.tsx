import { SOL } from '../dimensions';

export function Palmier({ x, h, echelle = 1 }: { x: number; h: number; echelle?: number }) {
  const demi = Math.floor(h / 2);
  return (
    <g transform={`translate(${x} ${SOL + 2}) scale(${echelle})`}>
      <path d={`M-5 0q8 -${demi} 0 -${h}h8q9 ${demi} 4 ${h}z`} fill="#8a5a3c" />
      <g transform={`translate(3 -${h})`} fill="#2c7d4a">
        <path d="M0 4C-20 -22 -48 -18 -62 6C-42 -6 -20 -4 0 4z" />
        <path d="M0 4C20 -22 48 -18 62 6C42 -6 20 -4 0 4z" />
        <path d="M0 4C-14 -34 -34 -44 -54 -38C-34 -30 -16 -16 0 4z" />
        <path d="M0 4C14 -34 34 -44 54 -38C34 -30 16 -16 0 4z" />
        <path d="M0 4C-20 2 -38 18 -42 38C-30 20 -16 10 0 4z" fill="#246a3e" />
        <path d="M0 4C20 2 38 18 42 38C30 20 16 10 0 4z" fill="#246a3e" />
      </g>
    </g>
  );
}

export const Manguier = ({ x, echelle = 1 }: { x: number; echelle?: number }) => (
  <g transform={`translate(${x} ${SOL + 2}) scale(${echelle})`}>
    <path d="M-6 0l2 -44h8l3 44z" fill="#7a4a2c" />
    <circle cx="-20" cy="-58" r="24" fill="#246a3e" />
    <circle cx="20" cy="-60" r="26" fill="#246a3e" />
    <circle cx="0" cy="-78" r="28" fill="#2f8a50" />
    <circle cx="-14" cy="-62" r="4" fill="#f7a81b" />
    <circle cx="12" cy="-74" r="4" fill="#f7a81b" />
    <circle cx="26" cy="-52" r="4" fill="#f7a81b" />
  </g>
);
