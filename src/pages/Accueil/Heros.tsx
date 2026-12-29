import { useRef, type MouseEvent } from 'react';
import { HEROS } from '../../contenu/accueil';
import { Gbaka } from '../../scene/Gbaka';
import { Fond, PremierPlan } from '../../scene/Rue';
import { Bouton } from '../../ui/Bouton';
import styles from './Heros.module.css';
import { useEnVeille } from './visibilite';

/** Descend en douceur jusqu'aux blocs. Une navigation au clavier garde le saut du navigateur, qui déplace aussi le focus. */
const descendre = (e: MouseEvent) => {
  if (e.detail === 0 || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const doux = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.getElementById('chez-toi')?.scrollIntoView({ behavior: doux ? 'smooth' : 'auto' });
};

interface HerosProps {
  enPause: boolean;
  onPause: () => void;
  onRejouer: () => void;
}

export function Heros({ enPause, onPause, onRejouer }: HerosProps) {
  const section = useRef<HTMLElement>(null);
  const enVeille = useEnVeille(section);
  return (
    <section ref={section} className={`${styles.section} ${enVeille ? 'enveille' : ''}`}>
      <div className={styles.colonnes}>
        <div className={styles.accroche}>
          <h1 className={styles.titre}>{HEROS.titre}</h1>
          <p className={styles.texte}>{HEROS.texte}</p>
          <Bouton vers="#chez-toi" onClick={descendre}>{HEROS.bouton}</Bouton>
        </div>
        <div className={styles.scene}>
          <div aria-hidden="true">
            <Fond />
          </div>
          <div className={styles.gbaka}>
            <Gbaka />
          </div>
          <div aria-hidden="true" className={styles.premierPlan}>
            <PremierPlan />
          </div>
        </div>
      </div>
      <div className={styles.commandes}>
        <button type="button" className={styles.commande} onClick={onRejouer}>
          {HEROS.rejouer}
        </button>
        <button type="button" className={styles.commande} onClick={onPause}>
          {enPause ? HEROS.reprendre : HEROS.pause}
        </button>
      </div>
    </section>
  );
}
