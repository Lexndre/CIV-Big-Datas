import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { age, chance, juger, marge, milieu, moyenne, precision } from '../../src/domaines/releves';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

const { regles } = await charger('releves');

it('le chiffre du milieu ne suit pas un prix fou, la moyenne si', () => {
  expect(milieu([500, 450, 600, 550, 500])).toBe(500);
  expect(milieu([500, 450, 600, 550, 50_000])).toBe(550);
  expect(moyenne([500, 450, 600, 550, 50_000])).toBe(10_420);
  expect(milieu([400, 100, 300, 200])).toBe(250);
});

it('il faut cinq prix, et aucun prix étonnant sans confirmation', () => {
  expect(juger([], regles)).toEqual({ etat: 'attendre', manque: 5, douteux: [], milieu: null });
  expect(juger([500, 5000], regles)).toMatchObject({ etat: 'attendre', manque: 3, douteux: [] });
  expect(juger([500, 450, 600, 550, 500], regles)).toMatchObject({ etat: 'publier', milieu: 500 });
  expect(juger([500, 450, 600, 550, 5000], regles)).toMatchObject({ etat: 'reverifier', douteux: [5000] });
  expect(juger([500, 450, 600, 550, 5000], regles, true)).toMatchObject({ etat: 'publier', milieu: 550 });
  // Un zéro oublié se voit aussi. Le double exact passe.
  expect(juger([500, 500, 500, 500, 50], regles).douteux).toEqual([50]);
  expect(juger([500, 500, 500, 500, 1000], regles).etat).toBe('publier');
});

it('nos seuils sont au moins aussi sévères que le guide mondial, qui demande quatre prix', () => {
  expect(regles.prix.vendeurs).toBeGreaterThanOrEqual(4);
  expect(chance(4)).toBe(87.5);
  expect(chance(5)).toBe(93.75);
});

it('la marge se resserre quand les réponses augmentent', () => {
  expect(Math.round(marge(30))).toBe(18);
  expect(Math.round(marge(100))).toBe(10);
  expect(Math.round(marge(1000))).toBe(3);
  expect([10, 29, 30, 99, 100].map((n) => precision(n, regles))).toEqual(['rien', 'rien', 'mots', 'mots', 'pourcentage']);
});

it('un prix vieillit, puis sort des calculs', () => {
  const courses = regles.age[0]!;
  expect([0, 1, 2, 3, 4].map((m) => age(m, courses))).toEqual(['frais', 'frais', 'ancien', 'ancien', 'retire']);
  for (const r of regles.age) expect(r.retrait, r.nom).toBeGreaterThan(r.frais);
});

it('la recherche mène aux règles et aux mots', async () => {
  const matiere = await CHARGEMENTS[0]!();
  const liens = (demande: string) => chercherPartout(matiere, demande).flatMap((g) => g.resultats.map((r) => r.lien));
  expect(liens('médiane')).toContain('/releves');
  expect(liens('chiffre du milieu')).toContain('/releves#mot-milieu');
});
