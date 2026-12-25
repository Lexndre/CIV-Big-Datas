import { use } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { NOM_SITE } from '../../contenu/accueil';
import { ouvrirDomaine } from '../../domaines/contenus';
import { CHEMIN_DONNEES, type EntreeDomaine } from '../../domaines/registre';
import { SOL } from '../../scene/dimensions';
import { Trottoir } from '../../scene/decor/Trottoir';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Listes } from '../../ui/Listes';
import { PetitesDonnees } from '../../ui/PetitesDonnees';
import { Provenance } from '../../ui/Provenance';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import styles from './Domaine.module.css';
import { Figure } from './Figure';

/** La page d'un domaine : les statistiques, les petites données, puis les listes. */
export default function Domaine({ entree }: { entree: EntreeDomaine }) {
  const { definition, contenu } = use(ouvrirDomaine(entree));
  const [demande] = useSearchParams();
  useAncre();
  return (
    <Cadre pleinEcran>
      <title>{`${entree.nom} · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={styles.ouverture}>
          <div className={styles.accroche}>
            <h1>{definition.question}</h1>
            <p>{definition.accroche}</p>
            <nav aria-label="Dans cette page">
              <a href="#statistiques">Statistiques</a>
              <a href="#petites-donnees">Petites données</a>
              <a href="#details">Listes</a>
              <a href="#methode">Méthode et sources</a>
            </nav>
          </div>
          <svg className={styles.rue} viewBox={`0 ${SOL - 220} 480 ${220 + 45}`} aria-hidden="true">
            <Trottoir />
            {definition.illustration}
          </svg>
        </div>

        <div className={styles.fond}>
          <section id="statistiques" className={styles.section}>
            <h2>L'essentiel</h2>
            <div className={styles.blocs}>
              {contenu.chiffres.map((f, i) => (
                <Bloc3D key={f.id} id={f.id} fond={entree.fond} encre={entree.encre} flex="1 1 230px" rang={i}>
                  <GrosChiffre taille={62}>{f.valeur}</GrosChiffre>
                  <p className={styles.texteBloc}>{f.texte}</p>
                  <Provenance {...f} className={styles.sourceBloc} />
                </Bloc3D>
              ))}
            </div>
            <h2>Les statistiques</h2>
            <div className={styles.figures}>
              {contenu.statistiques.map((s) => (
                <Figure key={s.id} s={s} />
              ))}
            </div>
          </section>

          <section id="petites-donnees" className={styles.section}>
            <h2>Les petites données</h2>
            <p className={styles.intro}>
              Insignifiantes, peut-être. <Link to={CHEMIN_DONNEES}>Fouille dans toutes les données du site</Link>
            </p>
            <PetitesDonnees faits={contenu.petites} />
          </section>

          <section id="details" className={styles.section}>
            <h2>Les listes</h2>
            <Listes key={demande.toString()} listes={contenu.listes} ouverte={demande.get('liste')} depart={demande.get('cherche')} />
          </section>

          <section id="methode" className={`${styles.section} ${styles.methode}`}>
            <h2>Méthode et sources</h2>
            {definition.methode.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <ul>
              {definition.sources.map((s) => (
                <li key={s.nom + s.quoi}>
                  <a href={s.adresse} rel="noreferrer">
                    {s.nom}
                  </a>
                  {'\u00a0'}: {s.quoi}
                </li>
              ))}
            </ul>
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
