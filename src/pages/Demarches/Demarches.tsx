import { use, useEffect, useRef, type CSSProperties } from 'react';
import { Link, useLocation } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { CasDemarche, Demarche, ViePublique } from '../../data/types';
import { FIABILITES, francs, jour, texteOu } from '../../domaines/outils';
import { Bloc3D } from '../../ui/Bloc3D';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import { ListeSources } from '../ListeSources';
import { Rangee } from '../PageSujet';
import communs from '../pratique.module.css';
import { sourcesDesPapiers } from '../sources';
import styles from './Demarches.module.css';
import { Naissances } from './Naissances';

/** Une couleur par papier, dans l'ordre des données. Texte blanc, contraste d'au moins 4,5:1. */
const FONDS = ['#0f7a4c', '#7a3f94', '#b8350f', '#1f57a4', '#2b1a2e', '#8f2a4a', '#3d4a5c', '#8a4b12', '#14666b', '#5b4a1f'];

let lecture: Promise<[Demarche[], ViePublique]> | null = null;
const lire = () => (lecture ??= Promise.all([charger('demarches'), charger('vie-publique')]));

/** Plus précis que FIABILITES : ici, c'est le prix qui compte. */
const PREUVES = { A: 'Vérifié sur place', B: "Deux sources sont d'accord", C: 'Une seule source pour le prix', D: 'Les sources ne donnent pas le même prix' } as const;

/** Le papier et le cas nommés dans l'adresse, sinon les premiers. */
function trouver(demarches: readonly Demarche[], ancre: string) {
  for (const demarche of demarches) {
    const cas = demarche.cas.find((c) => c.id === ancre) ?? (demarche.id === ancre ? demarche.cas[0] : undefined);
    if (cas) return { demarche, cas };
  }
  return { demarche: demarches[0]!, cas: demarches[0]!.cas[0]! };
}

function Pieces({ cas }: { cas: CasDemarche }) {
  return (
    <ul className={styles.pieces}>
      {cas.pieces.map((p) => (
        <li key={p.texte}>
          <label>
            <input type="checkbox" />
            <span>
              {p.si && (
                <b>
                  {p.si}
                  {INSECABLE}:{' '}
                </b>
              )}
              {p.texte}
            </span>
          </label>
          {p.vers && (
            <Link to={`#${p.vers}`} aria-label={`Comment l'avoir : ${p.texte}`}>
              Comment l'avoir{INSECABLE}?
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function Demarches() {
  const [demarches, vie] = use(lire());
  const { hash, key } = useLocation();
  const ancre = decodeURIComponent(hash.slice(1));
  const { demarche, cas } = trouver(demarches, ancre);
  const feuille = useRef<HTMLElement>(null);
  const methode = useRef<HTMLElement>(null);
  useEffect(() => {
    if (ancre === 'methode') methode.current?.scrollIntoView();
    else if (ancre === 'naissances') document.getElementById(ancre)?.scrollIntoView();
    // Au plus court : rien ne bouge si la fiche est déjà à l'écran.
    else if (ancre) feuille.current?.scrollIntoView({ block: 'nearest' });
  }, [ancre, key]);

  return (
    <Cadre pleinEcran>
      <title>{`${demarche.nom}, papiers · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Quels papiers apporter{INSECABLE}?</h1>
            <p>Choisis ce que tu veux obtenir.</p>
          </div>
          <div className={styles.papiers}>
            {demarches.map((d, i) => (
              <Bloc3D key={d.id} fond={FONDS[i]!} encre="#ffffff" flex="initial" rang={i}>
                <Link className={styles.papier} style={{ '--papier': FONDS[i] } as CSSProperties} to={`#${d.cas[0]!.id}`} aria-current={d === demarche ? 'true' : undefined}>
                  <span>{d.nom}</span> <strong>{francs(d.cas[0]!.montant)}</strong>
                </Link>
              </Bloc3D>
            ))}
          </div>

          <article ref={feuille} className={styles.feuille} style={{ '--papier': FONDS[demarches.indexOf(demarche)] } as CSSProperties}>
            <header>
              <h2>{demarche.nom}</h2>
              {demarche.cas.length > 1 && (
                <nav aria-label={`Ton cas : ${demarche.nom}`}>
                  {demarche.cas.map((c) => (
                    <Link key={c.id} to={`#${c.id}`} aria-current={c === cas ? 'true' : undefined}>
                      {c.nom}
                    </Link>
                  ))}
                </nav>
              )}
            </header>
            <div key={cas.id} className={styles.colonnes}>
              <dl className={styles.faits}>
                <div>
                  <dt>Prix</dt>
                  <dd>
                    <strong>{francs(cas.montant)}</strong>
                    {cas.detail_montant && <span>{cas.detail_montant}</span>}
                  </dd>
                </div>
                <div>
                  <dt>Délai</dt>
                  <dd>{texteOu(cas.delai)}</dd>
                </div>
                <div>
                  <dt>Où</dt>
                  <dd>{cas.lieu}</dd>
                </div>
                {cas.remarque && (
                  <div className={styles.remarque}>
                    <dt>Bon à savoir</dt>
                    <dd>{cas.remarque}</dd>
                  </div>
                )}
              </dl>
              <section>
                <h3>À apporter</h3>
                <Pieces cas={cas} />
              </section>
              <section>
                <h3>Comment faire</h3>
                <ol className={styles.etapes}>
                  {cas.etapes.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ol>
                {cas.service && (
                  <a className={styles.service} href={cas.service.adresse} rel="noreferrer">
                    Commencer sur {cas.service.nom}
                  </a>
                )}
              </section>
            </div>
            <footer>
              <p className={communs.preuve}>
                <b title={FIABILITES[cas.fiabilite]}>{cas.fiabilite}</b> {PREUVES[cas.fiabilite]}, relevé le {jour(cas.collecte_le)}
              </p>
              <ul>
                {cas.sources.map((s) => (
                  <li key={s.adresse}>
                    <a href={s.adresse} rel="noreferrer">
                      {s.nom}
                    </a>
                    {s.date && ` (${s.date.slice(0, 4)})`}
                  </li>
                ))}
              </ul>
            </footer>
          </article>
          <Rangee>
            <Naissances {...vie} />
          </Rangee>
        </div>

        <div className={communs.fond}>
          <section ref={methode} id="methode" className={communs.section}>
            <h2>Méthode et sources</h2>
            <div className={communs.explications}>
              <p>
                Tout vient des sites officiels et de ceux des services qui délivrent les papiers. Nous ne sommes allés à aucun guichet pour vérifier{INSECABLE}: <b>appelle avant de te déplacer</b>.
              </p>
              <p>
                <b>Ces pages sont souvent sans date.</b> Certaines fiches du Service Public donnent encore des numéros à huit chiffres, d'avant 2021. Leurs prix ont pu changer.
              </p>
              <p>
                <b>Quand deux sources se contredisent</b>, nous donnons les deux prix. Quand aucune ne répond, nous écrivons «{INSECABLE}n.d.{INSECABLE}», pour non disponible.
              </p>
              <p>
                <b>Les cases cochées restent sur ta page</b> et s'effacent quand tu la quittes. Projet indépendant, sans lien avec les services cités.
              </p>
            </div>
            <ListeSources sources={sourcesDesPapiers(demarches, vie)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
