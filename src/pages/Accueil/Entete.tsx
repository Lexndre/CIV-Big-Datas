import { lazy, Suspense, useEffect, useEffectEvent, useId, useRef, useState, type ComponentType, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import { Link, NavLink, useLocation } from 'react-router';
import { useDemandeDeFamille } from '../../app/menu';
import { useChezToi } from '../../app/useChezToi';
import { NOM_SITE } from '../../contenu/accueil';
import { besoinsDe, lienDuBesoin, TU_CHERCHES } from '../../contenu/besoins';
import { ancreFamille } from '../../contenu/chargement';
import { cheminDuLieu } from '../../contenu/lieux-chez-toi';
import { CHEMIN_A_PROPOS, CHEMIN_ABIDJAN, CHEMIN_BESOINS, CHEMIN_COMPARER, CHEMIN_DONNEES, CHEMIN_PAYS, CHEMIN_URGENCES, FAMILLES, pagesDe, type IdFamille } from '../../domaines/registre';
import styles from './Entete.module.css';

const chargerRecherche = () => import('../../recherche/Dialogue');
type FenetreRecherche = ComponentType<{ onFermer: () => void; onChoisir: () => void }>;
/** Tant qu'elle n'est pas arrivée, React l'attend. Ensuite elle s'affiche tout de suite, sans les 300 ms d'un composant différé. */
let fenetre: FenetreRecherche = lazy(chargerRecherche);
/** Sans effet si elle est déjà là. Un échec se verra à l'ouverture. */
const preparerRecherche = () =>
  void chargerRecherche().then(
    (m) => (fenetre = m.default),
    () => undefined,
  );

/** Le petit gbaka de la ligne. */
const PetitGbaka = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 44 26" aria-hidden="true">
    <path d="M2 3h31l9 9v9H2z" fill="#ffffff" />
    <path d="M2 13h40v4H2z" fill="#ef7d1a" />
    <path d="M2 17h40v2H2z" fill="#1d7a4c" />
    <path d="M5 5h7v6H5zM14 5h7v6h-7zM23 5h7v6h-7zM32 5l6 6h-6z" fill="#20384a" />
    {[11, 33].map((x) => (
      <g key={x} className={styles.roue}>
        <circle cx={x} cy="21" r="4.5" fill="#1d1a22" />
        <path d={`M${x - 3} 21h6M${x} 18v6`} stroke="#b9b4bf" strokeWidth="1.2" />
      </g>
    ))}
  </svg>
);

/** Le bout de la ligne, à gauche : le gbaka y attend quand la page n'a pas d'arrêt. */
const DEPART = -1;
interface Place {
  arret: number;
  /** Secondes de route pour y venir. */
  duree: number;
  /** Il roule vers la gauche. */
  retour: boolean;
}
/** Chaque page a son en-tête : la place du gbaka est gardée ici pour qu'il reparte d'où il était. */
let garee: Place = { arret: DEPART, duree: 0, retour: false };

/** Le gbaka roule jusqu'à l'arrêt choisi. */
function GbakaQuiRoule({ arret }: { arret: number }) {
  const [place, setPlace] = useState(garee);
  const [roule, setRoule] = useState(false);
  useEffect(() => {
    // Une image d'attente : il faut l'avoir vu à l'ancienne place pour le voir partir.
    const image = requestAnimationFrame(() => {
      if (arret === garee.arret) return;
      garee = { arret, duree: 0.45 + 0.25 * Math.abs(arret - garee.arret), retour: arret < garee.arret };
      setPlace(garee);
      setRoule(true);
    });
    return () => cancelAnimationFrame(image);
  }, [arret]);
  const x = place.arret === DEPART ? '0px' : `calc(${(((place.arret + 0.5) * 100) / FAMILLES.length).toFixed(3)}% - 51px)`;
  return (
    <div
      className={`${styles.voie} ${roule ? styles.roule : ''}`}
      style={{ transform: `translateX(${x})`, transitionDuration: `${place.duree}s` }}
      data-gbaka={place.arret}
      onTransitionEnd={() => setRoule(false)}
    >
      <PetitGbaka className={place.retour ? styles.retour : undefined} />
    </div>
  );
}

/**
 * Le menu est une ligne de gbaka : un arrêt par famille de sujets.
 * Grand écran : toucher un arrêt ouvre un grand panneau, avec ses pages et quatre besoins.
 * Petit écran : le bouton Menu montre les familles, puis les pages de celle qu'on touche.
 */
