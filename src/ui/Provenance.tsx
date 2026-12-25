import { INSECABLE } from '../contenu/format';
import { jour, texteOu } from '../domaines/outils';
import type { Origine } from '../domaines/types';

/** « n.d. » finit déjà par un point. */
const phrase = (t: string) => (t.endsWith('.') ? t : `${t}.`);

/** Source et date d'un chiffre. */
export const Provenance = ({ source, date, className }: Origine & { className?: string }) => (
  <p className={className}>
    Source{INSECABLE}: {phrase(texteOu(source))} Date{INSECABLE}: {phrase(jour(date))}
  </p>
);
