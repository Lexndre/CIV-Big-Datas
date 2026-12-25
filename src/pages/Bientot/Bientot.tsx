import { Cadre } from '../../app/Cadre';
import { NOM_SITE } from '../../contenu/accueil';
import { BIENTOT } from '../../contenu/bientot';
import { Bouton } from '../../ui/Bouton';
import { Entete } from '../Accueil/Entete';
import styles from './Bientot.module.css';

/** Page d'attente des adresses qui n'existent pas encore. */
export default function Bientot() {
  return (
    <Cadre pleinEcran>
      <title>{`${BIENTOT.titre} · ${NOM_SITE}`}</title>
      <Entete />
      <main className={styles.contenu}>
        <h1 className={styles.titre}>{BIENTOT.titre}</h1>
        <p className={styles.phrase}>{BIENTOT.autre}</p>
        <Bouton vers="/">{BIENTOT.retour}</Bouton>
      </main>
    </Cadre>
  );
}
