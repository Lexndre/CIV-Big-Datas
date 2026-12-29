import { useDeferredValue, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router';
import { couleur } from '../carte/couleurs';
import { BESOINS, lienDuBesoin, TU_CHERCHES } from '../contenu/besoins';
import { INSECABLE } from '../contenu/format';
import { nombre } from '../domaines/outils';
import styles from './Dialogue.module.css';
import { autreEcriture, CHARGEMENTS, chercherPartout, type Matiere } from './moteur';

interface DialogueProps {
  onFermer: () => void;
  /** Un résultat est choisi : la page change. */
  onChoisir: () => void;
}

/** Un seul champ pour tout le site. Les résultats arrivent à mesure que les données se chargent. */
export default function Dialogue({ onFermer, onChoisir }: DialogueProps) {
  const boite = useRef<HTMLDialogElement>(null);
  const champ = useId();
  const [demande, setDemande] = useState('');
  const [matiere, setMatiere] = useState<Matiere>({});
  const [finis, setFinis] = useState(0);
  const [manque, setManque] = useState(false);

  useEffect(() => {
    if (!boite.current?.open) boite.current?.showModal();
  }, []);

  useEffect(() => {
    let present = true;
    for (const charger of CHARGEMENTS)
      charger()
        .then((m) => present && setMatiere((avant) => ({ ...avant, ...m })))
        .catch(() => present && setManque(true))
        .finally(() => present && setFinis((n) => n + 1));
    return () => {
      present = false;
    };
  }, []);

  const cherche = useDeferredValue(demande.trim().length > 1 ? demande : '');
  const { groupes, corrigee } = useMemo(() => {
    const trouves = chercherPartout(matiere, cherche);
    if (trouves.length || !cherche) return { groupes: trouves, corrigee: null };
    const autre = autreEcriture(cherche);
    const mieux = autre ? chercherPartout(matiere, autre) : [];
    return { groupes: mieux, corrigee: mieux.length ? autre : null };
  }, [matiere, cherche]);
  const total = groupes.reduce((n, g) => n + g.total, 0);
  const enCours = finis < CHARGEMENTS.length;

  const fermer = () => boite.current?.close();
  const choisir = () => {
    fermer();
    onChoisir();
  };

  /** Les flèches passent d'un résultat à l'autre. Entrée, dans le champ, ouvre le premier. */
  const clavier = (e: KeyboardEvent) => {
    const liens = [...boite.current!.querySelectorAll<HTMLElement>('input, [data-resultat]')];
    const ici = liens.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      liens[Math.max(0, Math.min(liens.length - 1, ici + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus();
    }
    if (e.key === 'Enter' && ici === 0) {
      e.preventDefault();
      liens[1]?.click();
    }
  };

  return (
    <dialog ref={boite} className={styles.boite} aria-label="Cherche dans tout le site" onClose={onFermer} onClick={(e) => e.target === e.currentTarget && fermer()} onKeyDown={clavier}>
      <div className={styles.dedans}>
        <div className={styles.tete}>
          <label htmlFor={champ}>Que cherches-tu{INSECABLE}?</label>
          <input id={champ} type="search" autoComplete="off" placeholder="loyer, palu, permis" value={demande} onChange={(e) => setDemande(e.target.value)} />
          <button type="button" onClick={fermer}>
            Ferme
          </button>
        </div>
        <p className={styles.etat} aria-live="polite">
          {!cherche
            ? 'Écris comme tu parles : un sujet, un lieu, un prix, un papier.'
            : total
              ? `${corrigee ? `Rien pour ce mot. Voici «${INSECABLE}${corrigee}${INSECABLE}» : ` : ''}${nombre(total)} résultat${total > 1 ? 's' : ''}${enCours ? ', je cherche encore…' : ''}`
              : enCours
                ? 'Je cherche…'
                : `Rien trouvé. Essaie un autre mot, ou dis ce que tu cherches${INSECABLE}:`}
          {manque && " Une partie des données ne s'est pas chargée. Vérifie ta connexion."}
        </p>
        {/* Avant de taper, ou quand on ne trouve rien : jamais une page vide. */}
        {!total && (!cherche || !enCours) && (
          <section className={styles.besoins} aria-label={TU_CHERCHES.titre}>
            <h2>{TU_CHERCHES.titre}</h2>
            <ul>
              {BESOINS.map((b) => (
                <li key={b.id}>
                  <Link to={lienDuBesoin(b)} data-resultat="" onClick={choisir}>
                    {b.phrase}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        {groupes.map((g) => (
          <section key={g.nom} className={styles.groupe}>
            <h2>{g.nom}</h2>
            <ul>
              {g.resultats.map((r) => {
                const contenu = (
                  <>
                    <span>
                      <b>{r.nom}</b>
                      {r.detail && <small>{r.detail}</small>}
                    </span>
                    {r.commune && (
                      <em>
                        <i style={{ background: couleur(r.commune) }} />
                        {r.commune}
                      </em>
                    )}
                  </>
                );
                return (
                  <li key={r.cle}>
                    {r.lien ? (
                      <Link to={r.lien} data-resultat="" onClick={choisir}>
                        {contenu}
                      </Link>
                    ) : (
                      <div className={styles.annonce}>{contenu}</div>
                    )}
                  </li>
                );
              })}
            </ul>
            {g.total > g.resultats.length &&
              (g.suite ? (
                <Link to={g.suite} data-resultat="" className={styles.suite} onClick={choisir}>
                  Vois les {nombre(g.total)} résultats
                </Link>
              ) : (
                <p className={styles.reste}>Et {nombre(g.total - g.resultats.length)} de plus. Précise ta recherche.</p>
              ))}
          </section>
        ))}
      </div>
    </dialog>
  );
}
