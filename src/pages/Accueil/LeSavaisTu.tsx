import { useState } from 'react';
import { garderChoix, lireChoix } from '../../app/memoire';
import { CHEZ_TOI } from '../../contenu/chez-toi';
import { INSECABLE } from '../../contenu/format';
import { QUESTIONS, rangDuJour } from '../../contenu/le-savais-tu';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Lien } from '../../ui/Lien';
import { Provenance } from '../../ui/Provenance';
import styles from './EtToi.module.css';

const CLE = 'statsci-reponse';
/** Au-delà de ce nombre de signes, une réponse s'écrit plus petit. */
const COURT = 6;

/** Une question par jour. La réponse donnée reste affichée jusqu'au lendemain. */
export function LeSavaisTu() {
  const [jour] = useState(() => new Date().toISOString().slice(0, 10));
  const q = QUESTIONS[rangDuJour(Date.parse(jour))]!;
  const bonne = q.choix[q.bonne];
  const [choisi, setChoisi] = useState<number | null>(() => {
    const [quand, rang] = lireChoix(CLE)?.split(' ') ?? [];
    return quand === jour && q.choix[Number(rang)] !== undefined ? Number(rang) : null;
  });
  const repondre = (rang: number) => {
    if (choisi !== null) return;
    setChoisi(rang);
    garderChoix(CLE, `${jour} ${rang}`);
  };
  return (
    <Bloc3D fond="#6d3a83" encre="#ffffff" flex="1 1 320px" rang={1} titre={CHEZ_TOI.question}>
      <p className={styles.avant} id="question-du-jour">
        {q.question}
      </p>
      <div className={`${styles.reponses} ${choisi === null ? '' : styles.repondu}`} role="group" aria-labelledby="question-du-jour">
        {q.choix.map((c, i) => (
          <button
            key={c}
            type="button"
            className={c.length > COURT ? styles.long : undefined}
            aria-pressed={i === choisi}
            aria-disabled={choisi !== null}
            data-bonne={(choisi !== null && i === q.bonne) || undefined}
            onClick={() => repondre(i)}
          >
            {c}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {choisi !== null && (
          <div className={styles.reponse}>
            <p>{choisi === q.bonne ? `Bien vu${INSECABLE}! C'est` : "Raté. C'était"}</p>
            <GrosChiffre taille={bonne.length > COURT ? 46 : 92}>{bonne}</GrosChiffre>
            <p>{q.suite}</p>
          </div>
        )}
      </div>
      <div className={styles.pied}>
        {choisi === null ? (
          <p className={styles.preuve}>{CHEZ_TOI.demain}</p>
        ) : (
          <>
            <Provenance source={q.source} date={q.date} className={styles.preuve} />
            <Lien vers={q.lien} className={styles.lien}>
              Vois ce chiffre sur sa page
            </Lien>
          </>
        )}
      </div>
    </Bloc3D>
  );
}
