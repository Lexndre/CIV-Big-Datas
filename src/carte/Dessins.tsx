import type { ReactNode } from 'react';

/** Volumes vus de biais, comme sur un plan illustré. Le pied de chaque dessin est en (0, 0). */
const CLAIR = ['#ffffff', '#cfd3ea', '#a3aad0'] as const;
const OCRE = ['#fbd9a5', '#e79a55', '#c4713a'] as const;
const BLEU = ['#dcebf8', '#86aede', '#4f7cbf'] as const;

type Teinte = readonly [toit: string, gauche: string, droite: string];

/** Un pavé posé en (x, y) : largeurs a et b, hauteur h. */
function Pave({ x = 0, y = 0, a, b, h, teinte = CLAIR }: { x?: number; y?: number; a: number; b: number; h: number; teinte?: Teinte }) {
  const [ax, ay, bx, by] = [a * 0.87, a * 0.5, b * 0.87, b * 0.5];
  const p = (...pts: number[][]) => pts.map(([u, v]) => `${x + u!},${y + v!}`).join(' ');
  return (
    <>
      <polygon points={p([0, 0], [-ax, -ay], [-ax, -ay - h], [0, -h])} fill={teinte[1]} />
      <polygon points={p([0, 0], [bx, -by], [bx, -by - h], [0, -h])} fill={teinte[2]} />
      <polygon points={p([0, -h], [-ax, -ay - h], [bx - ax, -ay - by - h], [bx, -by - h])} fill={teinte[0]} />
    </>
  );
}

const Ombre = ({ l }: { l: number }) => <ellipse cx={l * 0.2} cy={-2} rx={l} ry={l * 0.36} fill="#2b1a2e" opacity=".16" />;

