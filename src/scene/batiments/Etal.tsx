import { SOL } from '../dimensions';
import { Rect } from '../formes';

const FRUITS = ['#f7a81b', '#e23c2c', '#2f9e4f', '#f7c51b', '#e23c2c', '#f7a81b', '#2f9e4f', '#f7c51b', '#f7a81b'] as const;

export const Etal = ({ x }: { x: number }) => (
  <g transform={`translate(${x} ${SOL + 6})`}>
    <Rect x={2} y={-86} l={4} h={86} c="#8a5a3c" />
    <Rect x={96} y={-86} l={4} h={86} c="#8a5a3c" />
    <path d="M-10 -80L4 -104H112L104 -80z" fill="#f5b32a" />
    <path d="M12 -80L22 -104H40L32 -80zM52 -80L58 -104H76L72 -80z" fill="#ffffff" />
    {FRUITS.map((c, k) => (
      <circle key={k} cx={8 + k * 11} cy={-37 - (k % 2) * 6} r="7" fill={c} />
    ))}
    <Rect x={-2} y={-32} l={106} h={12} c="#8e2c12" />
    <Rect x={4} y={-20} l={94} h={20} c="#b8633a" />
  </g>
);
