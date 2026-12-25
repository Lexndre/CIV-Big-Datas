import { LIENS } from '../../config';
import { CONTRIBUER } from '../../contenu/accueil';
import { Bouton } from '../../ui/Bouton';
import { Lien } from '../../ui/Lien';
import styles from './Contribuer.module.css';

export const Contribuer = () => (
  <section className={styles.section}>
    <div className={styles.contenu}>
      <h2 className={styles.titre}>{CONTRIBUER.titre}</h2>
      <div className={styles.actions}>
        <Bouton vers={LIENS.ajouterDonnee}>{CONTRIBUER.ajouter}</Bouton>
        <Lien vers={LIENS.codeSource} className={styles.code}>
          {CONTRIBUER.code}
        </Lien>
      </div>
    </div>
  </section>
);