export const Arbre = ({ x = 0, y = 0, e = 1 }: { x?: number; y?: number; e?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${e})`}>
    <ellipse cx="3" cy="0" rx="7" ry="2.4" fill="#2b1a2e" opacity=".18" />
    <path d="M-.9 0V-6H.9V0z" fill="#8a5a3a" />
    <ellipse cx="0" cy="-10" rx="5" ry="7" fill="#4f9a5b" />
    <ellipse cx="-1.5" cy="-11.5" rx="2.6" ry="4.6" fill="#7dbb75" />
  </g>
);

export const Palmier = () => (
  <>
    <ellipse cx="3" cy="0" rx="7" ry="2" fill="#2b1a2e" opacity=".18" />
    <path d="M-1 0Q.8-8-.6-16L.8-16Q2.4-8 1 0z" fill="#a5714a" />
    <path d="M0-16Q-7-20-10-13Q-5-15.500 0-15zM0-16Q7-20 10-13Q5-15.500 0-15zM0-16Q-6-25-9-20Q-4-20 0-15zM0-16Q6-25 9-20Q4-20 0-15zM-.8-16Q-1-25 2-25Q3-20 .8-15z" fill="#4f9a5b" />
  </>
);

/** Le drapeau ivoirien, au bout d'un mât posé en (x, y). */
const Drapeau = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 0V-17" stroke="#2b1a2e" strokeWidth="1.2" />
    <path d="M.6-17H4.600V-10H.6z" fill="#f77f2f" />
    <path d="M4.600-17H8.600V-10H4.600z" fill="#ffffff" />
    <path d="M8.600-17H12.600V-10H8.600z" fill="#3f9a56" />
  </g>
);

/** Le panneau « H » des hôpitaux. */
const PanneauH = ({ x = 0, y }: { x?: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="-8" y="-15" width="16" height="16" rx="3" fill="#1f57a4" stroke="#ffffff" strokeWidth="1.600" />
    <path d="M-3.400-11.500V-2.500M3.400-11.500V-2.500M-3.400-7H3.400" stroke="#ffffff" strokeWidth="2.400" fill="none" />
  </g>
);

const DESSINS: Record<string, ReactNode> = {
  cathedrale: (
    <>
      <Ombre l={20} />
      <polygon points="-18,-3 13,-14 13,0 -2,4" fill="#cfd3ea" />
      <polygon points="-18,-3 8,-30 13,-14 -2,-2" fill="#ffffff" />
      <polygon points="8,-30 13,-14 13,0 -2,-2" fill="#a3aad0" />
      <path d="M8-46V-14M2.500-40H13.500" stroke="#ffffff" strokeWidth="3" />
      <path d="M8-46V-28M3-40H13" stroke="#7a82b0" strokeWidth="1" />
    </>
  ),
  pyramide: (
    <>
      <Ombre l={19} />
      <Pave a={20} b={20} h={7} teinte={OCRE} />
      <Pave y={-10} a={14} b={14} h={7} teinte={OCRE} />
      <Pave y={-20} a={8} b={8} h={8} teinte={OCRE} />
    </>
  ),
  tour: (
    <>
      <Ombre l={14} />
      <Pave a={11} b={11} h={42} teinte={BLEU} />
      <polygon points="0,-42 -9.600,-47.500 0,-66 9.600,-47.500" fill="#b9d3f0" />
      <polygon points="0,-42 0,-66 9.600,-47.500" fill="#4f7cbf" />
    </>
  ),
  hotel: (
    <>
      <Ombre l={18} />
      <Pave x={8} y={-3} a={18} b={8} h={9} />
      <Pave x={-4} y={-6} a={9} b={9} h={36} />
      <path d="M-10.500-15l5 2.900M-10.500-21l5 2.900M-10.500-27l5 2.900M-10.500-33l5 2.900M-2.500-12l5-2.900M-2.500-18l5-2.900M-2.500-24l5-2.900M-2.500-30l5-2.900" stroke="#4f7cbf" strokeWidth="1.600" />
    </>
  ),
  stade: (
    <>
      <Ombre l={22} />
      <ellipse cx="0" cy="-8" rx="22" ry="12" fill="#a3aad0" />
      <ellipse cx="0" cy="-13" rx="22" ry="12" fill="#f77f2f" />
      <ellipse cx="0" cy="-12.500" rx="17" ry="8.600" fill="#ffffff" />
      <ellipse cx="0" cy="-11.500" rx="13.500" ry="6.200" fill="#3f9a56" />
      <path d="M0-17.500V-5.500" stroke="#ffffff" strokeWidth=".9" />
      <ellipse cx="0" cy="-11.500" rx="3" ry="1.500" fill="none" stroke="#ffffff" strokeWidth=".9" />
    </>
  ),
  culture: (
    <>
      <Ombre l={19} />
      <Pave a={20} b={16} h={10} />
      <polygon points="0,-10 -17.400,-20 -4,-27 14,-18" fill="#e8806d" />
      <polygon points="0,-10 14,-18 14,-21 -1,-13" fill="#b9523f" />
    </>
  ),
  basilique: (
    <>
      <Ombre l={22} />
      <Pave x={0} y={0} a={18} b={18} h={7} teinte={OCRE} />
      <path d="M-11-19V-25H11V-19Q0-13-11-19z" fill="#f1e3cf" />
      <path d="M-12-25Q-11-41 0-43Q11-41 12-25Q0-20-12-25z" fill="#8fb6cf" />
      <path d="M-12-25Q-11-41 0-43Q-6-36-5-23Q-9-23.500-12-25z" fill="#b9d3e2" />
      <path d="M-1.500-43V-48H1.500V-43z" fill="#f1e3cf" />
      <path d="M0-48V-55M-2.500-52.500H2.500" stroke="#8a5a3a" strokeWidth="1.400" />
    </>
  ),
  phare: (
    <>
      <Ombre l={9} />
      <polygon points="-5,0 5,0 3,-32 -3,-32" fill="#ffffff" />
      <polygon points="-4.600,-6 4.600,-6 4,-14 -4,-14" fill="#d23c3c" />
      <polygon points="-3.700,-20 3.700,-20 3.200,-27 -3.200,-27" fill="#d23c3c" />
      <rect x="-4.500" y="-34" width="9" height="2.500" fill="#2b1a2e" />
      <rect x="-2.500" y="-39" width="5" height="5" fill="#ffd34d" />
      <path d="M-4-39L0-44L4-39z" fill="#d23c3c" />
    </>
  ),
  jardin: (
    <>
      <Arbre x={-9} y={-3} />
      <Arbre x={8} y={-4} e={0.9} />
      <Arbre x={0} y={2} e={1.25} />
    </>
  ),
  port: (
    <>
      <Ombre l={20} />
      <Pave x={-9} y={-1} a={7} b={12} h={6} teinte={['#f3a27e', '#d9603b', '#b34826']} />
      <Pave x={-9} y={-8} a={7} b={8} h={5} teinte={BLEU} />
      <path d="M6 0V-34M14-4V-34M-6-34H26M6-34L10-43L14-34M10-43L25-34M10-43L-5-34M6-17L14-21" stroke="#2f5f9f" strokeWidth="2" fill="none" />
      <path d="M21-34V-24" stroke="#2b1a2e" strokeWidth="1" />
      <rect x="17" y="-24" width="8" height="4.500" fill="#e79a55" />
    </>
  ),
  commissariat: (
    <>
      <Ombre l={18} />
      <Pave a={17} b={15} h={13} teinte={['#ffffff', '#3f6fc0', '#2c4f94']} />
      <path d="M-14.800-15.800L0-7.300L13-14.800" stroke="#ffffff" strokeWidth="2.600" fill="none" />
      <path d="M4.500-2.600V-7.600L8.500-9.900V-4.900z" fill="#ffd34d" />
      <Drapeau x={-1} y={-20} />
      <path d="M-13-26Q-9-26-7-28Q-5-26-1-26V-20Q-1-14-7-11.500Q-13-14-13-20z" fill="#2c4f94" stroke="#ffffff" strokeWidth="1.500" />
      <path d="M-7-24.500L-5.700-21.500L-2.600-21.300L-5-19.200L-4.200-16.100L-7-17.800L-9.800-16.100L-9-19.200L-11.400-21.300L-8.300-21.500z" fill="#ffd34d" />
    </>
  ),
  gendarmerie: (
    <>
      <Ombre l={19} />
      <Pave a={19} b={15} h={11} teinte={OCRE} />
      <polygon points="0,-11 -16.500,-20.500 -3.500,-28 13,-18.500" fill="#4c6b3c" />
      <polygon points="0,-11 13,-18.500 13,-20.500 0,-13" fill="#36502a" />
      <path d="M-11-6.300V-11.500Q-8-13-5.500-8.300V-3.200z" fill="#5b3320" />
      <path d="M4-2.300V-7.500L9-10.400V-5.200z" fill="#fff2cf" />
      <Drapeau x={0} y={-19} />
    </>
  ),
  pompiers: (
    <>
      <Ombre l={18} />
      <Pave x={3} y={-1} a={19} b={9} h={11} teinte={['#f0705c', '#d23c3c', '#a32a2a']} />
      <path d="M-11.500-13.600V-18.200L-7-15.600V-11z" fill="#dcebf8" />
      <path d="M-4-7.600L2-4.200" stroke="#ffffff" strokeWidth="2.400" />
      <path d="M-9-19.500L9-24M-7.500-16.500L10.500-21M-5-20.500L-3.500-17.500M-.5-21.600L1-18.600M4-22.700L5.500-19.700" stroke="#ffffff" strokeWidth="1.500" fill="none" />
      <circle cx="-9.500" cy="-5.800" r="3.200" fill="#2b1a2e" />
      <circle cx="-.5" cy="-.8" r="3.200" fill="#2b1a2e" />
      <circle cx="-9.500" cy="-5.800" r="1.200" fill="#cfd3ea" />
      <circle cx="-.5" cy="-.8" r="1.200" fill="#cfd3ea" />
      <path d="M-9-20.500v-2.500h4v1.500z" fill="#86aede" />
    </>
  ),
  hopital: (
    <>
      <Ombre l={19} />
      <Pave a={18} b={13} h={18} />
      <path d="M-13-12.500L-3-6.700M-13-17.500L-3-11.700" stroke="#4f7cbf" strokeWidth="2.200" strokeDasharray="3 2" />
      <path d="M2-2.200V-8L8-11.500V-5.700z" fill="#4f7cbf" />
      <PanneauH y={-22} />
    </>
  ),
  chu: (
    <>
      <Ombre l={25} />
      <Pave x={11} y={-5} a={11} b={13} h={30} />
      <path d="M13.500-13L20-16.700M13.500-19L20-22.700M13.500-25L20-28.700" stroke="#4f7cbf" strokeWidth="2" strokeDasharray="3 1.500" />
      <Pave x={-3} y={0} a={21} b={12} h={17} />
      <path d="M-18-13L-7-6.600M-18-18L-7-11.600" stroke="#4f7cbf" strokeWidth="2.200" strokeDasharray="3 2" />
      <path d="M-1-2.200V-8L5-11.500V-5.700z" fill="#4f7cbf" />
      <PanneauH y={-23} x={-9} />
    </>
  ),
  centre: (
    <>
      <Ombre l={14} />
      <Pave a={13} b={12} h={9} />
      <polygon points="0,-9 -12,-16 -2,-22 11,-15" fill="#4f7cbf" />
      <path d="M-7.500-7.500V-1.900M-9.900-6.200L-5.100-3.300" stroke="#1f57a4" strokeWidth="2.200" transform="translate(1.500 -1.500)" />
      <path d="M3.500-2V-7L7.500-9.300V-4.300z" fill="#1f57a4" />
    </>
  ),
  clinique: (
    <>
      <circle cy="-8" r="8" fill="#1f57a4" stroke="#ffffff" strokeWidth="2" />
      <path d="M0-12.500V-3.500M-4.500-8H4.500" stroke="#ffffff" strokeWidth="2.600" />
    </>
  ),
  grandmarche: (
    <>
      <Ombre l={21} />
      <path d="M-15-4V-14M-1 3V-9M15-5V-15" stroke="#8a5a3a" strokeWidth="1.600" />
      <polygon points="-13,-6 0,1 13,-6 0,-12" fill="#c4713a" />
      <circle cx="-5" cy="-5.500" r="2.400" fill="#f77f2f" />
      <circle cx="0" cy="-3" r="2.400" fill="#3f9a56" />
      <circle cx="5" cy="-5.500" r="2.400" fill="#ffd34d" />
      <circle cx="0" cy="-7.500" r="2.400" fill="#d23c3c" />
      <polygon points="-18,-13 -9,-24 5,-17.500 -1,-7" fill="#d23c3c" />
      <polygon points="-13.700,-11.500 -5.500,-22.400 -2,-20.700 -9.500,-9.800" fill="#ffffff" />
      <polygon points="-5.200,-8.400 1.500,-19 5,-17.500 -1,-7" fill="#ffffff" />
      <polygon points="-1,-7 5,-17.500 9,-24 19,-15" fill="#f5b32a" />
      <polygon points="5.700,-9.700 8,-22.500 11.500,-21.700 12.400,-12.300" fill="#ffffff" />
    </>
  ),
  gare: (
    <>
      <Ombre l={21} />
      <path d="M-15-7V-23M12-9V-25" stroke="#7a82b0" strokeWidth="1.600" />
      <Pave x={2} a={22} b={8} h={12} teinte={['#ffb46b', '#f77f2f', '#c85a14']} />
      <path d="M-15.500-18.500L.5-9.300V-5.300L-15.500-14.500z" fill="#dcebf8" />
      <path d="M-10.500-15.700V-11.700M-5-12.500V-8.500" stroke="#f77f2f" strokeWidth="1.200" />
      <path d="M3.500-1.800V-9.500L7.500-11.800V-4.100z" fill="#dcebf8" />
      <circle cx="-12.500" cy="-7.300" r="2.900" fill="#2b1a2e" />
      <circle cx="-2" cy="-1.300" r="2.900" fill="#2b1a2e" />
      <polygon points="-20,-23 -1,-34 18,-25 0,-14.500" fill="#1f8f63" opacity=".94" />
      <polygon points="-20,-23 0,-14.500 18,-25 18,-23 0,-12.500 -20,-21" fill="#0f6a47" />
    </>
  ),
  lagunaire: (
    <>
      <ellipse cx="0" cy="-3" rx="22" ry="7" fill="#4a97cc" />
      <path d="M-17-2q3-2 6 0t6 0M4 1q3-2 6 0t6 0" stroke="#ffffff" strokeWidth="1.300" fill="none" />
      <path d="M-18-11H18L13-3H-13z" fill="#ffffff" />
      <path d="M-16.700-9H16.700L15.500-7H-15.500z" fill="#f77f2f" />
      <path d="M-12-20H9L12-11H-12z" fill="#dcebf8" />
      <path d="M-7-20V-11M-1.500-20V-11M4-20V-11" stroke="#4f7cbf" strokeWidth="1.400" />
      <path d="M-14-23H11V-20H-14z" fill="#2c4f94" />
      <path d="M-9-23V-29" stroke="#2b1a2e" strokeWidth="1" />
      <path d="M-9-29L-3-27L-9-25z" fill="#f77f2f" />
    </>
  ),
  marche: (
    <>
      <circle cy="-8" r="8" fill="#b4450f" stroke="#ffffff" strokeWidth="2" />
      <path d="M-4.500-9.500H4.500L3.200-4H-3.200z" fill="#ffffff" />
      <path d="M-2.800-9.500Q0-15 2.800-9.500" stroke="#ffffff" strokeWidth="1.400" fill="none" />
    </>
  ),
  arret: (
    <>
      <circle cy="-8" r="8" fill="#0f6a47" stroke="#ffffff" strokeWidth="2" />
      <path d="M-4-12.500H4V-5H-4z" fill="#ffffff" />
      <path d="M-2.800-11.300H2.800V-8.500H-2.800z" fill="#0f6a47" />
      <path d="M-3-5V-3.500M3-5V-3.500" stroke="#ffffff" strokeWidth="1.600" />
    </>
  ),
  mairie: (
    <>
      <Ombre l={20} />
      <Pave a={16} b={18} h={14} teinte={['#fff2cf', '#f3dba6', '#d9b676']} />
      <path d="M3.500-2V-11.500M7.500-4.300V-13.800M11.500-6.600V-16.100" stroke="#ffffff" strokeWidth="2" />
      <polygon points="0,-14 15.700,-23 7,-26.500" fill="#e79a55" />
      <polygon points="0,-14 7,-26.500 -7,-34 -13.900,-22" fill="#c4713a" />
      <path d="M-10.500-6V-11.500L-7-9.500V-4zM-5.500-3.200V-8.700L-2-6.700V-1.200z" fill="#8a5a3a" />
      <Drapeau x={0} y={-28} />
    </>
  ),
  universite: (
    <>
      <Ombre l={20} />
      <Pave a={18} b={16} h={12} teinte={['#efe6fb', '#cdb8ec', '#a68bd3']} />
      <path d="M-12.500-7V-13M-8-4.400V-10.400M-3.500-1.900V-7.900" stroke="#ffffff" strokeWidth="2" />
      <path d="M4-2.200V-7.700L8-10V-4.500z" fill="#5b3f94" />
      <polygon points="-19,-25 0,-34 19,-25 0,-16" fill="#5b3f94" />
      <path d="M-9-20V-14.500Q0-9 9-14.500V-20L0-16z" fill="#432d72" />
      <path d="M0-25L14-22V-13" stroke="#ffd34d" strokeWidth="1.500" fill="none" />
      <circle cx="14" cy="-12" r="2" fill="#ffd34d" />
    </>
  ),
  ecole: (
    <>
      <circle cy="-8" r="8" fill="#5b3f94" stroke="#ffffff" strokeWidth="2" />
      <polygon points="-5.500,-9.500 0,-12.500 5.500,-9.500 0,-6.500" fill="#ffffff" />
      <path d="M-3-7V-4.500Q0-2.800 3-4.500V-7" stroke="#ffffff" strokeWidth="1.500" fill="none" />
    </>
  ),
  pharmacie: (
    <>
      <circle cy="-8" r="8" fill="#0f7a4c" stroke="#ffffff" strokeWidth="2" />
      <path d="M-1.700-12.700H1.700V-9.700H4.700V-6.300H1.700V-3.300H-1.700V-6.300H-4.700V-9.700H-1.700z" fill="#ffffff" />
    </>
  ),
  banque: (
    <>
      <circle cy="-8" r="8" fill="#8a5a00" stroke="#ffffff" strokeWidth="2" />
      <path d="M-4.800-9.500L0-13L4.800-9.500zM-4.500-4.500H4.500V-3.200H-4.500z" fill="#ffffff" />
      <path d="M-3-8.800V-5M0-8.800V-5M3-8.800V-5" stroke="#ffffff" strokeWidth="1.500" />
    </>
  ),
  magasin: (
    <>
      <circle cy="-8" r="8" fill="#c43f18" stroke="#ffffff" strokeWidth="2" />
      <path d="M-5.500-11.500H-3.500L-2.200-6.500H3.300L4.500-10H-3" stroke="#ffffff" strokeWidth="1.500" fill="none" />
      <circle cx="-1.500" cy="-4.300" r="1.100" fill="#ffffff" />
      <circle cx="2.600" cy="-4.300" r="1.100" fill="#ffffff" />
    </>
  ),
  avion: (
    <g transform="translate(0 -12) rotate(-28)">
      <path d="M-22 0Q-22-3-18-3H14Q22-3 24 0Q22 3 14 3H-18Q-22 3-22 0z" fill="#ffffff" />
      <path d="M4-2L-6-18H-1L12-2zM4 2L-6 18H-1L12 2z" fill="#cfd3ea" />
      <path d="M-18-2L-23-9H-19L-12-2zM-18 2L-23 9H-19L-12 2z" fill="#f77f2f" />
      <path d="M-14 0H14" stroke="#7a82b0" strokeWidth="1" strokeDasharray="1.500 2" />
    </g>
  ),
};

export const Dessin = ({ nom }: { nom: string }) => DESSINS[nom];
