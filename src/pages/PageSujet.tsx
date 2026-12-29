import { use, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Cadre } from '../app/Cadre';
import { useAncre } from '../app/useAncre';
import { NOM_SITE } from '../contenu/accueil';
import { INSECABLE } from '../contenu/format';
import type { Fiche, Serie } from '../domaines/fiches';
import { SUJETS } from '../domaines/registre';
import { ouvrirSujet } from '../domaines/sujets';
import { Contribuer } from './Accueil/Contribuer';
import { Entete } from './Accueil/Entete';
import { PartiesEnDonnees, sourcesDuSujet } from './EnDonnees';
import { propre } from './Culture/propre';
import { ListeFiches } from './Fiches/ListeFiches';
import { ListeSources } from './ListeSources';
import { Mots, type Mot } from './Mots';
import styles from './PageSujet.module.css';
import population from './Population/Population.module.css';
import communs from './pratique.module.css';
import { Repli } from './Repli';

export { Partie, Rangee } from './Partie';

interface Props {
  /** L'identifiant de la page dans le registre : il donne son nom à l'onglet. */
  id: string;
  /** Une question simple. */
  titre: string;
  /** Ce qu'on va trouver, en une phrase. */
  phrase: ReactNode;
  /** Le sommaire : six liens au plus, [ancre, nom]. */
  sommaire?: readonly (readonly [ancre: string, nom: string])[];
  /** Un choix qui vaut pour toute la page, sous le titre. */
  choix?: ReactNode;
  /** Trois pages voisines, par leur identifiant. */
  voisines: readonly [string, string, string];
  /** Les mots compliqués de la page, repliés. */
  mots?: readonly Mot[];
  /** Les paragraphes de « Méthode et sources ». */
  methode: ReactNode;
  sources: Parameters<typeof ListeSources>[0]['sources'];
  /** Une partie à part, sur fond clair, entre les blocs et les pages voisines. */
  aPart?: ReactNode;
  /** La série de fiches que porte la page, et ses fiches ouvertes. */
  fiches?: readonly [Serie, readonly Fiche[]];
  children?: ReactNode;
}

/** Le modèle commun : le titre, le sommaire, les blocs, les pages voisines, la méthode. Une page n'écrit que son contenu. */
export function PageSujet({ id, titre, phrase, sommaire = [], choix, voisines, mots = [], methode, sources, aPart, fiches, children }: Props) {
  useAncre();
  const lecture = ouvrirSujet(id);
  const enDonnees = lecture && use(lecture);
  const tousLesMots = [...mots, ...(enDonnees?.mots ?? [])];
  const liste = fiches && <ListeFiches serie={fiches[0]} fiches={fiches[1]} />;
  const dAbord = fiches?.[0].dAbord;
  return (
    <Cadre pleinEcran>
      <title>{`${SUJETS.find((s) => s.id === id)!.nom} · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>{titre}</h1>
            <p>{phrase}</p>
            {choix}
            {sommaire.length > 0 && (
              <p className={population.sauts}>
                {sommaire.map(([ancre, nom]) => (
                  <a key={ancre} href={`#${ancre}`}>
                    {nom}
                  </a>
                ))}
              </p>
            )}
          </div>
          {dAbord && <div className={styles.dAbord}>{liste}</div>}
          {children}
          {enDonnees && <PartiesEnDonnees parties={enDonnees.parties} />}
        </div>

        <div className={communs.fond}>
          {aPart}
          {!dAbord && liste}
          <nav className={`${communs.section} ${styles.voisines}`} aria-label="À voir aussi">
            <h2>À voir aussi</h2>
            <ul>
              {voisines.map((v) => {
                const page = SUJETS.find((s) => s.id === v)!;
                return (
                  <li key={v}>
                    <Link to={page.chemin}>
                      <b>{page.nom}</b>
                      <span>{page.detail}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
          {tousLesMots.length > 0 && (
            <section id="mots" className={communs.section}>
              <h2>Les mots compliqués</h2>
              <Repli resume={tousLesMots.map((m) => m.nom).join(', ')}>
                <Mots mots={tousLesMots} />
              </Repli>
            </section>
          )}
          <section id="methode" className={communs.section}>
            <h2>Méthode et sources</h2>
            <Repli resume="Comment on a compté, et ce qui manque encore">
              <div className={communs.explications}>
                {methode}
                {enDonnees?.methode.map(([nom, texte]) => (
                  <p key={nom}>
                    <b>{nom}</b>
                    {INSECABLE}: {propre(texte)}
                  </p>
                ))}
                {fiches && (
                  <p>
                    <b>Les fiches</b>{INSECABLE}: chacune montre ses propres sources. Une fiche n'ouvre que si nous connaissons au moins deux de ses trois faits.
                  </p>
                )}
                <p>Projet indépendant, sans lien avec les services ni les entreprises cités.</p>
              </div>
            </Repli>
            <ListeSources sources={enDonnees ? [...sources, ...sourcesDuSujet(enDonnees).filter((s) => !sources.some((x) => x.adresse === s.adresse))] : sources} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
