import { useState, type PointerEvent, type ReactNode } from 'react';
import { INSECABLE } from '../../contenu/format';
import { nombre, pourcent, somme } from '../../domaines/outils';
import { avecUnite, classes } from '../../domaines/tableau';
import type { Forme, Part, Serie } from '../../domaines/types';
import styles from './Graphique.module.css';

const couleur = (serie: Serie) => `var(--serie-${serie})`;
const pc = (part: number) => `${(part * 100).toFixed(2)}%`;

type F<T extends Forme['type']> = Extract<Forme, { type: T }>;

const Legende = ({ series }: { series: readonly { nom: string; serie: Serie }[] }) => (
  <div className={styles.legende}>
    {series.map((s) => (
      <span key={s.nom}>
        <i style={{ background: couleur(s.serie) }} />
        {s.nom}
      </span>
    ))}
  </div>
);

function Barres({ lignes, legende, max }: F<'barres'>) {
  const total = (l: (typeof lignes)[number]) => somme(l.parts, (p) => p.valeur);
  const plein = (max ?? Math.max(...lignes.map(total))) || 1;
  return (
    <>
      {legende && <Legende series={legende} />}
      <div className={styles.barres}>
        {lignes.map((l) => (
          <div key={l.nom} className={styles.ligne} data-info={l.detail ?? `${l.nom}${INSECABLE}: ${l.libelle}`}>
            <span className={styles.nom}>{l.nom}</span>
            <span className={styles.piste}>
              <span className={styles.barre} style={{ width: pc(total(l) / plein) }}>
                {l.parts.map((p) => p.valeur > 0 && <i key={p.serie} style={{ flex: `${p.valeur / total(l)} 0 0`, background: couleur(p.serie) }} />)}
              </span>
            </span>
            <span className={styles.valeur}>{l.libelle}</span>
          </div>
        ))}
      </div>
    </>
  );
}

const point = (tour: number): string => {
  const a = tour * 2 * Math.PI;
  return `${(100 * Math.sin(a)).toFixed(2)} ${(-100 * Math.cos(a)).toFixed(2)}`;
};

function Cercle({ titre, parts }: { titre: string; parts: readonly Part[] }) {
  const total = somme(parts, (p) => p.valeur);
  let debut = 0;
  return (
    <div className={styles.cercle}>
      <strong>{titre}</strong>
      <svg viewBox="-103 -103 206 206">
        {parts.map((p) => {
          const part = p.valeur / total;
          const fin = debut + part;
          const d = part >= 1 ? 'M0 -100A100 100 0 1 1 0 100A100 100 0 1 1 0 -100z' : `M0 0L${point(debut)}A100 100 0 ${part > 0.5 ? 1 : 0} 1 ${point(fin)}z`;
          debut = fin;
          return (
            <path
              key={p.nom}
              d={d}
              fill={couleur(p.serie)}
              stroke="#ffffff"
              strokeWidth="2.5"
              strokeLinejoin="round"
              data-info={`${p.nom}${INSECABLE}: ${nombre(p.valeur)} (${pourcent(part)})`}
            />
          );
        })}
      </svg>
      <div className={styles.parts}>
        {parts.map((p) => (
          <div key={p.nom}>
            <i style={{ background: couleur(p.serie) }} />
            <span>{p.nom}</span>
            <b>{pourcent(p.valeur / total)}</b>
          </div>
        ))}
      </div>
    </div>
  );
}

const Camembert = ({ cercles }: F<'camembert'>) => (
  <div className={styles.cercles}>
    {cercles.map((c) => (
      <Cercle key={c.titre} {...c} />
    ))}
  </div>
);

interface ColonneProps {
  nom: string;
  /** Part de la hauteur, ou null si la donnée manque. */
  part: number | null;
  etiquette: string | null;
  info: string;
}

const Colonnes = ({ colonnes, axe, serrees }: { colonnes: readonly ColonneProps[]; axe?: string; serrees?: boolean }) => (
  <>
    <div className={`${styles.colonnes} ${serrees ? styles.serrees : ''}`}>
      {colonnes.map((c) => (
        <div key={c.nom} className={styles.colonne} data-info={c.info}>
          <span className={styles.fut}>
            {c.etiquette && <b>{c.etiquette}</b>}
            <i style={{ height: pc((c.part ?? 0) * 0.86) }} />
          </span>
          <span className={styles.pied}>{c.nom}</span>
        </div>
      ))}
    </div>
    {axe && <div className={styles.axe}>{axe}</div>}
  </>
);

function Histogramme({ valeurs, pas, unite, quoi, axe }: F<'histogramme'>) {
  const rangs = classes(valeurs, pas);
  const plus = Math.max(1, ...rangs.map((r) => r.nombre));
  return (
    <Colonnes
      serrees
      axe={axe}
      colonnes={rangs.map((r) => ({
        nom: r.nom,
        part: r.nombre / plus,
        etiquette: nombre(r.nombre),
        info: `De ${r.nom.replace('-', ' à ')} ${unite}${INSECABLE}: ${r.nombre} ${quoi}`,
      }))}
    />
  );
}

function ParAnnee({ points, max, unite }: F<'colonnes'>) {
  const plus = (max ?? Math.max(...points.map((p) => p.valeur ?? 0))) || 1;
  return (
    <Colonnes
      colonnes={points.map((p, i) => ({
        nom: p.nom,
        part: p.valeur === null ? null : p.valeur / plus,
        // Une étiquette aux deux bouts et sur les trous. Le reste se lit au survol et dans le tableau.
        etiquette: p.valeur === null || i === 0 || i === points.length - 1 ? avecUnite(p.valeur, unite) : null,
        info: `${p.nom}${INSECABLE}: ${avecUnite(p.valeur, unite)}`,
      }))}
    />
  );
}

function dessiner(forme: Forme): ReactNode {
  switch (forme.type) {
    case 'barres':
      return <Barres {...forme} />;
    case 'camembert':
      return <Camembert {...forme} />;
    case 'histogramme':
      return <Histogramme {...forme} />;
    case 'colonnes':
      return <ParAnnee {...forme} />;
  }
}

/** Un graphique et son infobulle. La version accessible est le tableau, affiché à côté par la page. */
export function Graphique({ forme, titre }: { forme: Forme; titre: string }) {
  const [bulle, setBulle] = useState<{ texte: string; x: number; y: number; droite: boolean } | null>(null);

  const suivre = (e: PointerEvent<HTMLDivElement>) => {
    const texte = (e.target as Element).closest('[data-info]')?.getAttribute('data-info');
    if (!texte) return setBulle(null);
    const cadre = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - cadre.left;
    setBulle({ texte, x, y: e.clientY - cadre.top, droite: x > cadre.width / 2 });
  };

  return (
    <div className={styles.cadre} onPointerMove={suivre} onPointerDown={suivre} onPointerLeave={() => setBulle(null)}>
      <div role="img" aria-label={`Graphique${INSECABLE}: ${titre}`}>
        {dessiner(forme)}
      </div>
      {bulle && (
        <div
          className={styles.bulle}
          aria-hidden="true"
          style={{ transform: `translate(${bulle.x}px, ${bulle.y}px) translate(${bulle.droite ? 'calc(-100% - 10px)' : '14px'}, -120%)` }}
        >
          {bulle.texte}
        </div>
      )}
    </div>
  );
}
