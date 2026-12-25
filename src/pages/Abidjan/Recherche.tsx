import { useState } from 'react';
import { chercherQuartier, type Abidjan, type Reponse } from '../../carte/abidjan';
import { couleur } from '../../carte/couleurs';
import { nombre } from '../../domaines/outils';
import styles from './Recherche.module.css';

const MAX = 8;

/** « À quelle commune appartient ce quartier ? » */
export function Recherche({ donnees, onApproche, onChoisir }: { donnees: Abidjan; onApproche: () => void; onChoisir: (r: Reponse) => void }) {
  const [demande, setDemande] = useState('');
  const reponses = chercherQuartier(donnees, demande);
  const reste = reponses.length - MAX;
  return (
    <search className={styles.recherche}>
      <label htmlFor="quartier">Quel quartier cherches-tu ?</label>
      <input id="quartier" type="search" autoComplete="off" placeholder="Angré, Biétri, Niangon" value={demande} onFocus={onApproche} onChange={(e) => setDemande(e.target.value)} />
      <div aria-live="polite">
        {demande.trim() && !reponses.length && <p>Aucun quartier de ce nom sur la carte. Essaie une autre orthographe.</p>}
        {reponses.length > 0 && (
          <ul>
            {reponses.slice(0, MAX).map((r) => (
              <li key={r.cle}>
                <button type="button" onClick={() => {
                    setDemande('');
                    onChoisir(r);
                  }}>
                  <span>
                    {r.nom}
                    {r.detail && <small>{r.detail}</small>}
                  </span>
                  <b>
                    <i style={{ background: couleur(r.commune) }} />
                    {r.commune}
                  </b>
                </button>
              </li>
            ))}
          </ul>
        )}
        {reste > 0 && <p>Et {nombre(reste)} de plus. Précise le nom.</p>}
      </div>
    </search>
  );
}
