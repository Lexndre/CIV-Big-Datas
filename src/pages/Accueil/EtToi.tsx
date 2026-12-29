import { useRef, useState, type ReactNode } from 'react';
import { garderChoix, lireChoix } from '../../app/memoire';
import { CHEZ_TOI, SITUATIONS, SITUATION_DE_DEPART, type BlocDuMoment, type LigneDuMoment } from '../../contenu/chez-toi';
import { francs, enPart, nombre } from '../../domaines/outils';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Lien } from '../../ui/Lien';
import { Provenance } from '../../ui/Provenance';
import { Compteur } from './Compteur';
import styles from './EtToi.module.css';
import { Gens } from './Gens';
import { LeSavaisTu } from './LeSavaisTu';
import { TonAge } from './TonAge';
import { useDejaVu } from './visibilite';

/** Une rangée de blocs, qui tombent la première fois qu'on les voit. */
function Rangee({ children, annoncer }: { children: ReactNode; annoncer?: boolean }) {
  const blocs = useRef<HTMLDivElement>(null);
  const vu = useDejaVu(blocs);
  return (
    <div ref={blocs} className={`${styles.blocs} ${vu ? '' : 'attente'}`} aria-live={annoncer ? 'polite' : undefined}>
      {children}
    </div>
  );
}

const ecrire = (n: number, unite: 'F' | '%') => (unite === 'F' ? francs(n) : enPart(n));
const ecrireLigne = ({ de, a }: LigneDuMoment, unite: 'F' | '%') => (a === undefined ? ecrire(de, unite) : `${nombre(de)} à ${ecrire(a, unite)}`);

/** Une barre par ligne. Une fourchette commence à son plus bas. */
function Barres({ unite, liste }: NonNullable<BlocDuMoment['lignes']>) {
  const plus = Math.max(...liste.map((l) => l.a ?? l.de));
  return (
    <dl className={styles.barres}>
      {liste.map((l) => (
        <div key={l.nom}>
          <dt>{l.nom}</dt>
          <dd>{ecrireLigne(l, unite)}</dd>
          <dd aria-hidden="true" className={styles.trait}>
            <i style={l.a === undefined ? { width: `${(l.de / plus) * 100}%` } : { marginLeft: `${(l.de / plus) * 100}%`, width: `${((l.a - l.de) / plus) * 100}%` }} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Les couleurs suivent la place du bloc, pas son sujet. */
const HABITS = [
  { fond: '#f4e3bf', encre: '#2b1a2e', flex: '1.5 1 400px', taille: 62, allume: '#c43f18', eteint: '#d9c497' },
  { fond: '#f5b32a', encre: '#2b1a2e', flex: '1 1 270px', taille: 56, allume: '#c43f18', eteint: '#d9c497' },
  { fond: '#c43f18', encre: '#ffffff', flex: '1 1 270px', taille: 50, allume: '#f5b32a', eteint: '#e08a6f' },
] as const;

function Bloc({ bloc: b, rang }: { bloc: BlocDuMoment; rang: 0 | 1 | 2 }) {
  const { fond, encre, flex, taille, allume, eteint } = HABITS[rang];
  const { valeur, unite } = b.chiffre;
  return (
    <Bloc3D fond={fond} encre={encre} flex={flex} rang={rang} titre={b.titre}>
      {b.avant && <p className={styles.avant}>{b.avant}</p>}
      <GrosChiffre taille={taille}>{unite === 'sur 100' ? nombre(valeur) : ecrire(valeur, unite)}</GrosChiffre>
      <p className={styles.apres}>{b.apres}</p>
      {b.gens && <Gens nombre={Math.round(valeur)} allume={allume} eteint={eteint} />}
      {b.lignes && <Barres {...b.lignes} />}
      <div className={styles.pied}>
        <Provenance source={b.calcul ? `Calcul : ${b.source}` : b.source} date={b.date} className={styles.preuve} />
        <Lien vers={b.lien.vers} className={styles.lien}>
          {b.lien.nom}
        </Lien>
      </div>
    </Bloc3D>
  );
}

const CLE = 'statsci-situation';

/** Trois chiffres selon ce que le visiteur fait en ce moment. */
function Situations() {
  const [id, setId] = useState(() => lireChoix(CLE) ?? SITUATION_DE_DEPART);
  const situation = SITUATIONS.find((s) => s.id === id) ?? SITUATIONS.find((s) => s.id === SITUATION_DE_DEPART)!;
  return (
    <>
      <h3 className={styles.sousTitre} id="en-ce-moment">
        {CHEZ_TOI.situation}
      </h3>
      <div className={styles.puces} role="group" aria-labelledby="en-ce-moment">
        {SITUATIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={s === situation}
            onClick={() => {
              setId(s.id);
              garderChoix(CLE, s.id);
            }}
          >
            {s.nom}
          </button>
        ))}
      </div>
      <Rangee annoncer>
        {situation.blocs.map((b, i) => (
          <Bloc key={`${situation.id}-${i}`} bloc={b} rang={i as 0 | 1 | 2} />
        ))}
      </Rangee>
    </>
  );
}

/** Sous « Ouvre les caisses » : le pays, vu depuis la vie du visiteur. */
export const EtToi = ({ enPause }: { enPause: boolean }) => (
  <section id="chez-toi" className={styles.section}>
    <div className={styles.contenu}>
      <h2 className={styles.titre}>{CHEZ_TOI.titre}</h2>
      <Rangee>
        <TonAge />
        <LeSavaisTu />
      </Rangee>
      <Situations />
      <Compteur enPause={enPause} />
    </div>
  </section>
);
