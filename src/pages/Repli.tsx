import type { ReactNode } from 'react';
import styles from './Repli.module.css';

/** Une longue explication, qu'on ouvre d'un geste. Un lien vers un mot à l'intérieur l'ouvre tout seul : voir `useAncre`. */
export const Repli = ({ resume, children }: { resume: ReactNode; children: ReactNode }) => (
  <details className={styles.repli}>
    <summary>{resume}</summary>
    {children}
  </details>
);
