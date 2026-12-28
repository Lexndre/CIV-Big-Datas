import { useId, type ReactNode } from 'react';
import styles from './Fiche.module.css';

interface CaseProps {
  nom: string;
  aide?: ReactNode;
  erreur?: string;
  large?: boolean;
  children: (attributs: { id: string; 'aria-invalid': boolean; 'aria-describedby': string }) => ReactNode;
}

/** Une case de fiche : son nom, sa saisie, et une aide qui devient l'erreur à corriger. */
export function Case({ nom, aide, erreur, large, children }: CaseProps) {
  const id = useId();
  return (
    <div className={large ? `${styles.case} ${styles.large}` : styles.case}>
      <label htmlFor={id}>{nom}</label>
      {children({ id, 'aria-invalid': Boolean(erreur), 'aria-describedby': `${id}-aide` })}
      <small id={`${id}-aide`} className={erreur ? styles.erreur : undefined}>
        {erreur ?? aide}
      </small>
    </div>
  );
}
