import { changerChezToi, useChezToi } from '../app/useChezToi';
import styles from './CestChezToi.module.css';

/** Sur la fiche d'un lieu : en faire « chez toi », ou l'oublier. */
export function CestChezToi({ id }: { id: string }) {
  const choisi = useChezToi()?.id === id;
  return (
    <button type="button" className={styles.bouton} aria-pressed={choisi} title="Ton choix reste dans cet appareil" onClick={() => changerChezToi(choisi ? null : id)}>
      C'est chez moi
    </button>
  );
}
