import { useRef, type MouseEvent } from 'react';
import { Link } from 'react-router';
import { HEROS } from '../../contenu/accueil';
import { BIENTOT_A_BORD, PRETES, ancreFamille } from '../../contenu/chargement';
import { formater } from '../../contenu/format';
import type { IdFamille } from '../../domaines/registre';
import { Gbaka } from '../../scene/Gbaka';
import { Fond, PremierPlan } from '../../scene/Rue';
import { Bouton } from '../../ui/Bouton';
import { Legende } from '../../ui/Legende';
import styles from './Heros.module.css';
import { useEnVeille } from './visibilite';

/** Couleur de la carte, et départ quand sa caisse vient de tomber. */
const REGLAGES: Partial<Record<IdFamille, { couleur: string; depart: number }>> = {
  'sante-ecole': { couleur: '#1c4d92', depart: 1.8 },
  'argent-courses': { couleur: '#7a4a00', depart: 2.3 },
  'maison-trajets': { couleur: '#1b6f80', depart: 2.6 },
  'travail-economie': { couleur: '#8a4b1c', depart: 2.8 },
  'habitants-etat': { couleur: '#6d3a83', depart: 2.9 },
};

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
        <div data-legendes="" className={styles.legendes}>
          {PRETES.map((f) => (
            <Legende key={f.id} id={ancreFamille(f.id)} titre={f.nom} couleur={REGLAGES[f.id]?.couleur} depart={REGLAGES[f.id]?.depart ?? 2.8}>
              {f.nombre !== null && (
                <p className={styles.total}>
                  {formater(f.nombre)} {HEROS.lieux}
                </p>
              )}
              <ul className={styles.sujets}>
                {f.sujets.map((s) => (
                  <li key={s.chemin} className={s.nombre === null ? styles.sansNombre : undefined}>
                    <Link to={s.chemin}>
                      <span>{s.nom}</span> {s.nombre !== null && <b>{formater(s.nombre)}</b>}
                    </Link>
                  </li>
                ))}
              </ul>
            </Legende>
          ))}
          {BIENTOT_A_BORD.length > 0 && (
            <Legende titre={HEROS.bientot} depart={3.5}>
              <p className={styles.bientot}>{BIENTOT_A_BORD.map((f) => f.nom).join(', ')}</p>
            </Legende>
          )}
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
