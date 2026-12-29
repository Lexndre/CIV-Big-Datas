import { useState, type ReactNode } from 'react';
import { useLocation } from 'react-router';
import { Choix } from './Culture/Faits';
import prix from './Prix/Prix.module.css';
import styles from './Vues.module.css';

interface Vue {
  /** Le nom d'ancre du bloc : un lien vers lui ouvre la bonne vue. */
  id: string;
  nom: string;
  contenu: ReactNode;
}

/** Deux ou trois façons de regarder la même chose, à la même place. */
export function Vues({ nom, vues }: { nom: string; vues: readonly Vue[] }) {
  const { hash, key } = useLocation();
  const demandee = vues.find((v) => `#${v.id}` === hash)?.id;
  const [choisie, choisir] = useState(demandee ?? vues[0]!.id);
  const [visite, setVisite] = useState(key);
  // Un nouveau lien, même vers la même page, passe avant le dernier bouton touché.
  if (visite !== key) {
    setVisite(key);
    if (demandee) choisir(demandee);
  }
  return (
    <div className={styles.vues}>
      <Choix nom={nom} options={vues} choisi={choisie} choisir={choisir} clair />
      <div className={prix.caisses}>{vues.find((v) => v.id === choisie)!.contenu}</div>
    </div>
  );
}
