/** Les prix officiels : leur liste à plat, et le calcul des factures d'eau et d'électricité. */
import { INSECABLE } from '../contenu/format';
import type { CompteurElectrique, PreuvePrix, PrixOfficiels, TrancheEau } from '../data/types';
import { nombre } from './outils';

export interface Prix {
  id: string;
  groupe: keyof PrixOfficiels;
  nom: string;
  montant: number;
  unite: string;
  mots: string;
  preuve: PreuvePrix;
}

/** « De 19 à 90 m³ » */
export function nomTranche(tranches: readonly TrancheEau[], i: number): string {
  const debut = i ? tranches[i - 1]!.jusqua! + 1 : 0;
  const fin = tranches[i]!.jusqua;
  return fin === null ? `Plus de ${debut - 1}${INSECABLE}m³` : `De ${debut} à ${fin}${INSECABLE}m³`;
}

export const seuil = (c: CompteurElectrique) => Math.round(c.seuil * (c.seuil_par_kva ? c.kva : 1));

export function listePrix({ carburant, gaz, smig, electricite, eau }: PrixOfficiels): Prix[] {
  return [
    ...carburant.produits.map((p): Prix => ({ id: p.id, groupe: 'carburant', nom: p.nom, montant: p.montant, unite: 'le litre', mots: `carburant ${p.mots}`, preuve: carburant })),
    ...gaz.bouteilles.map((b): Prix => ({ id: b.id, groupe: 'gaz', nom: `Bouteille de gaz de ${nombre(b.kilos, 1)}${INSECABLE}kg`, montant: b.montant, unite: 'la recharge', mots: `butane b${Math.floor(b.kilos)}`, preuve: gaz })),
    { id: 'smig', groupe: 'smig', nom: 'SMIG', montant: smig.montant, unite: 'par mois', mots: 'smic salaire minimum paie', preuve: smig },
    ...electricite.compteurs.flatMap((c): Prix[] => [
      { id: `${c.id}-1`, groupe: 'electricite', nom: `Électricité, ${c.nom.toLowerCase()}, jusqu'à ${seuil(c)}${INSECABLE}kWh`, montant: c.premiere, unite: 'le kilowattheure', mots: 'courant cie facture', preuve: electricite },
      { id: `${c.id}-2`, groupe: 'electricite', nom: `Électricité, ${c.nom.toLowerCase()}, au-delà de ${seuil(c)}${INSECABLE}kWh`, montant: c.ensuite, unite: 'le kilowattheure', mots: 'courant cie facture', preuve: electricite },
    ]),
    ...eau.tranches.map((t, i): Prix => ({ id: t.id, groupe: 'eau', nom: `Eau, ${nomTranche(eau.tranches, i).toLowerCase()}`, montant: t.montant, unite: 'le mètre cube, sans assainissement', mots: 'sodeci facture', preuve: eau })),
  ];
}

/** Facture de 2 mois, taxes comprises. */
export function factureElectricite(c: CompteurElectrique, kwh: number, ordures: number) {
  const premiers = Math.min(kwh, seuil(c));
  const energie = premiers * c.premiere + (kwh - premiers) * c.ensuite;
  const prime = c.prime * (c.prime_par_kva ? c.kva : 1);
  const taxes = c.taxes.fixe + kwh * (c.taxes.par_kwh + ordures);
  return { energie, prime, taxes, total: energie + prime + taxes };
}

/** Facture de 3 mois. `assainissement` est null si une tranche n'a pas de prix connu. */
export function factureEau({ minimum, tranches }: PrixOfficiels['eau'], m3: number) {
  let eau = 0;
  let assainissement: number | null = 0;
  let debut = 0;
  for (const t of tranches) {
    const dedans = Math.max(0, Math.min(Math.max(m3, minimum), t.jusqua ?? Infinity) - debut);
    debut = t.jusqua ?? Infinity;
    if (!dedans) break;
    eau += dedans * t.montant;
    assainissement = assainissement === null || t.avec_assainissement === null ? null : assainissement + dedans * (t.avec_assainissement - t.montant);
  }
  return { eau, assainissement };
}

/** Les prix du mois se périment : il faut le dire au lieu de les laisser passer pour actuels. */
export const perime = (preuve: PreuvePrix, aujourdhui: string) => preuve.fin !== null && preuve.fin < aujourdhui;

export const mois = (date: string) => new Date(date).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
