import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { precharger } from '../app/prechargement';
import { HEROS } from '../contenu/accueil';
import { CHARGEMENT, ancreFamille, etiquette, type FamilleABord } from '../contenu/chargement';
import { INSECABLE } from '../contenu/format';
import type { IdFamille } from '../domaines/registre';
import { Caisse, HABILLAGES } from './Caisse';
import styles from './Pile.module.css';
import { areteCaisse, contour, coinsHorizontaux, nb, projeter } from './geometrie';

/** Réduction commune à toutes les caisses, pour que deux familles tiennent côte à côte. */
const ECHELLE = 14 / 15;
/** Une famille qui ne compte pas de lieux n'a pas de nombre : sa caisse a une petite taille fixe. */
const PETITE_ARETE = 84;

export interface CaissePosee extends FamilleABord {
  arete: number;
  /** Centre de la base à l'écran. */
  x: number;
  sol: number;
  /** Hauteur de la base au-dessus du toit. */
  y: number;
  /** Instant de la chute, en secondes. */
  depart: number;
}

export type Chargement = Record<IdFamille, CaissePosee>;

/** Deux grandes caisses côte à côte sur le toit, les autres posées dessus. */
export function charger(toit: number): Chargement {
  const poser = (id: IdFamille, x: number, dz: number, y: number, depart: number): CaissePosee => {
    const famille = CHARGEMENT.find((f) => f.id === id)!;
    const arete = famille.nombre === null ? PETITE_ARETE : areteCaisse(famille.nombre) * ECHELLE;
    return { ...famille, arete, x, sol: toit + dz, y, depart };
  };
  const sante = poser('sante-ecole', 195, 2, 0, 1.6);
  const argent = poser('argent-courses', 415, 10, 0, 2.1);
  const nature = poser('nature-culture', 143, -2, sante.arete, 2.6);
  const habitants = poser('habitants-etat', 247, 2, sante.arete, 2.75);
  const maison = poser('maison-trajets', 413, 10, argent.arete, 3.1);
  const travail = poser('travail-economie', 194, 0, sante.arete + nature.arete, 3.3);
  return {
    'sante-ecole': sante,
    'argent-courses': argent,
    'nature-culture': nature,
    'habitants-etat': habitants,
    'maison-trajets': maison,
    'travail-economie': travail,
  };
}

interface PileProps {
  chargement: Chargement;
  /** Préfixe des identifiants : `${ids}-toit` et `${ids}-flou` sont définis par la scène. */
  ids: string;
}

const dessusDe = ({ id, arete, x, sol, y }: CaissePosee) => contour(coinsHorizontaux(arete, arete, y + arete, HABILLAGES[id].angle), x, sol);

/** Une ombre reste sur ce qui porte la caisse : on la découpe à la forme de son dessus. */
export const DecoupesPile = ({ chargement: c, ids }: PileProps) => (
  <>
    <clipPath id={`${ids}-sante`}>
      <path d={dessusDe(c['sante-ecole'])} />
    </clipPath>
    <clipPath id={`${ids}-argent`}>
      <path d={dessusDe(c['argent-courses'])} />
    </clipPath>
    <clipPath id={`${ids}-paire`}>
      <path d={dessusDe(c['nature-culture']) + dessusDe(c['habitants-etat'])} />
    </clipPath>
  </>
);

/** Le temps de voir la caisse s'ouvrir, avant de montrer sa carte. */
const OUVERTURE = 480;

/** Amène la carte de la famille à l'écran et lui donne le clavier. */
function montrerCarte(id: IdFamille, doux: boolean) {
  const carte = document.getElementById(ancreFamille(id));
  carte?.scrollIntoView({ block: 'nearest', behavior: doux ? 'smooth' : 'auto' });
  carte?.focus({ preventScroll: true });
}

export function Pile({ chargement: c, ids }: PileProps) {
  const [ouverte, setOuverte] = useState<IdFamille | null>(null);
  const minuteur = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(minuteur.current), []);

  const ouvrir = (e: MouseEvent, { id, sujets }: CaissePosee) => {
    // Nouvel onglet : le lien fait son travail habituel.
    if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const doux = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const s of sujets) precharger(s.chemin);
    setOuverte(id);
    clearTimeout(minuteur.current);
    minuteur.current = setTimeout(() => montrerCarte(id, doux), doux ? OUVERTURE : 0);
  };

  /** `fixe` : la caisse suit celle qui la porte, sans balancement à elle. */
  const etage = (caisse: CaissePosee, support: string, { fixe = false, dessus }: { fixe?: boolean; dessus?: ReactNode } = {}) => {
    const { id, nom, nombre, sujets, arete, x, sol, y, depart } = caisse;
    const transformOrigin = `${nb(x)}px ${nb(projeter(0, y, 0, 0)[1] + sol)}px`;
    const animationDelay = `${depart}s`;
    const dessin = { famille: id, etiquette: etiquette(caisse), arete, x, sol, y };
    return (
      <g
        key={id}
        className={`${fixe ? '' : 'balance'} ${styles.etage} ${ouverte === id ? styles.ouverte : ''}`}
        style={{ transformOrigin, animationDelay: `${(1.6 - depart).toFixed(2)}s` }}
      >
        <g className="ombre" style={{ animationDelay }}>
          <g clipPath={`url(#${ids}-${support})`}>
            <path d={contour(coinsHorizontaux(arete, arete, y, HABILLAGES[id].angle, 1.1), x + 5, sol + 4)} fill="#1c1420" opacity=".42" filter={`url(#${ids}-flou)`} />
          </g>
        </g>
        <g className="chute" style={{ transformOrigin, animationDelay }}>
          {sujets.length === 0 ? (
            <g aria-hidden="true">
              <Caisse {...dessin} />
            </g>
          ) : (
            <a
              href={`#${ancreFamille(id)}`}
              className={styles.lien}
              aria-label={`${nom}${INSECABLE}: ${etiquette(caisse)}${nombre === null ? '' : ` ${HEROS.lieux}`}. Ouvre la caisse`}
              onClick={(e) => ouvrir(e, caisse)}
            >
              <Caisse {...dessin} ouvrable={styles} />
            </a>
          )}
        </g>
        {dessus && <g className={styles.dessus}>{dessus}</g>}
      </g>
    );
  };

  return (
    <>
      {etage(c['sante-ecole'], 'toit', {
        dessus: (
          <>
            {etage(c['nature-culture'], 'sante', { fixe: true })}
            {etage(c['habitants-etat'], 'sante', { fixe: true })}
            {/* Un groupe à part : Chrome ne redessine pas un groupe qui se balance et se soulève à la fois. */}
            <g className={styles.surPaire}>{etage(c['travail-economie'], 'paire')}</g>
          </>
        ),
      })}
      {etage(c['argent-courses'], 'toit', { dessus: etage(c['maison-trajets'], 'argent') })}
    </>
  );
}
