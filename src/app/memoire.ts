/** De petits choix gardés dans l'appareil. Rien ne part ailleurs. */
export function lireChoix(cle: string): string | null {
  try {
    return localStorage.getItem(cle);
  } catch {
    return null;
  }
}

/** Sans effet si l'appareil refuse : la page marche quand même. */
export function garderChoix(cle: string, valeur: string): void {
  try {
    localStorage.setItem(cle, valeur);
  } catch {
    // Navigation privée, ou plus de place.
  }
}

export function oublierChoix(cle: string): void {
  try {
    localStorage.removeItem(cle);
  } catch {
    // Rien n'avait été gardé.
  }
}
