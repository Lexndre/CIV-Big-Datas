import { useEffect, useRef, useState } from 'react';
import { PRODUIT } from '../../contenu/chez-toi';
import { formater, INSECABLE } from '../../contenu/format';
import { nombre } from '../../domaines/outils';
import { Lien } from '../../ui/Lien';
import { Marque } from '../../ui/Marque';
import styles from './EtToi.module.css';
import { useEnVeille } from './visibilite';

const PAS = 200;
/** On arrondit : les derniers chiffres défileraient trop vite pour vouloir dire quelque chose. */
const arrondi = (secondes: number) => `${formater(Math.round((secondes * PRODUIT.parSeconde) / 1e5) * 1e5)}${INSECABLE}F`;

/** Ce que le pays produit pendant la visite. Pause l'arrête, et il se tait hors de l'écran. */
export function Compteur({ enPause }: { enPause: boolean }) {
  const bande = useRef<HTMLElement>(null);
  const enVeille = useEnVeille(bande);
  const [arrivee] = useState(() => Date.now());
  const [secondes, setSecondes] = useState(0);
  const [fixe] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    if (enPause || enVeille || fixe) return;
    const avancer = () => setSecondes((Date.now() - arrivee) / 1000);
    avancer();
    const tic = setInterval(avancer, PAS);
    return () => clearInterval(tic);
  }, [enPause, enVeille, fixe, arrivee]);
  return (
    <aside ref={bande} className={styles.compteur}>
      <p>{fixe ? 'En une minute, le pays produit' : 'Depuis que tu as ouvert cette page, le pays a produit'}</p>
      <strong>{arrondi(fixe ? 60 : secondes)}</strong>
      <small>
        <Marque />
        Environ {nombre(PRODUIT.parSeconde / 1e6, 1)} million{INSECABLE}F par seconde. À partir de{INSECABLE}: {PRODUIT.source}, {PRODUIT.annee}. <Lien vers={PRODUIT.lien}>Lance le chrono</Lien>
      </small>
    </aside>
  );
}
