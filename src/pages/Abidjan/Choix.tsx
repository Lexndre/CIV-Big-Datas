import { CHOIX, type Service } from '../../carte/abidjan';
import { Dessin } from '../../carte/Dessins';
import { INSECABLE } from '../../contenu/format';
import { nombre } from '../../domaines/outils';
import styles from './Choix.module.css';

interface ChoixProps {
  famille: Service['type'] | null;
  points: readonly Service[];
  commune: string | null;
  panne: boolean;
  onChoisir: (famille: Service['type'] | null) => void;
}

/** Une seule famille de points à la fois, pour que les quartiers restent lisibles. */
export function Choix({ famille, points, commune, panne, onChoisir }: ChoixProps) {
  const choisi = CHOIX.find((c) => c.type === famille);
  const ici = commune ? points.filter((p) => p.commune === commune).length : points.length;
  return (
    <div className={styles.choix}>
      <h2 id="points">Affiche aussi</h2>
      <div role="group" aria-labelledby="points" className={styles.boutons}>
        {CHOIX.map((c) => (
          <button key={c.type} type="button" aria-pressed={c.type === famille} onClick={() => onChoisir(c.type === famille ? null : c.type)}>
            <svg viewBox="-10 -18 20 20" aria-hidden="true">
              <Dessin nom={c.type} />
            </svg>
            {c.nom}
          </button>
        ))}
      </div>
      <p aria-live="polite">
        {choisi &&
          (points.length ? (
            <>
              {choisi.nom}, {commune ?? 'tout le district'}
              {INSECABLE}: {nombre(ici)}
            </>
          ) : panne ? (
            'Les points ne se chargent pas. Vérifie ta connexion, puis choisis à nouveau.'
          ) : (
            'Les points arrivent.'
          ))}
      </p>
    </div>
  );
}
