export const Roue = ({ x, y, rayon = 15 }: { x: number; y: number; rayon?: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={rayon} fill="#1d1a22" />
    <g className="roue">
      <circle r={(rayon * 0.58).toFixed(1)} fill="#d9dde0" />
      <path
        d={`M${(-rayon * 0.5).toFixed(1)} 0h${rayon}M0 ${(-rayon * 0.5).toFixed(1)}v${rayon}`}
        stroke="#7d868c"
        strokeWidth="3"
      />
    </g>
  </g>
);
