import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { allerQueLaPrimePaie, facons, listePart, partDuTrajet, salaireDe } from '../../src/domaines/part-du-trajet';
import { duree } from '../../src/domaines/trajets';

const [transport, budget, prix, travail, temps] = await Promise.all([charger('transport'), charger('budget-du-mois'), charger('prix-officiels'), charger('travail'), charger('temps-de-trajet')]);
const bases = { transport, budget, prix, travail, temps };
const net = (t: string) => t.replace(/[\u00a0\u202f]/g, ' ');

it("compte l'argent du mois, puis le temps d'une journée", () => {
  // 173 h 20 par mois : au SMIG, une heure rapporte 432,69 F, et 400 F demandent 55 minutes.
  const p = partDuTrajet({ salaire: 75_000, allerRetour: 400, minutes: 33, jours: 22 }, budget.duree);
  expect(p.mois).toBe(8800);
  expect(p.part).toBeCloseTo(11.73, 2);
  expect([p.route, Math.round(p.travail), p.dehors]).toEqual([66, 55, 546]);
  expect(p.partDuTemps).toBeCloseTo(12.09, 2);
  expect(net(duree(p.route + p.travail))).toBe('2 h 01');
  expect(partDuTrajet({ salaire: 0, allerRetour: 400, minutes: 33, jours: 22 }, budget.duree)).toMatchObject({ part: null, travail: 0 });
});

it('range les trajets du moins cher au plus cher, avec des prix déjà sur la page', () => {
  const liste = facons(transport);
  expect(liste.map((f) => f.mois)).toEqual(liste.map((f) => f.mois).toSorted((a, b) => a - b));
  expect(liste[0]).toMatchObject({ id: 'bus', mois: 8800 });
  expect(liste.find((f) => f.id === 'taxi-bus')!.mois).toBe((250 + 200) * 44);
  expect(net(liste.find((f) => f.id === 'taxi-cocody')!.detail)).toBe('Petro Ivoire – La Vie, 500 F');
  expect(salaireDe(bases, 'etat')).toBe(travail.salaires.median);
  expect(Math.floor(allerQueLaPrimePaie(budget))).toBe(681);
});

it('dans la liste du site, le publié et le calculé ne se mélangent pas', () => {
  const liste = listePart(bases);
  expect(new Set(liste.map((l) => l.id)).size).toBe(liste.length);
  expect(liste.filter((l) => l.sorte === 'Petite donnée').map((l) => net(l.valeur))).toEqual(['17 %', '30 %', '1 075 F']);
  expect(net(liste.at(-1)!.valeur)).toBe('2 h 01');
});
