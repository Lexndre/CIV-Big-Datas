import { useEffect } from 'react';
import { useLocation } from 'react-router';

/** Va à l'endroit nommé dans l'adresse (#…), une fois la page chargée. */
export function useAncre() {
  const { hash, key } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
      // `key` change à chaque clic, même vers la même ancre.
  }, [hash, key]);
}
