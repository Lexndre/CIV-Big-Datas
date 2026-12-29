import { use, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { INSECABLE } from '../../contenu/format';
import { NOM_SITE } from '../../contenu/accueil';
import { listeCatalogue, rassembler } from '../../domaines/catalogue';
import { nombre } from '../../domaines/outils';
import { ListeDetails } from '../../ui/ListeDetails';
import { Provenance } from '../../ui/Provenance';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import styles from './Donnees.module.css';

const preparer = () =>
  rassembler().then((donnees) => ({
    donnees,
    liste: listeCatalogue(donnees),
    petites: donnees.filter((d) => d.sorte === 'Petite donnée' || d.sorte === 'Notre calcul'),
  }));

let catalogue: ReturnType<typeof preparer> | null = null;
const lire = () => (catalogue ??= preparer());

/** Le catalogue : toutes les données du site, même les plus petites. */
export default function Donnees() {
  const { donnees, liste, petites } = use(lire());
  const [demande] = useSearchParams();
  useAncre();
  const [rang, setRang] = useState(0);
  const tiree = petites[rang % petites.length];
  // Un pas au hasard, jamais nul : on ne retombe pas sur la même.
  const autre = () => setRang((r) => (r + 1 + Math.floor(Math.random() * (petites.length - 1))) % petites.length);
  return (
    <Cadre pleinEcran>
      <title>{`Toutes les données · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={styles.ouverture}>
          <div className={styles.accroche}>
            <h1>Toutes les données, même les plus petites</h1>
            <p>
              {nombre(donnees.length)} données, chacune avec sa source. Tu en connais une qui manque{INSECABLE}? Ajoute-la. <Link to="/releves">Nos relevés, et leurs règles</Link>
            </p>
          </div>
          {tiree && (
            <div className={styles.tirage}>
              <div aria-live="polite">
                <strong>{tiree.valeur}</strong>
                <p>{tiree.texte}</p>
                <Provenance {...tiree} className={styles.source} />
              </div>
              <button type="button" onClick={autre}>
                Tires-en une autre
              </button>
            </div>
          )}
        </div>
        <div className={styles.fond}>
          <section id="catalogue" className={styles.section} aria-label="Catalogue">
            <ListeDetails key={demande.toString()} liste={liste} depart={demande.get('cherche') ?? ''} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
