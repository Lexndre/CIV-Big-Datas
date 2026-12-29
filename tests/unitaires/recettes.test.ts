import { expect, it } from 'vitest';
import { charger, chargerFiches } from '../../src/data/chargement';
import { blocsDesRecettes, marmite, mesurer, preuveDeLaRecette, produit } from '../../src/domaines/recettes';

const bases = { recettes: await charger('recettes'), marche: await charger('prix-marche') };
const { recettes, prix, sources } = bases.recettes;

it('chaque recette a sa fiche, ses étapes, et un prix pour chaque ingrédient', async () => {
  const plats = (await chargerFiches('plats'))!.fiches.map((f) => f.id);
  expect(recettes.length).toBeGreaterThanOrEqual(16);
  expect(new Set(recettes.map((r) => r.plat)).size).toBe(recettes.length);
  for (const r of recettes) {
    expect(plats).toContain(r.plat);
    expect(sources[r.source], r.plat).toBeTruthy();
    expect(r.etapes.length, r.plat).toBeGreaterThanOrEqual(3);
    for (const [id, q] of r.ingredients) {
      expect(q, `${r.plat} ${id}`).toBeGreaterThan(0);
      expect(produit(bases, id)?.prix, `${r.plat} ${id}`).toBeGreaterThan(0);
    }
    expect(preuveDeLaRecette(bases, r).sources.every(Boolean), r.plat).toBe(true);
  }
});

it('un prix du bulletin ne se réécrit pas ici, et chaque prix sert', () => {
  const bulletin = bases.marche.bulletin.produits.map((p) => p.id);
  const servis = new Set(recettes.flatMap((r) => r.ingredients.map(([id]) => id)));
  for (const p of prix) {
    expect(bulletin).not.toContain(p.id);
    expect(servis, p.id).toContain(p.id);
    expect(sources[p.source]).toBeTruthy();
  }
});

it('la marmite suit le nombre de personnes', () => {
  const garba = recettes.find((r) => r.plat === 'garba')!;
  const [un, six] = [marmite(bases, garba, 1), marmite(bases, garba)];
  expect(six.lignes[0]!.quantite).toMatch(/^1,8\skg$/);
  expect(un.lignes[0]!.quantite).toMatch(/^300\sg$/);
  expect(six.total).toBeGreaterThan(un.total * 5);
  expect(six.total).toBe(six.lignes.reduce((t, l) => t + l.cout, 0));
  expect(mesurer(0.1, 'L')).toMatch(/^10\scl$/);
  expect(Object.keys(blocsDesRecettes(bases))).toHaveLength(recettes.length);
});
