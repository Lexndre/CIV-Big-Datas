import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { METIERS, MOTS, classerRegions, creationsParAn, listeTravail, totalDe } from '../../src/domaines/travail';
import { MOTS as MOTS_ECONOMIE } from '../../src/domaines/economie';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

const somme = (nombres: number[]) => nombres.reduce((t, n) => t + n, 0);

it("les parts de l'emploi font 100, et les trois taux se confirment", async () => {
  const { emploi, chomage, periodes, metiers } = await charger('travail');
  for (const liste of [emploi.branches, emploi.statuts]) expect(somme(liste.map((p) => p.part))).toBeCloseTo(100, 5);
  // Le chômage est ce qui sépare ceux qui travaillent de ceux qui travaillent ou cherchent.
  expect(Math.abs((1 - emploi.part / emploi.participation) * 100 - chomage.taux)).toBeLessThan(0.2);
  expect(periodes.liste.at(-1)).toMatchObject({ emploi: emploi.part, chomage: chomage.taux });
  expect(periodes.liste.map((p) => p.date)).toEqual(periodes.liste.map((p) => p.date).toSorted());
  metiers.agriculture.forEach((_, i) => expect(Math.abs(somme(METIERS.map(({ id }) => metiers[id][i]!)) - 100), `${metiers.debut_serie + i}`).toBeLessThan(0.2));
  expect(new Set(METIERS.map(({ id }) => metiers[id].length)).size).toBe(1);
});

it('les régions et les secteurs redonnent le pays', async () => {
  const travail = await charger('travail');
  const { entreprises } = travail;
  const { regions, secteurs, total, formelles } = entreprises;
  expect(regions).toHaveLength(33);
  expect(somme(regions.map((r) => r.formelles))).toBe(formelles);
  expect(somme(regions.map(totalDe))).toBe(total);
  expect(somme(secteurs.map((s) => s.entreprises))).toBe(total);
  // La part formelle de chaque secteur redonne les entreprises formelles, à l'arrondi près.
  expect(Math.abs(somme(secteurs.map((s) => (s.entreprises * s.formelles) / 100)) - formelles)).toBeLessThan(100);
  const { regions: recensees } = await charger('population');
  expect(new Set(regions.map((r) => r.id))).toEqual(new Set(recensees.liste.map((r) => r.id)));
  expect(classerRegions(travail)[0]!.id).toBe('abidjan');
});

it('les salaires vont dans le bon ordre', async () => {
  const { salaires } = await charger('travail');
  const { smig } = await charger('prix-officiels');
  const montants = salaires.categories.map((c) => c.montant);
  expect(montants).toEqual(montants.toSorted((a, b) => b - a));
  expect(salaires.minimum).toBeLessThan(montants.at(-1)!);
  expect(smig.montant).toBeLessThan(salaires.minimum);
  expect(salaires.median).toBeLessThan(salaires.moyen);
});

it('une année sans bilan reste vide', async () => {
  const annees = creationsParAn(await charger('travail'));
  expect(annees.map((a) => a.annee)).toEqual([2022, 2023, 2024, 2025]);
  expect(annees[2]!.nombre).toBeNull();
});

it('la recherche trouve les chiffres et explique les mots', async () => {
  const liste = listeTravail(await charger('travail'));
  expect(new Set([...liste, ...MOTS, ...MOTS_ECONOMIE].map((e) => e.id)).size).toBe(liste.length + MOTS.length + MOTS_ECONOMIE.length);
  const matiere = await CHARGEMENTS[0]!();
  const trouver = (q: string, groupe: string) => chercherPartout(matiere, q).find((g) => g.nom === groupe)?.resultats ?? [];
  expect(trouver('chômage', 'Emploi et salaires')[0]).toMatchObject({ nom: 'Chômage\u00a0: 4,3\u00a0%', lien: '/travail#chomage' });
  expect(trouver('entreprises gbeke', 'Entreprises')[0]!.lien).toBe('/entreprises?region=gbeke#region');
  expect(trouver('salaire fonctionnaire', 'Emploi et salaires')[0]!.nom).toBe('Salaire moyen des fonctionnaires\u00a0: 400\u00a0822\u00a0F');
  expect(trouver('salaire médian', 'Mots expliqués')[0]!.lien).toBe('/travail#mot-salaire-median');
  expect(trouver('déficit', 'Mots expliqués')[0]!.lien).toBe('/economie#mot-deficit');
});
