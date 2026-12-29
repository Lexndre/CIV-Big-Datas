import smig from './Calculs/Smig.module.css';

interface ChampProps {
  nom: string;
  unite: string;
  valeur: string;
  changer: (valeur: string) => void;
}

/** Une case où le visiteur écrit un nombre entier. */
export const Champ = ({ nom, unite, valeur, changer }: ChampProps) => (
  <label className={smig.champ}>
    <span>{nom}</span>
    <input type="text" inputMode="numeric" value={valeur} onChange={(e) => changer(e.target.value)} />
    <small>{unite}</small>
  </label>
);
