import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { estRond, type CommuneCarte, type Lieux } from '../../carte/abidjan';
import { Carte, communeDe, type Cible } from '../../carte/Carte';
import type { Decor } from '../../carte/decor';
import type { CarteAbidjan } from '../../data/types';
import type { Liste } from '../../domaines/types';
import abidjan from './Abidjan.module.css';
import styles from './Commune.module.css';
import { FicheQuartier, FicheService, trouver } from './Fiches';
import { familleDe, Menu, Noms, typesDe } from './Panneau';

interface PlanProps {
  carte: CarteAbidjan;
  donnees: Lieux;
  commune: CommuneCarte;
  listes: readonly Liste[];
  decor: Decor;
  /** Sous la liste des quartiers : ceux que la carte ne place pas encore. */
  reste: string | null;
  /** La page d'une commune, d'après son nom. */
  chemin: (commune: string) => string;
}

/** La carte d'une commune ou d'une ville, et à côté ses lieux famille par famille. */
export function Plan({ carte, donnees, commune, listes, decor, reste, chemin }: PlanProps) {
  const { communes, services } = donnees;
  const seule = communes.length === 1;
  const { hash, key } = useLocation();
  const aller = useNavigate();
  const haut = useRef<HTMLElement>(null);
  /** Vrai quand la demande vient de la carte : elle ne bouge pas, et la page non plus. */
  const surCarte = useRef(false);
  const [voyage, setVoyage] = useState(1);
  /** La liste ouverte. Ses points sont aussi sur la carte. */
  const [famille, setFamille] = useState<string | null>(null);
  const points = useMemo(() => {
    const types = typesDe(famille);
    return services.filter((s) => estRond(s) && types.includes(s.type));
  }, [services, famille]);
  const liste = listes.find((l) => l.id === famille && l.lignes.length > 0);

  // Le lieu choisi est dans l'adresse : on peut l'envoyer.
  const id = decodeURIComponent(hash.slice(1));
  const lieu = useMemo(() => trouver(donnees, id), [donnees, id]);
  const cible: Cible = useMemo(() => (lieu && lieu.sorte !== 'commune' ? lieu : { sorte: 'commune', commune }), [lieu, commune]);
  const ailleurs = lieu && communeDe(lieu) !== commune.nom ? communeDe(lieu) : null;

  useEffect(() => {
    // Un lieu d'une autre commune s'ouvre sur la page de celle-ci.
    if (ailleurs) return void aller(`${chemin(ailleurs)}${lieu!.sorte === 'commune' ? '' : hash}`, { replace: true });
    if (cible.sorte === 'service') setFamille(familleDe(cible.service.type));
    if (cible.sorte === 'quartier') setFamille('quartiers');
    if (surCarte.current) {
      surCarte.current = false;
      return;
    }
    if (lieu) haut.current?.scrollIntoView({ block: 'nearest' });
    else if (id) return document.getElementById(id)?.scrollIntoView();
    setVoyage((v) => v + 1);
    // `key` change à chaque clic, même sur la même adresse.
  }, [key, commune]);

  const choisir = (c: Cible | null) => {
    if (c && communeDe(c) !== commune.nom) return void aller(`${chemin(communeDe(c))}${c.sorte === 'service' ? `#${c.service.id}` : ''}`);
    surCarte.current = true;
    const suite = c?.sorte === 'quartier' ? `#${c.quartier.id}` : c?.sorte === 'service' ? `#${c.service.id}` : '';
    void aller({ hash: suite, search: window.location.search }, { replace: true, preventScrollReset: true });
  };

  return (
    <section ref={haut} className={styles.plan} aria-label="Carte et lieux">
      <Carte carte={carte} communes={communes} cible={cible} points={points} mesure={null} decor={decor} ouverts={typesDe(famille)} onChoisir={choisir} voyage={voyage} />
      <div className={styles.panneau}>
        {cible.sorte !== 'commune' ? (
          <>
            <button type="button" className={styles.retour} onClick={() => choisir(null)}>
              Reviens à la liste
            </button>
            <div className={`${abidjan.fiche} ${styles.lieu}`} aria-live="polite">
              {cible.sorte === 'quartier' ? <FicheQuartier q={cible.quartier} seule={seule} /> : <FicheService s={cible.service} date={carte.date} seule={seule} />}
            </div>
          </>
        ) : liste ? (
          <>
            <button type="button" className={styles.retour} onClick={() => setFamille(null)}>
              Reviens au choix
            </button>
            <Noms key={`${commune.id} ${liste.id}`} liste={liste} reste={reste} />
          </>
        ) : (
          <Menu listes={listes} onChoisir={setFamille} />
        )}
      </div>
    </section>
  );
}
