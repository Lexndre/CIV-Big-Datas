import { surLesPages } from './trouver';
import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { NIVEAUX, classerRegions, elevesParClasse, listeEcoles } from '../../src/domaines/ecoles';
import { CHARGEMENTS } from '../../src/recherche/moteur';

const somme = (nombres: number[]) => nombres.reduce((t, n) => t + n, 0);

it('une ligne par rentrée, sans trou, et des nombres qui se tiennent', async () => {
  const { annees } = await charger('ecoles');
  expect(annees.liste.map((a) => a.annee)).toEqual(annees.liste.map((_, i) => 2010 + i));
  for (const a of annees.liste) {
    for (const { id } of NIVEAUX) {
      const n = a[id];
      expect(n.eleves / n.enseignants, `${id} ${a.annee}`).toBeGreaterThan(15);
      expect(n.eleves / n.enseignants, `${id} ${a.annee}`).toBeLessThan(50);
      if (n.filles !== null) expect(Math.abs(n.filles / n.eleves - 0.46), `${id} ${a.annee}`).toBeLessThan(0.08);
    }
  }
});

it('les régions et les classes redonnent le pays', async () => {
  const { annees, regions, classes } = await charger('ecoles');
  const pays = annees.liste.at(-1)!;
  const connues = new Set((await charger('population')).regions.liste.map((r) => r.id));
  expect(new Set(regions.liste.map((r) => r.id))).toEqual(connues);
  for (const { id } of NIVEAUX) {
    for (const quoi of ['ecoles', 'eleves', 'filles'] as const) expect(somme(regions.liste.map((r) => r[id][quoi])), `${id}, ${quoi}`).toBe(pays[id][quoi]);
    expect(somme(classes.liste.filter((c) => c.niveau === id).map((c) => c.eleves)), id).toBe(pays[id].eleves);
  }
  expect(somme(regions.liste.map((r) => r.secondaire.classes))).toBe(regions.groupes.secondaire);
});

it('le classement va des classes les plus remplies aux moins remplies', async () => {
  const ecoles = await charger('ecoles');
  for (const niveau of ['primaire', 'secondaire'] as const) {
    const nombres = classerRegions(ecoles, niveau).map((r) => elevesParClasse(r, niveau));
    expect(nombres).toEqual(nombres.toSorted((a, b) => b - a));
    expect(nombres).toHaveLength(33);
  }
});

it('la recherche mène à la bonne rentrée et à la bonne région', async () => {
  const liste = listeEcoles(await charger('ecoles'));
  expect(new Set(liste.map((e) => e.id)).size).toBe(liste.length);
  const matiere = await CHARGEMENTS[0]!();
  const trouver = (q: string) => surLesPages(matiere, q, 'École et examens', 'Études et formation');
  expect(trouver('élèves primaire')[0]).toMatchObject({ nom: 'Élèves, primaire, 2024-2025\u00a0: 5\u00a0056\u00a0647', lien: '/education?rentree=2024#rentree' });
  expect(trouver('école poro').map((r) => r.lien)).toContain('/education?region=poro#region');
  expect(trouver('alphabétisation')[0]!.lien).toBe('/etudes#lire');
  expect(trouver('électricité école')[0]!.lien).toBe('/education#batiments');
});
