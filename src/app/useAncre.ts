import { useEffect } from 'react';
import { useLocation } from 'react-router';

/** Va à l'endroit nommé dans l'adresse (#…), une fois la page chargée. Une explication repliée s'ouvre d'elle-même. */
export function useAncre() {
  const { hash, key } = useLocation();
  useEffect(() => {
    const cible = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    const repli = cible?.closest('details') ?? cible?.querySelector<HTMLDetailsElement>(':scope > details');
    if (repli) repli.open = true;
    cible?.scrollIntoView();
    // `key` change à chaque clic, même vers la même ancre.
  }, [hash, key]);
}
