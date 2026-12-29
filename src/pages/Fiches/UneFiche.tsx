import { use } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { NOM_SITE } from '../../contenu/accueil';
import { preuveDuCalcul } from '../../domaines/calculs';
import { cheminFiche, ouvrirSerie, proches, type Fiche, type Serie } from '../../domaines/fiches';
import { SUJETS } from '../../domaines/registre';
import { Bloc3D } from '../../ui/Bloc3D';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import { Faits } from '../Culture/Faits';
import { propre } from '../Culture/propre';
import { ListeSources } from '../ListeSources';
import voisines from '../PageSujet.module.css';
import communs from '../pratique.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { regrouperSources } from '../sources';
import styles from './Fiches.module.css';

const COULEURS = ['#176b7d', '#6d3a83', '#b8350f'] as const;

/** Les sources, et ce que chacune appuie. */
function appuis(serie: Serie, fiche: Fiche) {
  const parties = [...fiche.faits.flatMap((f, i) => (f ? [{ quoi: serie.faits[i]!, sources: f.preuve.sources }] : [])), ...fiche.blocs.map((b) => ({ quoi: b.titre, sources: b.preuve.sources }))];
  const partout = (adresse: string) => parties.every((p) => p.sources.some((s) => s.adresse === adresse));
  return regrouperSources(parties).map((s) => (partout(s.adresse) ? { ...s, quoi: 'Toute la fiche' } : s));
}

function Contenu({ serie, fiche, fiches }: { serie: Serie; fiche: Fiche; fiches: readonly Fiche[] }) {
  const page = SUJETS.find((s) => s.id === serie.page)!;
  const connus = fiche.faits.filter((f) => f !== null);
  return (
    <>
      <title>{`${fiche.nom} · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <Link className={styles.retour} to={`${serie.chemin}#${serie.ancre}`}>
            {serie.tous}
          </Link>
          <div className={communs.accroche}>
            <h1>{fiche.nom}</h1>
            <p>{propre(fiche.phrase)}</p>
          </div>
          <div className={prix.caisses}>
            <Bloc3D id="essentiel" fond="#f5b32a" encre="#2b1a2e" flex="1 1 100%" rang={0}>
              <h2>L'essentiel</h2>
              <dl className={styles.faits}>
                {serie.faits.map((nom, i) => {
                  const fait = fiche.faits[i];
                  return (
                    <div key={nom}>
                      <dt>{nom}</dt>
                      <dd>
                        <strong>{fait ? propre(fait.valeur) : 'n.d.'}</strong>
                        {fait?.detail && <span>{propre(fait.detail)}</span>}
                      </dd>
                    </div>
                  );
                })}
              </dl>
              <Preuve p={preuveDuCalcul(...connus.map((f) => f.preuve))} />
            </Bloc3D>
          </div>
          <div className={prix.caisses}>
            {fiche.blocs.map((b, i) => (
              <Bloc3D key={b.titre} fond={COULEURS[i % COULEURS.length]!} encre="#ffffff" flex={`${(b.lignes?.length ?? 3) > 3 ? 2 : 1} 1 300px`} rang={i + 1}>
                <h2>{propre(b.titre)}</h2>
                {b.texte && <p>{propre(b.texte)}</p>}
                {b.lignes && <Faits lignes={b.lignes.map(([n, v]) => [propre(n), propre(v)] as const)} />}
                {b.etapes && (
                  <ol className={styles.etapes}>
                    {b.etapes.map((e) => (
                      <li key={e}>{propre(e)}</li>
                    ))}
                  </ol>
                )}
                <Preuve p={b.preuve} />
              </Bloc3D>
            ))}
          </div>
        </div>

        <div className={communs.fond}>
          <nav className={`${communs.section} ${voisines.voisines}`} aria-label="À voir aussi">
            <h2>À voir aussi</h2>
            <ul>
              {proches(fiches, fiche).map((f) => (
                <li key={f.id}>
                  <Link to={cheminFiche(serie, f.id)}>
                    <b>{f.nom}</b>
                    <span>{propre(f.phrase)}</span>
                  </Link>
                </li>
              ))}
              <li>
                <Link to={page.chemin}>
                  <b>{page.nom}</b>
                  <span>{page.detail}</span>
                </Link>
              </li>
            </ul>
          </nav>
          <section id="methode" className={communs.section}>
            <h2>Sources</h2>
            <ListeSources sources={appuis(serie, fiche)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </>
  );
}

/** Une fiche d'une série, à sa propre adresse. */
export default function UneFiche({ serie }: { serie: Serie }) {
  const { id } = useParams();
  const fiches = use(ouvrirSerie(serie));
  const fiche = fiches.find((f) => f.id === id);
  // Une fiche qui n'existe pas, ou pas encore : on montre celles qui existent.
  if (!fiche) return <Navigate to={`${serie.chemin}#${serie.ancre}`} replace />;
  return (
    <Cadre pleinEcran>
      <Contenu key={fiche.id} serie={serie} fiche={fiche} fiches={fiches} />
    </Cadre>
  );
}
