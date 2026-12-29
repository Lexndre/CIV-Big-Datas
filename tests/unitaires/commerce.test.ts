import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { MOTS as MOTS_AGRICULTURE } from '../../src/domaines/agriculture';
import { MOTS, ecart, listeCommerce, milliards, nomDuProduit, resteDe } from '../../src/domaines/commerce';
import { MOTS as MOTS_ECONOMIE } from '../../src/domaines/economie';
import { MOTS as MOTS_TRAVAIL } from '../../src/domaines/travail';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

const SENS = ['ventes', 'achats'] as const;

it('les années se suivent jusqu\'à la dernière, et les produits ne dépassent jamais le total', async () => {
  const donnees = await charger('commerce-exterieur');
  const { annees, produits } = donnees;
  for (const sens of SENS) {
    expect(String(annees.debut_serie + annees[sens].length - 1)).toBe(annees.debut);
    for (const p of produits[sens]) expect(produits.debut_serie + p.montants.length - 1, p.id).toBe(Number(annees.debut));
    const decalage = produits.debut_serie - annees.debut_serie;
    produits[sens][0]!.montants.forEach((_, i) => {
      const somme = produits[sens].reduce((s, p) => s + p.montants[i]!, 0);
      const total = annees[sens][i + decalage]!;
      expect(somme, `${sens} ${produits.debut_serie + i}`).toBeLessThan(total);
      expect(somme / total).toBeGreaterThan(0.7);
    });
    const derniers = produits[sens].map((p) => p.montants.at(-1)!);
    expect(derniers).toEqual(derniers.toSorted((a, b) => b - a));
    expect(resteDe(donnees, sens)).toBeGreaterThan(0);
  }
});

it('les pays : rangs justes, produits connus, parts qui ne dépassent pas 100', async () => {
  const donnees = await charger('commerce-exterieur');
  const { pays, produits, annees } = donnees;
  for (const [sens, rang] of [['ventes', 'rang_client'], ['achats', 'rang_fournisseur']] as const) {
    const premiers = pays.liste.toSorted((a, b) => b[sens] - a[sens]).slice(0, 10);
    expect(premiers.map((p) => p[rang])).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(pays.liste.reduce((s, p) => s + p[sens], 0)).toBeLessThan(annees[sens].at(-1)!);
    expect(pays.zones.reduce((s, z) => s + z[sens], 0)).toBeLessThanOrEqual(100);
    for (const p of produits[sens]) {
      expect(p.pays.length, p.id).toBeGreaterThan(0);
      expect(p.pays.reduce((s, x) => s + x.part, 0), p.id).toBeLessThanOrEqual(100.1);
    }
  }
  for (const p of pays.liste) {
    for (const x of p.vendus) expect(nomDuProduit(donnees, 'ventes', x.id)).toBeTruthy();
    for (const x of p.achetes) expect(nomDuProduit(donnees, 'achats', x.id)).toBeTruthy();
  }
});

it('les montants se lisent bien', () => {
  expect(milliards(17126.9)).toBe('17\u00a0127\u00a0milliards');
  expect(milliards(2.44)).toBe('2,4\u00a0milliards');
  expect(ecart(-1524)).toBe('−1\u00a0524\u00a0milliards');
  expect(ecart(-0.2)).toBe('−0,2\u00a0milliards');
});

it('la recherche trouve les produits, les pays et les mots', async () => {
  const liste = listeCommerce(await charger('commerce-exterieur'));
  const tous = [...liste, ...MOTS, ...MOTS_AGRICULTURE, ...MOTS_TRAVAIL, ...MOTS_ECONOMIE];
  expect(new Set(tous.map((e) => e.id)).size).toBe(tous.length);
  const matiere = await CHARGEMENTS[0]!();
  const trouver = (q: string, groupe: string) => chercherPartout(matiere, q).find((g) => g.nom === groupe)?.resultats ?? [];
  expect(trouver('importations riz', 'Commerce avec le monde')[0]).toMatchObject({ lien: '/commerce-exterieur?sens=achats&produit=riz#produit' });
  expect(trouver('client suisse', 'Commerce avec le monde')[0]!.lien).toBe('/commerce-exterieur?pays=suisse#pays');
  expect(trouver('ventes or 2019', 'Commerce avec le monde')[0]!.lien).toBe('/commerce-exterieur?sens=ventes&produit=or&en=2019#produit');
  expect(trouver('balance commerciale', 'Mots expliqués')[0]!.lien).toBe('/commerce-exterieur#mot-balance-commerciale');
});
