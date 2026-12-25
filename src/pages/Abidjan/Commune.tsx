import { use, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { cheminCommune, estRond, ouvrirAbidjan, ouvrirPoints } from '../../carte/abidjan';
import { Carte, communeDe, type Cible } from '../../carte/Carte';
import { ouvrirCommune, type PageCommune } from '../../carte/commune';
import { DESSINS } from '../../domaines/dessins';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { jour, texteOu } from '../../domaines/outils';
import { CHEMIN_ABIDJAN } from '../../domaines/registre';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import { Figure } from '../Domaine/Figure';
import abidjan from './Abidjan.module.css';
import styles from './Commune.module.css';
import { FicheQuartier, FicheService, Pastille, trouver } from './Fiches';
import { familleDe, Menu, Noms, typesDe } from './Panneau';

function Contenu({ page }: { page: PageCommune }) {
  const { commune, faits, themes, listes, pieges } = page;
  const base = use(ouvrirAbidjan());
  const charges = use(ouvrirPoints());
  const donnees = useMemo(() => ({ ...base, services: [...base.services, ...charges] }), [base, charges]);
  const { hash, key } = useLocation();
  const aller = useNavigate();
  const haut = useRef<HTMLDivElement>(null);
  /** Vrai quand la demande vient de la carte : elle ne bouge pas, et la page non plus. */
  const surCarte = useRef(false);
  const [voyage, setVoyage] = useState(1);
  /** La liste ouverte. Ses points sont aussi sur la carte. */
  const [famille, setFamille] = useState<string | null>(null);
  /** La statistique comparée. Elle reste la même en changeant de commune. */
  const [mesure, setMesure] = useState('habitants');
  const ligne = themes.flatMap((t) => t.lignes).find((l) => l.id === mesure)!;
  const ouvert = themes.findIndex((t) => t.lignes.includes(ligne));
  const exemples = themes.some((t) => t.lignes.some((l) => l.fictif));
  const points = useMemo(() => {
    const types = typesDe(famille);
    return donnees.services.filter((s) => estRond(s) && types.includes(s.type));
  }, [donnees, famille]);
  const liste = listes.find((l) => l.id === famille && l.lignes.length > 0);

  // Le lieu choisi est dans l'adresse : on peut l'envoyer.
  const id = decodeURIComponent(hash.slice(1));
  const lieu = useMemo(() => trouver(donnees, id), [donnees, id]);
  const cible: Cible = useMemo(() => (lieu && lieu.sorte !== 'commune' ? lieu : { sorte: 'commune', commune }), [lieu, commune]);
  const ailleurs = lieu && communeDe(lieu) !== commune.nom ? communeDe(lieu) : null;

  useEffect(() => {
    // Un lieu d'une autre commune s'ouvre sur la page de celle-ci.
    if (ailleurs) return void aller(`${cheminCommune(ailleurs)}${lieu!.sorte === 'commune' ? '' : hash}`, { replace: true });
    if (cible.sorte === 'service') setFamille(familleDe(cible.service.type));
    if (cible.sorte === 'quartier') setFamille('quartiers');
    if (surCarte.current) {
      surCarte.current = false;
      return;
    }
    if (lieu) haut.current?.scrollIntoView({ block: 'nearest' });
    else if (id) return document.getElementById(id)?.scrollIntoView();
    setVoyage((v) => v + 1);
    // `key` change à chaque clic, même sur la même adresse.
  }, [key, commune]);

  const choisir = (c: Cible | null) => {
    if (c && communeDe(c) !== commune.nom) return void aller(`${cheminCommune(communeDe(c))}${c.sorte === 'service' ? `#${c.service.id}` : ''}`);
    surCarte.current = true;
    const suite = c?.sorte === 'quartier' ? `#${c.quartier.id}` : c?.sorte === 'service' ? `#${c.service.id}` : '';
    void aller({ hash: suite }, { replace: true });
  };

  return (
    <>
      <title>{`${commune.nom}, commune d'Abidjan · ${NOM_SITE}`}</title>
      <main>
        <div className={styles.ouverture}>
          <div className={styles.tete}>
            <h1>
              <Pastille commune={commune.nom} />
              {commune.nom}
            </h1>
            <div>
              <Link to={CHEMIN_ABIDJAN}>Toute la carte d'Abidjan</Link>
              <select aria-label="Change de commune" value={commune.id} onChange={(e) => void aller(cheminCommune(base.communes.find((c) => c.id === e.target.value)!.nom))}>
                {base.communes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nom}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <ul className={styles.chiffres} aria-label={`${commune.nom} en chiffres`}>
            {faits.map((f) => (
              <li key={f.id} id={f.id}>
                <strong>{f.valeur}</strong>
                <span>{f.nom}</span>
                <small>{f.detail}</small>
              </li>
            ))}
          </ul>
          <p className={styles.sources}>
            Sources. {faits.map((f) => `${f.sujet}${INSECABLE}: ${f.id === 'densite' ? 'calculée avec les deux premiers' : `${texteOu(f.source)}, ${jour(f.date)}`}`).join('. ')}.
          </p>
        </div>

        <div className={styles.fond}>
          <div className={styles.corps}>
            <section ref={haut} className={styles.plan} aria-label="Carte et lieux">
              <Carte carte={base.carte} communes={base.communes} cible={cible} points={points} mesure={null} onChoisir={choisir} voyage={voyage} />
              <div className={styles.panneau}>
                {cible.sorte !== 'commune' ? (
                  <>
                    <button type="button" className={styles.retour} onClick={() => choisir(null)}>
                      Reviens à la liste
                    </button>
                    <div className={`${abidjan.fiche} ${styles.lieu}`} aria-live="polite">
                      {cible.sorte === 'quartier' ? <FicheQuartier q={cible.quartier} /> : <FicheService s={cible.service} date={base.carte.date} />}
                    </div>
                  </>
                ) : liste ? (
                  <>
                    <button type="button" className={styles.retour} onClick={() => setFamille(null)}>
                      Reviens au choix
                    </button>
                    <Noms key={`${commune.id} ${liste.id}`} liste={liste} nonPlaces={commune.nonPlaces} />
                  </>
                ) : (
                  <Menu listes={listes} onChoisir={setFamille} />
                )}
              </div>
            </section>

            <section id="statistiques" className={styles.statistiques}>
              <h2>{commune.nom} en statistiques</h2>
              {exemples && (
                <p className={styles.avis}>
                  <b>Page en construction.</b> Les valeurs marquées « Exemple » sont inventées. Elles gardent la place des vraies, qui arriveront avec leur source.
                </p>
              )}
              <div className={styles.tableau} style={{ '--rangees': Math.ceil(themes.length / 2) } as CSSProperties}>
                {themes.map((t, i) => (
                  <div key={t.id} className={styles.theme} style={{ '--ordre': i * 2 } as CSSProperties}>
                    <h3>
                      <svg viewBox="0 0 96 96" aria-hidden="true">
                        {DESSINS[t.dessin]}
                      </svg>
                      {t.nom}
                    </h3>
                    <ul>
                      {t.lignes.map((l) => (
                        <li key={l.id}>
                          <button type="button" aria-pressed={l === ligne} onClick={() => setMesure(l.id)}>
                            <span>
                              {l.nom} {l.fictif ? <small className={styles.exemple}>Exemple</small> : l.detail && <small>{l.detail}</small>}
                            </span>{' '}
                            <b>{l.valeur}</b>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                <div className={`${styles.graphique} ${ligne.fictif ? styles.fictif : ''}`} style={{ '--sous-theme': ouvert * 2 + 1, '--sous-rangee': (ouvert | 1) * 2 + 1 } as CSSProperties} aria-live="polite">
                  <Figure s={ligne.graphique} />
                </div>
              </div>
            </section>

            <div className={styles.bas}>
              {pieges.length > 0 && (
                <section id="pieges">
                  <h2>Les noms qui trompent</h2>
                  <ul className={styles.pieges}>
                    {pieges.map((p) => (
                      <li key={p.cle}>
                        <Link to={p.lien}>{p.nom}</Link> {p.texte}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <section id="methode" className={styles.methode}>
                <h2>Méthode</h2>
                <p>
                  La carte et les listes viennent d'OpenStreetMap ({base.carte.licence}), extrait du {jour(base.carte.date)}. Les limites ne sont pas officielles, et aucun lieu n'a encore été vérifié sur le terrain.
                </p>
                <p>Le registre officiel et la carte ne comptent pas toujours les mêmes pharmacies{INSECABLE}: chacun a ses oublis.</p>
                <p>
                  <Link to={`${CHEMIN_ABIDJAN}#methode`}>Lis toute la méthode</Link>
                </p>
              </section>
            </div>
          </div>
        </div>
        <Contribuer />
      </main>
    </>
  );
}

/** Tout ce que le site sait d'une commune. Le modèle des pages de lieu pour le reste du pays. */
export default function Commune() {
  const page = use(ouvrirCommune(useParams().adresse ?? ''));
  if (!page) return <Navigate to={CHEMIN_ABIDJAN} replace />;
  return (
    <Cadre pleinEcran>
      <Entete />
      <Contenu page={page} />
    </Cadre>
  );
}
