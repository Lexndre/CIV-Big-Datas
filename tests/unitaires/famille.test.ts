import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { ECOLES, RYTHMES, entre, fete, listeFamille, parHabitant, plusieurs, rentree, tontine } from '../../src/domaines/famille';

const [famille, { ecole }] = await Promise.all([charger('famille'), charger('cout-de-la-vie')]);
const simple = (t: string) => t.replace(/\s/g, ' ');

it('une tontine rend ce que tout le monde met', () => {
  const [jour, semaine, mois] = RYTHMES;
  expect(tontine(10_000, 10, mois)).toEqual({ pot: 100_000, tours: 10, parMois: 10_000 });
  expect(tontine(500, 30, jour).parMois).toBe(15_000);
  expect(tontine(3000, 12, semaine).parMois).toBe(13_000);
  expect(simple(plusieurs(10, 'mois'))).toBe('10 mois');
  expect(simple(plusieurs(3, 'jour'))).toBe('3 jours');
});

it('une fête : la mairie et la salle une fois, le repas et les boissons par invité', () => {
  const { total, lignes } = fete(famille, 'quartier', 100, 'Koumassi');
  expect(lignes).toHaveLength(4);
  expect(total).toEqual([32_000 + 200_000 + 100 * 4500, 32_000 + 500_000 + 100 * 8000]);
  expect(simple(entre([32_000, 32_000]))).toBe('32 000 F');
});

it('la rentrée additionne ses lignes, et le privé demande plus', () => {
  const totaux = ECOLES.map((e) => rentree(ecole, famille, e.id, false).total);
  expect(totaux).toEqual([46_000, 123_000]);
  expect(rentree(ecole, famille, 'public', true).total - totaux[0]!).toBe(ecole.achat - ecole.pret);
});

it('les intervalles vont du plus bas au plus haut', () => {
  const tous = [...famille.mairies.communes.map((c) => c.prix), ...famille.fete.formules.flatMap((f) => [f.salle, f.repas]), ...famille.fete.autres.map((a) => a.prix), famille.ecolage.prix, famille.village.cercueil];
  for (const [bas, haut] of tous) expect(bas).toBeLessThanOrEqual(haut);
  expect(parHabitant(938, 29_389_150)).toBe(31_900);
});

it('chaque ligne du catalogue est unique et sourcée', () => {
  const lignes = listeFamille({ famille, ecole });
  expect(new Set(lignes.map((l) => l.id)).size).toBe(lignes.length);
  for (const l of lignes) expect(l.preuve.sources.length, l.id).toBeGreaterThan(0);
});
