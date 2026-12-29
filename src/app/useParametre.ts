import { useSearchParams } from 'react-router';

/** Un choix gardé dans l'adresse de la page, sans toucher aux autres : le lien se partage. */
export function useParametre(nom: string): [string | null, (valeur: string) => void] {
  const [params, setParams] = useSearchParams();
  const changer = (valeur: string) =>
    setParams(
      () => {
        // L'adresse, pas la dernière page dessinée : deux choix très rapprochés se perdraient.
        const avant = new URLSearchParams(window.location.search);
        avant.set(nom, valeur);
        return avant;
      },
      { replace: true, preventScrollReset: true },
    );
  return [params.get(nom), changer];
}
