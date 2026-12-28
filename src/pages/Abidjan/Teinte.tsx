import type { Commune } from '../../carte/abidjan';
import { MESURES, nomTranche, TEINTES, tranche, type Mesure } from '../../carte/teintes';
import { INSECABLE } from '../../contenu/format';
import { estUnCalcul, sansMarque } from '../../domaines/marques';
import { nombre } from '../../domaines/outils';
import { Marque } from '../../ui/Marque';
import styles from './Choix.module.css';

interface TeinteProps {
  mesure: Mesure | null;
  communes: readonly Commune[];
  source: string;
  onChoisir: (mesure: Mesure | null) => void;
}

/** Ce que disent les couleurs des communes. */
export function Teinte({ mesure, communes, source, onChoisir }: TeinteProps) {
  return (
    <div className={styles.choix}>
      <h2 id="teinte">Colorie les communes</h2>
      <div role="group" aria-labelledby="teinte" className={styles.boutons}>
        {[null, ...MESURES].map((m) => (
          <button key={m?.id ?? 'commune'} type="button" className={styles.simple} aria-pressed={m === mesure} onClick={() => onChoisir(m)}>
            {m?.nom ?? 'Une couleur chacune'}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {mesure && (
          <>
            <p>
              {mesure.nom}, en {mesure.unite}
              {INSECABLE}: {mesure.sens}.
            </p>
            <ul className={styles.tranches} aria-label={`Légende : ${mesure.nom.toLowerCase()}`}>
              {TEINTES.map((t, i) => (
                <li key={t}>
                  <i style={{ background: t }} />
                  <div>
                    <strong>{nomTranche(mesure, i)}</strong>
                    {communes
                      .filter((c) => tranche(mesure, c) === i)
                      .sort((a, b) => mesure.valeur(b) - mesure.valeur(a))
                      .map((c) => (
                        <span key={c.id}>
                          {c.nom} <span>{nombre(Math.round(mesure.valeur(c)))}</span>
                        </span>
                      ))}
                  </div>
                </li>
              ))}
            </ul>
            <p className={styles.source}>
              {mesure.note} {estUnCalcul(source) ? <Marque /> : `Source${INSECABLE}: `}
              {sansMarque(source)}.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
