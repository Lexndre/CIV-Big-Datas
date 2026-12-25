import type { PointerEvent } from 'react';
import { nombre } from '../domaines/outils';
import styles from './Courbe.module.css';

interface CourbeProps {
  /** Une valeur par année, à la suite. null coupe la courbe. */
  valeurs: readonly (number | null)[];
  /** Une deuxième série, en blanc, sur la même échelle. */
  autre?: readonly (number | null)[];
  debut: number;
  annee: number;
  min: number;
  max: number;
  reperes: readonly number[];
  annees: readonly number[];
  choisir: (annee: number) => void;
  /** Le nom écrit sous la courbe, quand ce ne sont pas des années. */
  nommer?: (annee: number) => string;
}

/** Une courbe où l'on désigne une année. Le champ « année » de la caisse fait la même chose au clavier. */
export function Courbe({ valeurs, autre, debut, annee, min, max, reperes, annees, choisir, nommer = String }: CourbeProps) {
  const dernier = valeurs.length - 1;
  const x = (i: number) => (i / dernier) * 100;
  const y = (v: number) => 100 - ((v - min) / (max - min)) * 100;
  const viser = (e: PointerEvent<HTMLDivElement>) => {
    if (e.type === 'pointermove' && !e.buttons) return;
    const { left, width } = e.currentTarget.getBoundingClientRect();
    choisir(debut + Math.round(Math.min(1, Math.max(0, (e.clientX - left) / width)) * dernier));
  };
  // Un « M » à chaque reprise : une année sans chiffre laisse un vide.
  const tracer = (serie: readonly (number | null)[]) => serie.map((v, n) => (v === null ? '' : `${(serie[n - 1] ?? null) === null ? 'M' : 'L'}${x(n).toFixed(2)},${y(v).toFixed(2)}`)).join('');
  const i = annee - debut;
  const points = [autre?.[i], valeurs[i]].filter((v) => v != null);
  return (
    <div className={styles.cadre} aria-hidden="true">
      <div className={styles.zone} onPointerDown={viser} onPointerMove={viser}>
        {reperes.map((r) => (
          <span key={r} className={styles.repere} style={{ top: `${y(r)}%` }}>
            {nombre(r, 2)}
          </span>
        ))}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          {autre && <path d={tracer(autre)} fill="none" stroke="#ffffff" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />}
          <path d={tracer(valeurs)} fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className={styles.curseur} style={{ left: `${x(i)}%` }} />
        {points.map((v, n) => (
          <span key={n} className={styles.point} style={{ left: `${x(i)}%`, top: `${y(v)}%` }} />
        ))}
      </div>
      <div className={styles.axe}>
        {annees.map((a) => (
          <span key={a} style={{ left: `${x(a - debut)}%` }}>
            {nommer(a)}
          </span>
        ))}
      </div>
    </div>
  );
}
