import { Extrusion, Polygone, Rect, Texte } from '../formes';
import { KX, KY, melanger, nb, type Point } from '../geometrie';
import { Roue } from './Roue';

const PROFONDEUR = 78;
const PROFIL: readonly Point[] = [
  [4, -14],
  [2, -38],
  [34, -42],
  [58, -68],
  [118, -68],
  [146, -43],
  [190, -37],
  [194, -14],
];

const PHARE = '#fff2b8';
const FEU = '#c8261c';

interface BerlineProps {
  c: string;
  taxi?: boolean;
  versLaGauche?: boolean;
}

export function Berline({ c, taxi = false, versLaGauche = false }: BerlineProps) {
  const miroir = (x: number) => (versLaGauche ? 196 - x : x);
  const retourner = (points: readonly Point[]): Point[] => points.map(([x, y]) => [miroir(x), y]);
  const profil = versLaGauche ? retourner(PROFIL).reverse() : retourner(PROFIL);

  const couleurArete = (k: number): string => {
    const a = profil[k]!;
    const b = profil[(k + 1) % profil.length]!;
    const haut = Math.min(a[1], b[1]);
    const bas = Math.max(a[1], b[1]);
    if (haut <= -68 && bas > -60) return '#35566b';
    if (bas <= -60) return melanger(c, 1.25);
    return melanger(c, Math.abs(a[0] - b[0]) < 8 ? 0.72 : 1.15);
  };

  const facette = (points: readonly Point[], couleur: string) => <Polygone points={retourner(points)} c={couleur} />;
  const bout = versLaGauche ? 194 : 192;
  const a = PROFONDEUR * KX;
  const b = PROFONDEUR * KY;

  return (
    <>
      <path d="M0 2l33 -28h200l-33 28z" fill="#14101a" opacity=".4" />
      <Extrusion profil={profil} profondeur={PROFONDEUR} couleur={couleurArete} />
      <Polygone points={profil} c={c} />
      {facette([[42, -43], [61, -63], [86, -63], [86, -43]], '#20384a')}
      {facette([[91, -43], [91, -63], [115, -63], [136, -43]], '#20384a')}
      {facette([[50, -43], [68, -63], [74, -63], [56, -43]], '#5f8299')}
      <path d={`M${miroir(88)} -42V-16`} stroke={melanger(c, 0.7)} strokeWidth="2" />
      <Rect x={miroir(100) - 5} y={-37} l={10} h={3} c={melanger(c, 0.6)} />
      <Rect x={miroir(75) - 5} y={-37} l={10} h={3} c={melanger(c, 0.6)} />
      {facette([[3, -18], [195, -18], [195, -12], [3, -12]], melanger(c, 0.6))}
      {facette([[182, -36], [191, -34], [192, -27], [182, -27]], PHARE)}
      {facette([[2, -36], [10, -36], [10, -28], [2, -28]], FEU)}
      {[0.08, 0.7].map((q) => (
        <path
          key={q}
          d={`M${nb(bout + a * q)} ${nb(-34 - b * q)}l${nb(a * 0.2)} ${nb(-b * 0.2)}v8l${nb(-a * 0.2)} ${nb(b * 0.2)}z`}
          fill={versLaGauche ? FEU : PHARE}
        />
      ))}
      {taxi && (
        <>
          <path d={`M${miroir(88) - 14} -78h30v11h-30z`} fill="#ffffff" />
          <Texte x={miroir(88) + 1} y={-69} taille={10} c="#2a1200">
            TAXI
          </Texte>
        </>
      )}
      <Roue x={miroir(42)} y={-14} />
      <Roue x={miroir(154)} y={-14} />
    </>
  );
}
