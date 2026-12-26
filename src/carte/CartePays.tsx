import { memo, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import styles from './Carte.module.css';
import { Dessin, Palmier } from './Dessins';
import { boite, placer, SOUS, type Etiquette } from './etiquettes';
import { NIVEAUX, placerSurLePays, tracer, trancheDe, type Lieu, type MesurePays, type Niveau, type Pays } from './pays';
import { dedansTout } from './projection';
import propres from './CartePays.module.css';
import { TEINTES } from './teintes';
import type { Point } from '../data/types';
import { useGestes } from './useGestes';
import { K_MAX, useTaille, useVue, vueSur } from './useVue';

/** La côte au large des voisins, à main levée. Entre les deux, la terre du pays la recouvre. */
const OCEAN: readonly Point[] = [[-20, 8], [-13.2, 8], [-11.4, 6.75], [-10.8, 6.3], [-10.35, 6.1], [-10, 5.75], [-9.5, 5.4], [-9.05, 5], [-8.7, 4.75], [-8.3, 4.6], [-7.9, 4.45], [-7.55, 4.42], [-7, 4.75], [-6, 5], [-5, 5.3], [-4, 5.4], [-3.1, 5.14], [-2.85, 5.02], [-2.6, 4.95], [-2.25, 4.87], [-2.12, 4.76], [-2, 4.75], [-1.85, 4.85], [-1.7, 4.93], [-1.35, 5.06], [-1, 5.2], [0, 5.65], [1.2, 6.1], [10, 6.3], [10, -10], [-20, -10]];
const MER = tracer([OCEAN.map(placerSurLePays)]);

const VOISINS: readonly { nom: string; ou: Point; eau?: boolean }[] = [
  { nom: 'Océan Atlantique', ou: [-5.6, 4.35], eau: true },
  { nom: 'Liberia', ou: [-8.55, 6.1] },
  { nom: 'Guinée', ou: [-8.6, 8.9] },
  { nom: 'Mali', ou: [-6.6, 10.95] },
  { nom: 'Burkina Faso', ou: [-3.7, 10.6] },
  { nom: 'Ghana', ou: [-2.3, 7.4] },
];

/** Des repères connus de tous, posés à leur place. */
const REPERES: readonly { cle: string; dessin: string; ou: Point }[] = [
  { cle: 'port', dessin: 'port', ou: [-6.62, 4.71] },
  { cle: 'basilique', dessin: 'basilique', ou: [-5.297, 6.811] },
];
const PALMIERS: readonly Point[] = [[-7.2, 4.5], [-6.95, 4.62], [-6.05, 4.96], [-5.65, 5.08], [-5.3, 5.13], [-4.85, 5.13], [-3.55, 5.19], [-3.3, 5.16]];

/** Abidjan et Yamoussoukro sont petits, mais leur nom passe d'abord. */
const autonome = (l: Lieu) => l.sorte === 'District autonome';

interface Fond {
  pays: Pays;
  niveau: Niveau;
  mesure: MesurePays | null;
}

/** Rien ici ne change quand on se déplace. */
const Terre = memo(function Terre({ pays, niveau, mesure }: Fond) {
  const plusFortes = NIVEAUX.slice(0, NIVEAUX.findIndex((n) => n.id === niveau) + 1).toReversed();
  return (
    <>
      <path d={MER} className={styles.eau} />
      {pays.lieux[niveau].map((l) => (
        <path key={l.id} d={l.trace} fill={mesure ? TEINTES[trancheDe(mesure, l)] : l.couleur} fillRule="evenodd" data-lieu={l.id} />
      ))}
      {plusFortes.map((n) => (
        <path key={n.id} d={pays.limites[n.id]} className={`${propres[n.id]} ${n.id === niveau ? propres.niveau : ''}`} />
      ))}
      <path d={pays.limites.frontiere} className={styles.bordure} />
      <path d={pays.limites.frontiere} className={styles.limite} />
    </>
  );
});

interface CartePaysProps extends Fond {
  choisi: Lieu | null;
  /** La région de la page : la carte s'ouvre sur elle, et voile le reste. */
  foyer?: Lieu;
  onChoisir: (l: Lieu | null) => void;
}

export function CartePays({ pays, niveau, mesure, choisi, foyer, onChoisir }: CartePaysProps) {
  const zone = useRef<HTMLDivElement>(null);
  const taille = useTaille(zone);
  const { cadre } = pays;
  const { vue, kMin, poser, aller } = useVue(foyer?.cadre ?? cadre, cadre, taille);
  const { x: cx, y: cy, k } = vue;
  const [survol, setSurvol] = useState<{ lieu: Lieu; x: number; y: number } | null>(null);
  const lieux = pays.lieux[niveau];

  /** De près, mais jamais au point de perdre les voisins de vue. */
  const vueDe = (l: Lieu) => {
    const v = vueSur(l.cadre, taille, 0.62);
    return { ...v, k: Math.min(v.k, kMin * 4) };
  };
  const [largeur, choix] = [taille.l, choisi?.cle];
  const quitte = useRef(choix);
  useEffect(() => {
    // Les départements du foyer sont déjà tous sous les yeux.
    if (foyer) return;
    if (choisi) aller(vueDe(choisi));
    // Sans lieu choisi, la carte ne bouge que si on vient d'en quitter un.
    else if (quitte.current) aller(vueSur(cadre, taille));
    quitte.current = choix;
  }, [choix, largeur]);

  const echelle = Math.min(1.1, 0.5 + (k / kMin) * 0.2);
  const etiquettes = useMemo(() => {
    const pres = k > kMin * 1.6;
    const police = niveau === 'departements' ? 14 : pres ? 17 : niveau === 'districts' ? 15 : 14;
    const nom = (l: Lieu): Etiquette => ({
      cle: l.cle,
      texte: l.nom,
      x: l.centre[0] * k,
      y: l.centre[1] * k - (mesure ? 6 : 0),
      taille: police,
      genre: 'quartier',
      sous: mesure ? mesure.ecrire(mesure.valeur(l)) : undefined,
      toujours: l === choisi,
      sinon: [-14, 14, 22],
    });
    /** Autour du foyer, une région voisine se nomme d'un seul trait. */
    const autour = (r: Lieu): Etiquette => ({ cle: r.cle, texte: r.nom, x: r.centre[0] * k, y: r.centre[1] * k, taille: 14, genre: 'repere' });
    /** Un nom bien plus large que son lieu ferait croire qu'il nomme le voisin. */
    const tient = (l: Lieu) => {
      const b = boite(nom(l));
      return l === choisi || niveau !== 'departements' || b.x2 - b.x1 < l.cadre.l * k * 1.25;
    };
    return placer(
      [
        ...(foyer?.enfants ?? lieux)
          .filter((l) => foyer || tient(l))
          .sort((a, b) => Number(b === choisi) - Number(a === choisi) || Number(autonome(b)) - Number(autonome(a)) || b.superficie - a.superficie)
          .map(nom),
        ...(foyer ? pays.lieux.regions.filter((r) => r !== foyer).map(autour) : []),
        ...VOISINS.map((v): Etiquette => {
          const [x, y] = placerSurLePays(v.ou);
          return { cle: v.nom, texte: v.nom, x: x * k, y: y * k, taille: 14, genre: v.eau ? 'eau' : 'repere' };
        }),
        ...(k > kMin * 1.5 && niveau !== 'departements' ? pays.chefsLieux.map(({ nom: texte, p }): Etiquette => ({ cle: `v-${texte}`, texte, x: p[0] * k, y: p[1] * k + 13, taille: 13, genre: 'repere', sinon: [-26] })) : []),
      ],
      // Un nom ne couvre pas la basilique, et reste lisible à côté.
      mesure || foyer ? [] : REPERES.map(({ ou }) => placerSurLePays(ou)).map(([x, y]) => ({ x1: x * k - 13 * echelle, x2: x * k + 13 * echelle, y1: y * k - 36 * echelle, y2: y * k + 2 })),
    );
  }, [pays, lieux, niveau, mesure, choisi, foyer, k, kMin]);

  /** Hors du foyer, on montre la région entière. */
  const montrer = (l: Lieu | null) => (l && foyer && l.niveau === 'departements' && l.parent !== foyer ? l.parent : l);

  /** Le lieu dont le nom ou la terre est sous le doigt. */
  function dessous(px: number, py: number): Lieu | null {
    const [x, y] = [cx * k + px - taille.l / 2, cy * k + py - taille.h / 2];
    const nomme = etiquettes.find((e) => {
      const b = boite(e);
      return x > b.x1 && x < b.x2 && y > b.y1 && y < b.y2;
    });
    const p: Point = [x / k, y / k];
    return montrer([...lieux, ...pays.lieux.regions].find((l) => l.cle === nomme?.cle) ?? lieux.find((l) => dedansTout(p, l.contours)) ?? null);
  }

  const { gestes, attrape } = useGestes(zone, taille, poser, (x, y) => {
    const l = dessous(x, y);
    onChoisir(l === choisi ? null : l);
  });

  const survoler = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.buttons) return setSurvol(null);
    const r = e.currentTarget.getBoundingClientRect();
    const [x, y] = [e.clientX - r.left, e.clientY - r.top];
    const lieu = dessous(x, y);
    setSurvol(lieu && { lieu, x, y });
  };

  const zoomer = (facteur: number) => aller({ ...vue, k: k * facteur });
  const pose = (p: Point) => {
    const [x, y] = placerSurLePays(p);
    return `translate(${x * k} ${y * k}) scale(${echelle})`;
  };

  return (
    <div className={styles.cadre}>
      <div
        ref={zone}
        className={`${styles.zone} ${attrape ? styles.attrape : ''} ${survol ? styles.surLieu : ''}`}
        {...gestes}
        onPointerMove={(e) => {
          gestes.onPointerMove(e);
          survoler(e);
        }}
        onPointerLeave={() => setSurvol(null)}
      >
        <svg width={taille.l} height={taille.h} role="img" aria-label={`Carte de la ${foyer ? `région ${foyer.nom}` : "Côte d'Ivoire"}. La liste donne les mêmes informations.`}>
          <g transform={`translate(${(taille.l / 2 - cx * k).toFixed(2)} ${(taille.h / 2 - cy * k).toFixed(2)})`}>
            <g transform={`scale(${k})`} className={mesure ? propres.mesuree : undefined}>
              <Terre pays={pays} niveau={niveau} mesure={mesure} />
              {foyer && <path d={pays.lieux.regions.filter((r) => r !== foyer).map((r) => r.trace).join('')} className={styles.voile} />}
              {choisi && choisi.enfants.length > 1 && !mesure && <path d={choisi.enfants.map((e) => e.trace).join('')} className={propres.dedans} />}
              {survol && survol.lieu !== choisi && <path d={survol.lieu.trace} fillRule="evenodd" className={styles.survol} />}
              {foyer && <path d={foyer.trace} className={styles.choisie} data-foyer={foyer.id} />}
              {choisi && <path d={choisi.trace} className={foyer ? styles.quartierChoisi : styles.choisie} data-choisi={choisi.id} />}
            </g>
            <g aria-hidden="true">
              {!mesure && !foyer && PALMIERS.map((p) => (
                <g key={p[0]} transform={pose(p)}>
                  <Palmier />
                </g>
              ))}
              {!mesure &&
                !foyer &&
                REPERES.map((r) => (
                  <g key={r.cle} transform={pose(r.ou)}>
                    <Dessin nom={r.dessin} />
                  </g>
                ))}
              {niveau !== 'departements' && k > kMin * 1.5 && pays.chefsLieux.map(({ nom, p }) => <circle key={nom} cx={p[0] * k} cy={p[1] * k} r="4" className={styles.point} />)}
            </g>
            {etiquettes.map((e) => (
              <g key={e.cle}>
                <text x={e.x} y={e.y} fontSize={e.taille} className={`${styles[e.genre]} ${niveau === 'districts' && e.genre === 'quartier' ? propres.fort : ''}`}>
                  {e.texte}
                </text>
                {e.sous && (
                  <text x={e.x} y={e.y + SOUS} fontSize={14} className={styles.quartier}>
                    {e.sous}
                  </text>
                )}
              </g>
            ))}
          </g>
        </svg>
        {survol && <Bulle {...survol} l={taille.l} mesure={mesure} />}
      </div>
      <div className={styles.boutons}>
        <button type="button" onClick={() => zoomer(1.8)} aria-label="Agrandis la carte" disabled={k >= K_MAX * 0.99}>
          +
        </button>
        <button type="button" onClick={() => zoomer(1 / 1.8)} aria-label="Réduis la carte" disabled={k <= kMin * 1.02}>
          −
        </button>
      </div>
      <a className={styles.credit} href="https://data.humdata.org/dataset/cod-ab-civ">
        CNTIG et OCHA
      </a>
    </div>
  );
}

function Bulle({ lieu, x, y, l, mesure }: { lieu: Lieu; x: number; y: number; l: number; mesure: MesurePays | null }) {
  // Près d'un bord, la bulle passe de l'autre côté.
  const tx = x < 130 ? '-12px' : x > l - 130 ? 'calc(-100% + 12px)' : '-50%';
  const ty = y < 90 ? '24px' : 'calc(-100% - 14px)';
  return (
    <div className={styles.bulle} style={{ transform: `translate(${x}px, ${y}px) translate(${tx}, ${ty})` }}>
      <strong>{lieu.nom}</strong>
      {mesure ? mesure.ecrire(mesure.valeur(lieu)) : lieu.sorte}
    </div>
  );
}
