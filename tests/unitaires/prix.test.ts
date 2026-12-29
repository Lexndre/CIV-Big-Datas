import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import type { CompteurElectrique, PreuvePrix } from '../../src/data/types';
import { factureEau, factureElectricite, listePrix, perime } from '../../src/domaines/prix';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

it('chaque prix a un montant, une date et deux sites différents', async () => {
  const prix = await charger('prix-officiels');
  const liste = listePrix(prix);
  expect(new Set(liste.map((p) => p.id)).size).toBe(liste.length);
  for (const p of liste) expect(p.montant, p.id).toBeGreaterThan(0);
  for (const [nom, p] of Object.entries(prix) as [string, PreuvePrix][]) {
    expect(p.debut, nom).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(p.debut <= p.collecte_le, nom).toBe(true);
    expect(new Set(p.sources.map((s) => new URL(s.adresse).hostname)).size, nom).toBeGreaterThan(1);
  }
});

it('le prix du carburant affiché est le dernier de son historique', async () => {
  const { carburant, gaz } = await charger('prix-officiels');
  for (const p of carburant.produits) {
    expect(p.historique.at(-1)!.montant, p.id).toBe(p.montant);
    // Un seul en-tête sert aux trois lignes du tableau.
    expect(p.historique.map((h) => h.depuis)).toEqual(carburant.produits[0]!.historique.map((h) => h.depuis));
    expect(p.historique.map((h) => h.depuis)).toEqual(p.historique.map((h) => h.depuis).toSorted());
  }
  expect(perime(gaz, '2026-12-31')).toBe(false);
  expect(perime(gaz, '2027-01-01')).toBe(true);
});

// Grille de 2019 et exemples de facture publiés par l'ANARE-CI, le régulateur, qui arrondit ses lignes à 5 francs.
// Dans le second exemple, ses lignes font 34 070 F et son total 34 050 F.
it('le calcul de l’électricité retrouve les exemples du régulateur', () => {
  const social = { kva: 1.1, prime: 559, prime_par_kva: false, seuil: 80, seuil_par_kva: false, premiere: 28.84, ensuite: 59.19, taxes: { fixe: 100, par_kwh: 3 } } as CompteurElectrique;
  const general = { kva: 2.2, prime: 1470.94, prime_par_kva: true, seuil: 180, seuil_par_kva: true, premiere: 79.01, ensuite: 68.48, taxes: { fixe: 2100, par_kwh: 1.06 } } as CompteurElectrique;
  expect(Math.abs(factureElectricite(social, 156, 2.5).total - 8315)).toBeLessThan(25);
  expect(Math.abs(factureElectricite(general, 348, 2.5).total - 34050)).toBeLessThan(25);
});

it('le calcul de l’eau suit les tranches du décret', async () => {
  const { eau } = await charger('prix-officiels');
  // 2 115 F : le forfait des 9 premiers mètres cubes, écrit dans le décret.
  expect([factureEau(eau, 0).eau, factureEau(eau, 9).eau]).toEqual([2115, 2115]);
  expect(factureEau(eau, 18).eau).toBeCloseTo(18 * 235);
  expect(factureEau(eau, 100).eau).toBeCloseTo(18 * 235 + 72 * 367.3 + 10 * 586.8);
  expect(factureEau(eau, 301).assainissement).toBeNull();
});

it('la recherche mène au bon prix', async () => {
  const matiere = await CHARGEMENTS[0]!();
  // La page d'abord, les chiffres juste dessous.
  const premier = (q: string) => chercherPartout(matiere, q).find((g) => !['Sujets', 'Numéros à appeler'].includes(g.nom))!.resultats[0]!;
  expect(premier('prix essence')).toMatchObject({ nom: 'Super sans plomb\u00a0: 905\u00a0F', lien: '/prix#carburant' });
  expect(premier('smic').lien).toBe('/smig#montant');
  expect(premier('gaz b6').nom).toContain('2\u00a0000\u00a0F');
  expect(premier('prix eau').lien).toBe('/eau-et-courant#facture-eau');
  // Le numéro de la SODECI reste en tête, les prix viennent aussi.
  expect(chercherPartout(matiere, 'facture eau').map((g) => g.nom)).toContain('Eau et courant');
});
