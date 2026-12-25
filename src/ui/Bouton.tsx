import type { MouseEventHandler } from 'react';
import { Lien } from './Lien';
import styles from './Bouton.module.css';

export const Bouton = ({ vers, onClick, children }: { vers: string; onClick?: MouseEventHandler; children: string }) => (
  <Lien vers={vers} onClick={onClick} className={styles.bouton}>
    {children}
  </Lien>
);
