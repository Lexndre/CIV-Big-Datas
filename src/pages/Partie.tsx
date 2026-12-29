import type { ReactNode } from 'react';
import population from './Population/Population.module.css';
import prix from './Prix/Prix.module.css';

/** Des blocs côte à côte. */
export const Rangee = ({ children, className }: { children: ReactNode; className?: string }) => <div className={[prix.caisses, className].filter(Boolean).join(' ')}>{children}</div>;

/** Une partie de la page, avec son titre et son ancre. */
export const Partie = ({ id, titre, children, className }: { id?: string; titre: string; children: ReactNode; className?: string }) => (
  <section id={id} className={[population.evolution, className].filter(Boolean).join(' ')}>
    <h2>{titre}</h2>
    {children}
  </section>
);
