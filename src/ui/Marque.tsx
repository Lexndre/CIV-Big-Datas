import styles from './Marque.module.css';

const NOMS = { calcul: 'Notre calcul', releve: 'Notre relevé' } as const;

/** À côté d'un chiffre que nous avons fabriqué. Trait coupé : calculé. Trait plein et point : demandé sur place. */
export const Marque = ({ sorte = 'calcul' }: { sorte?: keyof typeof NOMS }) => <b className={`${styles.marque} ${styles[sorte]}`}>{NOMS[sorte]}</b>;
