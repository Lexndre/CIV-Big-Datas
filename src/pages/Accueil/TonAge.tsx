import { useState, type CSSProperties } from 'react';
import { garderChoix, lireChoix } from '../../app/memoire';
import { AGES, AGE_DE_DEPART, AGE_MAX, AGE_MIN, CHEZ_TOI, phraseDeLAge, plusJeunes } from '../../contenu/chez-toi';
import { INSECABLE } from '../../contenu/format';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Lien } from '../../ui/Lien';
import { Provenance } from '../../ui/Provenance';
import styles from './EtToi.module.css';
import { Gens } from './Gens';

const CLE = 'statsci-age';
const borner = (n: number) => Math.min(AGE_MAX, Math.max(AGE_MIN, Math.round(n)));

/** La place du visiteur parmi les habitants, selon son âge. */
export function TonAge() {
  const [age, setAge] = useState(() => borner(Number(lireChoix(CLE)) || AGE_DE_DEPART));
  const changer = (n: number) => {
    setAge(borner(n));
    garderChoix(CLE, String(borner(n)));
  };
  const jeunes = Math.round(plusJeunes(age));
  return (
    <Bloc3D fond="#0f7a4c" encre="#ffffff" flex="999 1 560px" rang={0} titre={CHEZ_TOI.age}>
      <div className={styles.age}>
        <button type="button" aria-label="Un an de moins" disabled={age === AGE_MIN} onClick={() => changer(age - 1)}>
          −
        </button>
        <b>
          {age}
          {INSECABLE}ans
        </b>
        <button type="button" aria-label="Un an de plus" disabled={age === AGE_MAX} onClick={() => changer(age + 1)}>
          +
        </button>
        <input
          type="range"
          aria-label="Ton âge"
          aria-valuetext={`${age} ans`}
          min={AGE_MIN}
          max={AGE_MAX}
          value={age}
          style={{ '--part': `${((age - AGE_MIN) / (AGE_MAX - AGE_MIN)) * 100}%` } as CSSProperties}
          onChange={(e) => changer(Number(e.target.value))}
        />
      </div>
      <div className={styles.verdict} aria-live="polite" aria-atomic="true">
        <GrosChiffre taille={104}>{String(jeunes)}</GrosChiffre>
        <p>habitants sur 100 sont plus jeunes que toi. {phraseDeLAge(age)}</p>
      </div>
      <Gens nombre={jeunes} allume="#f5b32a" eteint="#3a9a70" />
      <div className={`${styles.pied} ${styles.enLigne}`}>
        <Provenance source={`Calcul : ${AGES.source}`} date={AGES.date} className={styles.preuve} />
        <Lien vers={AGES.lien} className={styles.lien}>
          Tous les habitants, âge par âge
        </Lien>
      </div>
    </Bloc3D>
  );
}
