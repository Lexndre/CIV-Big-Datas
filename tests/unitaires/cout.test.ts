import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { enTravail, jourALaMaison, listeCout, moisEnClair, montantPublie, plats, repas } from '../../src/domaines/cout';
import { nosPrix } from '../../src/domaines/nos-prix';
import type { Releve } from '../../src/data/types';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

const [cout, budget, prix, marche, fiche, { regles }] = await Promise.all([charger('cout-de-la-vie'), charger('budget-du-mois'), charger('prix-officiels'), charger('prix-marche'), charger('fiche'), charger('releves')]);
const bases = { cout, budget, prix, marche };
const net = (t: string) => t.replace(/[\u00a0\u202f]/g, ' ');

it('chaque prix publié a un produit de la fiche, un lieu, une date et une source', () => {
  const connus = new Set(fiche.produits.map((p) => p.id));
  for (const p of cout.publies) {
    expect(connus.has(p.produit), p.id).toBe(true);
    expect(p.montant[0]).toBeLessThanOrEqual(p.montant[1]);
    expect(p.debut).toMatch(/^\d{4}-\d{2}/);
    expect(p.sources[0]!.adresse).toMatch(/^https:/);
    // Un vieux prix ne peut pas se dire sûr.
    if (p.debut < '2025') expect(p.fiabilite, p.id).toBe('D');
  }
  const dates = cout.publies.map((p) => p.debut);
  expect(dates).toEqual(dates.toSorted().reverse());
});

it('les prix se lisent en clair', () => {
  expect(cout.publies.map((p) => net(montantPublie(p)))).toEqual(['environ 1 000 F', '500 F', '200 F', '300 à 350 F']);
  expect(moisEnClair('2021-12-22')).toBe('décembre 2021');
});

it('le mois se refait à la main', () => {
  const r = repas(bases, 1000, 1, 22);
  expect([r.mois, r.an]).toEqual([22_000, 264_000]);
  expect(r.part).toBeCloseTo((22_000 / 75_000) * 100, 6);
  // 75 000 F pour 40 h × 52 / 12
  expect(net(enTravail(bases, 1000))).toBe('2 h 19');
  expect(repas(bases, 0, 1, 22).mois).toBe(0);
  const mois = (jourALaMaison(bases) * 365) / 12;
  expect(mois).toBeGreaterThan(10_000);
  expect(mois).toBeLessThan(40_000);
});

it('les six plats sont là, et un prix à nous remplace le n.d.', () => {
  const six = plats(cout, fiche, []);
  expect(six.map((p) => p.id)).toEqual(['garba', 'attieke-poisson', 'placali', 'alloco', 'pain-garni', 'cafe']);
  expect(six.filter((p) => p.publie).map((p) => [p.id, p.publie!.id])).toEqual([['garba', 'garba-2026']]);
  const releves = [500, 500, 600, 600, 700].map((n, i): Releve => ({ id: String(i), produit: 'alloco', prix: n, quantite: 1, commune: 'Abobo', endroit: i % 2 ? 'Marché' : 'Gare', vendeur: 'Étal ou table', date: '2027-01-05' }));
  const avec = plats(cout, fiche, nosPrix({ releves, confirmes: [] }, fiche, regles, '2027-01-10'));
  expect(avec.find((p) => p.id === 'alloco')!.anous[0]).toMatchObject({ commune: 'Abobo', milieu: 600 });
});

it('la recherche trouve le garba, le thon et le repas des étudiants', async () => {
  expect(new Set(listeCout(bases).map((c) => c.id)).size).toBe(listeCout(bases).length);
  const matiere = await CHARGEMENTS[0]!();
  const trouver = (demande: string) => chercherPartout(matiere, demande).find((g) => g.nom === 'Coût de la vie')?.resultats ?? [];
  expect(net(trouver('garba')[0]!.nom)).toContain('environ 1 000 F');
  expect(trouver('thon plafond')[0]!.lien).toBe('/cout-de-la-vie#poisson');
  expect(trouver('repas étudiant')[0]!.lien).toBe('/cout-de-la-vie#universite');
});
