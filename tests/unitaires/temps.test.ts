import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { choses, duree, gainParHeure, heuresDuMois, hierEtAujourdhui, listeTemps, terrains, type BasesDuTemps } from '../../src/domaines/temps';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

const bases = async (): Promise<BasesDuTemps> => ({
  budget: await charger('budget-du-mois'),
  prix: await charger('prix-officiels'),
  marche: await charger('prix-marche'),
  transport: await charger('transport'),
  logement: await charger('logement'),
  demarches: await charger('demarches'),
});

it("l'heure de SMIG se refait à la main", () => {
  // 40 h × 52 semaines ÷ 12 mois
  expect(heuresDuMois(40)).toBeCloseTo(173.33, 2);
  expect(gainParHeure(75_000, 40)).toBeCloseTo((75_000 * 12) / 2080, 6);
  expect(gainParHeure(75_000, 56)).toBeCloseTo((75_000 * 12) / 2912, 6);
});

it('une durée se dit dans la bonne unité', () => {
  const dire = (h: number) => duree(h, 173.33).replace(/\s/g, ' ');
  expect(dire(0)).toBe('0 min');
  expect(dire(0.001)).toBe("moins d'une minute");
  expect(dire(0.5)).toBe('30 min');
  expect(dire(1)).toBe('1 h');
  // Jamais « 1 h 60 » ni « 60 min ».
  expect(dire(0.9999)).toBe('1 h');
  expect(dire(1.9999)).toBe('2 h');
  expect(dire(2.09)).toBe('2 h 05');
  expect(dire(16)).toBe('2 jours');
  expect(dire(173.33)).toBe('22 jours');
  expect(dire(173.33 * 2)).toBe('2 mois');
  expect(dire(173.33 * 24)).toBe('2 ans');
});

it('les achats vont du moins cher au plus cher, chacun avec sa source', async () => {
  const liste = choses(await bases());
  expect(new Set(liste.map((c) => c.id)).size).toBe(liste.length);
  expect(liste.map((c) => c.montant)).toEqual(liste.map((c) => c.montant).toSorted((a, b) => a - b));
  for (const c of liste) {
    expect(c.montant, c.nom).toBeGreaterThan(0);
    expect(c.preuve.sources.length, c.nom).toBeGreaterThan(0);
  }
  // Une bouteille de gaz : 2 000 F ÷ 432,69 F
  expect(liste.find((c) => c.id === 'gaz')!.montant / gainParHeure(75_000, 40)).toBeCloseTo(4.622, 3);
});

it('la comparaison avec 2013 part des prix et du SMIG de chaque date', async () => {
  const b = await bases();
  const paires = hierEtAujourdhui(b);
  for (const p of paires) expect(p.nom, p.id).toBeTruthy();
  const gaz = paires.find((p) => p.id === 'gaz')!;
  // Le prix n'a pas bougé, le SMIG a pris 25 % : le temps baisse d'autant.
  expect(gaz.avant / gaz.apres).toBeCloseTo(75_000 / 60_000, 6);
  const boeuf = paires.find((p) => p.id === 'boeuf')!;
  expect(boeuf.apres / boeuf.avant).toBeCloseTo(3860 / 2100 / 1.25, 6);
  expect(paires[0]).toBe(boeuf);
  expect(b.prix.smig.avant).toBe(b.budget.en_2013.smig);
});

it('les terrains sont tous là, du moins cher au plus cher', async () => {
  const b = await bases();
  const liste = terrains(b);
  expect(liste).toHaveLength(b.logement.terrains.lieux.length);
  expect(liste[0]!.nom).toBe('San-Pédro');
  expect(liste.at(-1)!.nom).toBe('Plateau');
});

it('la recherche mène au temps de travail', async () => {
  const b = await bases();
  for (const c of listeTemps(b)) expect(c.sorte).toBe('Notre calcul');
  const matiere = await CHARGEMENTS[0]!();
  const trouver = (demande: string) => chercherPartout(matiere, demande).find((g) => g.nom === 'Nos calculs')?.resultats ?? [];
  expect(trouver('taux horaire smig')[0]?.lien).toBe('/calculs#temps');
  expect(trouver('passeport travail')[0]?.lien).toBe('/calculs#temps');
});