export function Entete() {
  const { pathname, hash } = useLocation();
  const chezMoi = useChezToi();
  const id = useId();
  const entete = useRef<HTMLElement>(null);
  const cherche = useRef<HTMLButtonElement>(null);
  const bouton = useRef<HTMLButtonElement>(null);
  /** La famille ouverte. */
  const [arret, setArret] = useState<string | null>(null);
  /** L'arrêt du sujet qu'on vient de choisir, le temps que sa page arrive. */
  const [choisi, setChoisi] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [Recherche, setRecherche] = useState<FenetreRecherche | null>(null);
  const ici = FAMILLES.find((f) => pagesDe(f).some((p) => p.chemin === pathname || pathname.startsWith(`${p.chemin}/`)))?.id;

  const fermer = () => {
    setArret(null);
    setMenu(false);
  };
  const quitter = (vers: string | null = null) => {
    setChoisi(vers);
    fermer();
  };

  /** Une caisse s'ouvre : on montre sa famille, et le clavier passe sur sa première page. */
  const montrer = (famille: IdFamille) => {
    // Le bouton Menu ne se voit que sur petit écran.
    const petit = bouton.current?.offsetParent !== null;
    flushSync(() => {
      setMenu(petit);
      setArret(famille);
    });
    document.getElementById(`${id}-${famille}`)?.querySelector('a')?.focus({ preventScroll: true });
    entete.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  useDemandeDeFamille(montrer);

  /** Petit écran : des pages d'une famille aux familles. Le clavier reste sur celle qu'on quitte. */
  const revenir = () => {
    const quittee = document.getElementById(`${id}-${arret}`)?.previousElementSibling as HTMLElement | null;
    flushSync(() => setArret(null));
    quittee?.focus({ preventScroll: true });
  };

  // Une caisse ouverte dans un nouvel onglet arrive par l'adresse.
  const demandee = pathname === '/' && FAMILLES.find((f) => hash === `#${ancreFamille(f.id)}`)?.id;
  const surDemande = useEffectEvent(montrer);
  useEffect(() => {
    if (demandee) surDemande(demandee);
  }, [demandee]);

  // Au doigt, rien n'annonce le clic : la fenêtre se prépare une fois la page affichée, pour ne perdre aucune lettre tapée.
  useEffect(() => {
    const attente = setTimeout(preparerRecherche, 1000);
    return () => clearTimeout(attente);
  }, []);

  const ouvert = arret !== null || menu;
  useEffect(() => {
    if (!ouvert) return;
    const clavier = (e: KeyboardEvent) => {
      // La recherche, ouverte par-dessus, se ferme d'abord.
      if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      // Le bouton qui a ouvert reprend la main, sinon le clavier repart du haut de la page.
      entete.current?.querySelector<HTMLElement>('button[aria-expanded=true]')?.focus();
      fermer();
    };
    const dehors = (e: PointerEvent) => {
      // Sur petit écran, le menu pousse la page : il ne se replie pas parce qu'on la fait défiler.
      if (!menu && !entete.current?.contains(e.target as Node)) setArret(null);
    };
    document.addEventListener('keydown', clavier);
    document.addEventListener('pointerdown', dehors);
    return () => {
      document.removeEventListener('keydown', clavier);
      document.removeEventListener('pointerdown', dehors);
    };
  }, [ouvert, menu]);

  return (
    <header ref={entete} className={styles.entete}>
      <NavLink to="/" className={styles.nom} onClick={() => quitter()}>
        {NOM_SITE}
      </NavLink>
      <button
        ref={bouton}
        type="button"
        className={styles.bouton}
        aria-expanded={menu}
        aria-controls={`${id}-menu`}
        onClick={() => {
          setArret(null);
          setMenu(!menu);
        }}
      >
        {menu ? 'Ferme' : 'Menu'}
      </button>
      {/* Sur petit écran, il reste visible sans ouvrir le menu. */}
      <NavLink to={CHEMIN_URGENCES} className={`${styles.urgences} ${styles.dehors}`} onClick={() => quitter()}>
        Urgences
      </NavLink>
      <nav id={`${id}-menu`} className={`${styles.menu} ${menu ? styles.deplie : ''}`} aria-label="Menu">
        <div className={styles.directs}>
          <button ref={cherche} type="button" className={styles.cherche} aria-haspopup="dialog" onPointerEnter={preparerRecherche} onFocus={preparerRecherche} onClick={() => setRecherche(() => fenetre)}>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <circle cx="8.5" cy="8.5" r="6" fill="none" stroke="currentColor" strokeWidth="2.4" />
              <path d="M13 13l5 5" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
            </svg>
            Cherche
          </button>
          <NavLink to={CHEMIN_URGENCES} className={styles.urgences} onClick={() => quitter()}>
            Urgences
          </NavLink>
          <Link to={chezMoi ? cheminDuLieu(chezMoi) : '/#ton-coin'} title={chezMoi?.nom} onClick={() => quitter()}>
            Chez toi
          </Link>
          {/* Abidjan fait partie de la carte : le lien reste souligné. */}
          <Link to={CHEMIN_PAYS} aria-current={[CHEMIN_PAYS, CHEMIN_ABIDJAN, '/villes'].some((c) => pathname === c || pathname.startsWith(`${c}/`)) ? 'page' : undefined} onClick={() => quitter()}>
            Carte
          </Link>
          <NavLink to={CHEMIN_COMPARER} onClick={() => quitter()}>
            Compare
          </NavLink>
          <NavLink to={CHEMIN_DONNEES} onClick={() => quitter()}>
            Toutes les données
          </NavLink>
          <NavLink to={CHEMIN_A_PROPOS} onClick={() => quitter()}>
            À propos
          </NavLink>
        </div>
        <div className={styles.route}>
          <div className={styles.piste}>
            <GbakaQuiRoule arret={FAMILLES.findIndex((f) => f.id === (arret ?? choisi ?? ici))} />
          </div>
          <ol className={`${styles.ligne} ${arret ? styles.choisie : ''}`}>
            {FAMILLES.map((f) => {
              const ouverte = arret === f.id;
              return (
                <li
                  key={f.id}
                  className={`${f.id === ici ? styles.ici : ''} ${ouverte ? styles.ouverte : ''}`}
                  onBlur={(e) => {
                    // Safari ne dit pas où va le clic : on ne ferme que si on le sait.
                    if (!menu && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setArret(null);
                  }}
                >
                  <button
                    type="button"
                    className={styles.arret}
                    aria-expanded={ouverte}
                    aria-controls={`${id}-${f.id}`}
                    aria-current={f.id === ici ? 'true' : undefined}
                    onClick={() => setArret(ouverte ? null : f.id)}
                  >
                    {f.nom}
                    {f.id === ici && <PetitGbaka className={styles.gare} />}
                  </button>
                  <div id={`${id}-${f.id}`} className={styles.panneau}>
                    <div className={styles.titre}>
                      <button type="button" onClick={revenir}>
                        Toutes les familles
                      </button>
                      <p>{f.nom}</p>
                    </div>
                    <ul className={styles.pages} style={{ '--rangees': Math.ceil(f.pages.length / 2) } as CSSProperties}>
                      {pagesDe(f).map((p) => (
                        <li key={p.id}>
                          <NavLink to={p.chemin} aria-labelledby={`${id}-${p.id}`} aria-describedby={`${id}-${p.id}-detail`} onClick={() => quitter(f.id)}>
                            <b id={`${id}-${p.id}`}>{p.nom}</b>
                            <span id={`${id}-${p.id}-detail`}>{p.detail}</span>
                          </NavLink>
                        </li>
                      ))}
                    </ul>
                    <div className={styles.besoins}>
                      <p>{TU_CHERCHES.titre}</p>
                      {besoinsDe(f.id).map((b) => (
                        <Link key={b.id} to={lienDuBesoin(b)} onClick={() => quitter()}>
                          {b.phrase}
                        </Link>
                      ))}
                      <Link to={CHEMIN_BESOINS} className={styles.tous} onClick={() => quitter()}>
                        {TU_CHERCHES.tous}
                      </Link>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </nav>
      {Recherche && (
        <Suspense fallback={null}>
          <Recherche
            onFermer={() => {
              setRecherche(null);
              // Safari ne rend pas le clavier au bouton tout seul.
              cherche.current?.focus({ preventScroll: true });
            }}
            onChoisir={() => quitter()}
          />
        </Suspense>
      )}
    </header>
  );
}
