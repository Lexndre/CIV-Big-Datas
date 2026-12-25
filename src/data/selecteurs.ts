import type { Donnees } from './types';

const somme = (valeurs: readonly (number | null)[]): number => valeurs.reduce<number>((t, v) => t + (v ?? 0), 0);

export const totalGuichets = ({ banques }: Donnees['banques']) => ({
  abidjan: somme(banques.map((b) => b.guichets_abidjan)),
  interieur: somme(banques.map((b) => b.guichets_interieur)),
});

/** Les communes sont celles du District d'Abidjan, les régions couvrent le reste du pays. */
export const totalPharmacies = ({ territoires }: Donnees['pharmacies']) => {
  const total = (type: string) => somme(territoires.filter((t) => t.type === type).map((t) => t.pharmacies));
  return { abidjan: total('Commune'), interieur: total('Région') };
};

export const totalMagasins = ({ enseignes }: Donnees['supermarches'], groupes?: readonly string[]) =>
  somme(enseignes.filter((e) => !groupes || groupes.includes(e.groupe)).map((e) => e.magasins));

export const anneeSante = ({ annees }: Donnees['sante'], annee: string) => annees.find((a) => a.annee === annee);
