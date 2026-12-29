import { use, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { lireChezToi } from '../../app/useChezToi';
import { cheminCommune, CHOIX, estRond, FAMILLES, idCommune, ouvrirAbidjan, ouvrirPoints, SERVICES, type Commune, type Quartier, type Reponse, type Service } from '../../carte/abidjan';
import { Carte, communeDe, type Cible } from '../../carte/Carte';
import { couleurQuartier } from '../../carte/couleurs';
import { decorAbidjan } from '../../carte/decor';
import { Dessin } from '../../carte/Dessins';
import { teinte, valeurCourte, type Mesure } from '../../carte/teintes';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { grouper, jour, nombre } from '../../domaines/outils';
import { CHEMIN_PAYS } from '../../domaines/registre';
import { Listes } from '../../ui/Listes';
import { PetitesDonnees } from '../../ui/PetitesDonnees';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import styles from './Abidjan.module.css';
import { Choix } from './Choix';
import { FicheCommune, FicheQuartier, FicheService, Pastille, trouver } from './Fiches';
import { Recherche } from './Recherche';
import { Teinte } from './Teinte';

function Fiche({ cible, communes, date, points }: { cible: Cible | null; communes: readonly Commune[]; date: string; points: readonly Service[] }) {
  if (cible?.sorte === 'commune') return <FicheCommune c={communes.find((c) => c.id === cible.commune.id)!} points={points} />;
  if (cible?.sorte === 'service') return <FicheService s={cible.service} date={date} />;
  if (cible) return <FicheQuartier q={cible.quartier} />;
  return (
    <p className={styles.note}>
      Touche une commune pour voir ses quartiers, sa mairie, ses hôpitaux, ses marchés et ses gares. Touche ensuite un quartier ou un dessin pour le reconnaître.
    </p>
  );
}

/** Les noms qui font croire à la mauvaise commune. */
function Pieges({ quartiers }: { quartiers: readonly Quartier[] }) {
  const trompeurs = quartiers.filter((q) => q.trompeur);
  const doubles = [...grouper(quartiers.filter((q) => q.homonymes.length), (q) => q.homonymes.concat(q).map((h) => h.id).sort().join()).values()];
  const desaccords = quartiers.filter((q) => q.desaccord);
  return (
    <div className={styles.pieges}>
      <div>
        <h3>Le nom d'une commune, dans une autre</h3>
        <ul>
          {trompeurs.map((q) => (
            <li key={q.id}>
              <Link to={`#${q.id}`}>{q.nom}</Link> est à <b>{q.commune}</b>, pas à {q.trompeur}.
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3>Le même nom à plusieurs endroits</h3>
        <ul>
          {doubles.map((groupe) => (
            <li key={groupe[0]!.id}>
              {groupe[0]!.nom}
              {INSECABLE}:{' '}
              {groupe.map((q, i) => (
                <span key={q.id}>
                  {i > 0 && ' et '}
                  <Link to={`#${q.id}`}>{q.commune}</Link>
                  {groupe.some((h) => h !== q && h.commune === q.commune) && ` (${groupe.filter((h) => h.commune === q.commune).indexOf(q) + 1})`}
                </span>
              ))}
              .
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3>Les sources se contredisent</h3>
        <ul>
          {desaccords.map((q) => (
            <li key={q.id}>
              <Link to={`#${q.id}`}>{q.nom}</Link>
              {INSECABLE}: <b>{q.commune}</b> selon OpenStreetMap, <b>{q.desaccord}</b> selon le décret de 1980.
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Sur téléphone, la légende des dessins reste repliée pour laisser la recherche près de la carte. */
const Legende = () => (
  <>
  <ul className={styles.legende} aria-label="Légende">
    <li>
      <svg viewBox="0 0 34 20" aria-hidden="true">
        <path d="M2 10H32" stroke="#fff" strokeWidth="8" />
        <path d="M2 10H32" stroke="#2b1a2e" strokeWidth="2.6" />
      </svg>
      Limite de commune
    </li>
    <li>
      <svg viewBox="0 0 34 20" aria-hidden="true">
        <path d="M0 0H17V20H0z" fill={couleurQuartier('Cocody', 0)} />
        <path d="M17 0H34V20H17z" fill={couleurQuartier('Cocody', 2)} />
        <path d="M17 0V20" stroke="#2b1a2e" strokeWidth="1.8" />
      </svg>
      Quartier, contour relevé
    </li>
    <li>
      <svg viewBox="0 0 34 20" aria-hidden="true">
        <path d="M0 0H17V20H0z" fill={couleurQuartier('Yopougon', 0)} />
        <path d="M17 0H34V20H17z" fill={couleurQuartier('Yopougon', 2)} />
        <path d="M17 0V20" stroke="#2b1a2e" strokeWidth="1.8" strokeDasharray="4 3" />
      </svg>
      Quartier, zone approximative
    </li>
    <li>
      <svg viewBox="0 0 34 20" aria-hidden="true">
        <circle cx="17" cy="10" r="4" fill="#2b1a2e" />
      </svg>
      Lieu précis, sans contour connu
    </li>
  </ul>
  <details className={styles.dessins} open={window.innerWidth >= 800}>
    <summary>Les dessins de la carte</summary>
    <ul className={styles.legende} aria-label="Les dessins de la carte">
    {FAMILLES.flatMap((f) => f.types).filter((type) => !estRond({ type })).map((type) => (
      <li key={type}>
        <svg viewBox="0 0 34 30" aria-hidden="true">
          <g transform={type === 'chu' ? 'translate(16 28) scale(.6)' : 'translate(17 27) scale(.68)'}>
            <Dessin nom={type} />
          </g>
        </svg>
        {SERVICES[type]}
      </li>
    ))}
    </ul>
  </details>
  </>
);

/** La carte des quartiers d'Abidjan, chacun dans sa commune. */
export default function Abidjan() {
  const base = use(ouvrirAbidjan());
  const { carte, decret, communes, quartiers, faits, listes, sourcePopulation } = base;
  /** Pharmacies, banques et supermarchés, une fois demandés. */
  const [charges, setCharges] = useState<readonly Service[] | null>(null);
  const [mesure, setMesure] = useState<Mesure | null>(null);
  const teintes = useMemo(() => {
    const commune = (nom: string) => communes.find((c) => c.nom === nom)!;
    return mesure && { couleur: (nom: string) => teinte(mesure, commune(nom)), valeur: (nom: string) => valeurCourte(mesure, commune(nom)) };
  }, [mesure, communes]);
  const [panne, setPanne] = useState(false);
  const [famille, setFamille] = useState<Service['type'] | null>(null);
  const donnees = useMemo(() => (charges ? { ...base, services: [...base.services, ...charges] } : base), [base, charges]);
  const points = useMemo(() => (famille ? donnees.services.filter((s) => s.type === famille) : []), [donnees, famille]);
  const demander = () =>
    void ouvrirPoints().then(
      (p) => {
        setCharges(p);
        setPanne(false);
      },
      () => setPanne(true),
    );
  const [chezMoi] = useState(() => communes.find((c) => c.id === `commune-${lireChezToi()?.id}`));
  const [cible, setCible] = useState<Cible | null>(chezMoi ? { sorte: 'commune', commune: chezMoi } : null);
  const [voyage, setVoyage] = useState(chezMoi ? 1 : 0);
  /** La dernière adresse suivie. */
  const fait = useRef('');
  const haut = useRef<HTMLDivElement>(null);
  const { hash, key } = useLocation();

  /** Le clic sur un quartier déjà visible ne déplace pas la carte. */
  const visiter = (c: Cible | null, bouger = true) => {
    setCible(c);
    if (c?.sorte === 'service' && estRond(c.service)) setFamille(c.service.type);
    if (bouger) setVoyage((v) => v + 1);
  };
  const repondre = (r: Reponse) => visiter(r.service ? { sorte: 'service', service: r.service } : r.quartier ? { sorte: 'quartier', quartier: r.quartier } : { sorte: 'commune', commune: communes.find((c) => c.nom === r.commune)! });

  useEffect(() => {
    const id = decodeURIComponent(hash.slice(1));
    // Les points chargés après coup ne refont pas un voyage déjà fait.
    if (!id || fait.current === key + hash) return;
    const c = trouver(donnees, id);
    if (!c) {
      const partie = document.getElementById(id);
      if (partie) {
        fait.current = key + hash;
        return partie.scrollIntoView();
      }
      // Peut-être une pharmacie, une banque ou un supermarché : on les charge, puis on cherche encore.
      if (!charges && /^[nwr]\d+$/.test(id)) demander();
      return;
    }
    fait.current = key + hash;
    visiter(c);
    haut.current?.scrollIntoView();
    // `key` change à chaque clic, même sur la même adresse.
  }, [hash, key, donnees]);

  return (
    <Cadre pleinEcran>
      <title>{`Les quartiers d'Abidjan · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={styles.ouverture}>
          <h1>Chaque quartier dans sa commune</h1>
          <p>
            Les 13 communes du district d'Abidjan et {nombre(quartiers.length)} quartiers, cités et villages. <Link to={CHEMIN_PAYS}>Reviens à la carte du pays</Link>
          </p>
        </div>
        <div className={styles.fond}>
          <section ref={haut} className={styles.section} aria-label="Carte">
            <div className={`${styles.plan} ${mesure ? styles.teintee : ''}`}>
              <div className={styles.gauche}>
                <Carte carte={carte} communes={communes} cible={cible} points={points} mesure={teintes} decor={decorAbidjan(carte)} onChoisir={(c) => visiter(c, c?.sorte === 'commune')} voyage={voyage} />
                <Teinte mesure={mesure} communes={communes} source={sourcePopulation} onChoisir={setMesure} />
                <Choix
                  famille={famille}
                  points={points}
                  commune={cible ? communeDe(cible) : null}
                  panne={panne}
                  onChoisir={(f) => {
                    setFamille(f);
                    if (f) demander();
                  }}
                />
                <Legende />
              </div>
              <div className={styles.droite}>
                <Recherche donnees={donnees} onApproche={demander} onChoisir={repondre} />
                <label className={styles.choix}>
                  Ou choisis une commune
                  <select
                    value={cible ? idCommune(communeDe(cible)) : ''}
                    onChange={(e) => visiter(e.target.value ? trouver(donnees, e.target.value) : null)}
                  >
                    <option value="">Tout le district</option>
                    {communes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nom}
                      </option>
                    ))}
                  </select>
                </label>
                <div className={styles.fiche} aria-live="polite">
                  <Fiche cible={cible} communes={communes} date={carte.date} points={points} />
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className={styles.bandeau}>
          <h2>Les 13 communes</h2>
        </div>
        <div className={styles.fond}>
          <section id="communes" className={styles.section} aria-label="Les 13 communes">
            <ul className={styles.cartes}>
              {communes.map((c) => {
                const principaux = c.quartiers.filter((q) => !q.parent && q.genre !== 'cite' && q.genre !== 'hameau');
                const montres = [...principaux].sort((a, b) => Number(!!b.decret) - Number(!!a.decret) || Number(!!b.trace) - Number(!!a.trace)).slice(0, 9);
                const reste = c.quartiers.length - montres.length;
                return (
                  <li key={c.id}>
                    <h3>
                      <Pastille commune={c.nom} />
                      <Link to={cheminCommune(c.nom)}>{c.nom}</Link>
                    </h3>
                    <p>
                      {montres.map((q) => q.nom).join(', ')}
                      {reste > 0 && ` et ${nombre(reste)} de plus`}.
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>

          <section id="pieges" className={styles.section}>
            <h2>Les noms qui trompent</h2>
            <Pieges quartiers={quartiers} />
          </section>

          <section id="details" className={styles.section}>
            <h2>Tous les quartiers</h2>
            <Listes listes={listes} />
          </section>

          <section id="petites-donnees" className={styles.section}>
            <h2>Les petites données</h2>
            <PetitesDonnees faits={faits} />
          </section>

          <section id="methode" className={`${styles.section} ${styles.methode}`}>
            <h2>Méthode</h2>
            <p>
              Les communes, les quartiers et leurs places viennent d'OpenStreetMap ({carte.licence}), extrait du {jour(carte.date)}. Ce ne sont pas des limites officielles.
            </p>
            <p>
              <b>Contour relevé</b>{INSECABLE}: quelqu'un a dessiné ce quartier sur OpenStreetMap. <b>Zone approximative</b>{INSECABLE}: seul son point est connu. Nous lui donnons alors les
              pâtés de maisons les plus proches, à 800 m au plus, en suivant les rues et en évitant de traverser les grands axes. Cette zone aide à se repérer, elle ne dit pas où le
              quartier s'arrête vraiment. Là où la couleur est très pâle, aucun quartier n'est encore placé. Un simple point signale un lieu sans contour ni rues autour.
            </p>
            <p>
              Le <a href={decret.lien}>décret n° 80-1184 de 1980</a> cite les quartiers des dix communes de la ville. Nous les avons comparés un à un avec la carte. Il ne couvre ni Anyama, ni
              Bingerville, ni Songon, et a pu être modifié depuis.
            </p>
            <p>
              Les commissariats, gendarmeries et casernes viennent aussi d'OpenStreetMap. La liste n'est pas complète{INSECABLE}: il manque par exemple le commissariat du 25ᵉ arrondissement, et peu de
              casernes de pompiers y figurent. Leurs places n'ont pas été vérifiées sur le terrain.
            </p>
            <p>
              Les lieux de santé viennent aussi d'OpenStreetMap. Nous avons retiré les doublons et les lieux sans vrai nom. Un hôpital noté B figure aussi dans notre liste de la page Santé. Le CHU d'Abobo n'y est pas{INSECABLE}: il était encore en construction selon{' '}
              <a href="https://www.koaci.com/article/2026/01/13/cote-divoire/societe/cote-divoire-la-badea-en-visite-de-terrain-pour-suivre-la-mise-en-oeuvre-du-projet-de-lhopital-universitaire-dabobo-et-reaffirme-son-soutien-au-pnd-2026-2030_193545.html">
                Koaci, 13 janvier 2026
              </a>
              .
            </p>
            <p>
              Les lieux nombreux s'affichent quand tu les choisis, une famille à la fois{INSECABLE}: {CHOIX.map((c) => c.nom.toLowerCase()).join(', ')}. Les noms d'enseignes sont uniformisés, et ceux que
              nous n'avons pas reconnus sont laissés de côté.
            </p>
            <p>
              Les universités et les écoles supérieures que nous savons publiques ont un dessin, les autres un point. Les bureaux et les formations courtes sont laissés de côté. La mairie d'Anyama est placée à son arrêt
              de bus, faute de mieux.
            </p>
            <p>
              Les marchés et les gares viennent d'OpenStreetMap. Les plus grands ont un dessin{INSECABLE}: nous les avons choisis d'après leur nom ou leur renom, pas d'après une mesure. Les marchés et
              les gares sans vrai nom sont laissés de côté pour le moment. «{INSECABLE}Gare vers Bingerville{INSECABLE}» est l'endroit d'où l'on part vers Bingerville.
            </p>
            <p>Population{INSECABLE}: recensement 2021 (RGPH), repris par City Population. Les arbres et les bâtiments servent de décor et de repères{INSECABLE}: leur taille n'est pas à l'échelle.</p>
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
