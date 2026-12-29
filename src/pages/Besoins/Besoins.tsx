import { Link } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { NOM_SITE } from '../../contenu/accueil';
import { BESOINS, TU_CHERCHES, familleDuBesoin, pagesDuBesoin } from '../../contenu/besoins';
import type { IdFamille } from '../../domaines/registre';
import { Bloc3D } from '../../ui/Bloc3D';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import communs from '../pratique.module.css';
import styles from './Besoins.module.css';

/** La couleur de la caisse de chaque famille, foncée si le texte est blanc. Contraste d'au moins 4,5:1. */
const COULEURS: Record<IdFamille, readonly [string, string]> = {
  'sante-ecole': ['#1f57a4', '#ffffff'],
  'argent-courses': ['#f5b32a', '#2b1a2e'],
  'maison-trajets': ['#176b7d', '#ffffff'],
  'travail-economie': ['#7a4a1c', '#ffffff'],
  'papiers-droits': ['#a8286a', '#ffffff'],
  'culture-sorties': ['#0f7a4c', '#ffffff'],
  'pays-habitants': ['#7a3f94', '#ffffff'],
};

export default function Besoins() {
  useAncre();
  return (
    <Cadre pleinEcran>
      <title>{`${TU_CHERCHES.titre} · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>{TU_CHERCHES.titre}</h1>
            <p>{TU_CHERCHES.texte}</p>
          </div>
          <div className={styles.grille}>
            {BESOINS.map((b, i) => {
              const [fond, encre] = COULEURS[familleDuBesoin(b)];
              return (
                <Bloc3D key={b.id} id={b.id} fond={fond} encre={encre} flex="initial" rang={i % 6} titre={b.phrase}>
                  <ul className={styles.pages}>
                    {pagesDuBesoin(b).map((p) => (
                      <li key={p.id}>
                        <Link to={p.chemin}>
                          <b>{p.nom}</b>
                          <span>{p.detail}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </Bloc3D>
              );
            })}
          </div>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
