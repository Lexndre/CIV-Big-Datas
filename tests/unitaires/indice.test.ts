import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import type { NosReleves, Releve } from '../../src/data/types';
import { ecart, ensemble, indice, listeIndice, suivre } from '../../src/domaines/indice';

const [fiche, { regles }, nos] = await Promise.all([charger('fiche'), charger('releves'), charger('nos-releves')]);
const net = (t: string) => t.replace(/[\u00a0\u202f]/g, ' ');

/** Des prix d'essai, pour les tests seulement. */
const mois = (commune: string, m: string, prix: number[], plus: Partial<Releve> = {}): Releve[] =>
  prix.map((p, i) => ({ id: `${commune}-${m}-${i}`, produit: 'garba', prix: p, quantite: 1, commune, endroit: i % 2 ? 'Gare' : 'Marché', vendeur: fiche.vendeurs[0]!, date: `${m}-1${i}`, ...plus }));
const cinq = (p: number) => [p, p, p, p, p];
const suivi = (releves: Releve[], plus: Partial<NosReleves> = {}) => suivre({ essai: null, releves, confirmes: [], ...plus }, fiche, regles, 'garba', '2027-02-20');

it("l'indice part de 100 au premier mois", () => {
  const { communes: [abobo] } = suivi([...mois('Abobo', '2027-02', [500, 600, 550, 550, 700]), ...mois('Abobo', '2027-01', cinq(500))]);
  expect(abobo!.mois).toMatchObject([{ mois: '2027-01', prix: 500, indice: 100, vendeurs: 5 }, { mois: '2027-02', prix: 550 }]);
  expect(abobo!.mois[1]!.indice).toBeCloseTo(110, 9);
  expect(abobo!.ceMois).toBe(5);
  expect(abobo!.lien).toContain('produit=garba&commune=Abobo');
  expect([indice(500, 450), 100, 110].map((n) => net(ecart(n)))).toEqual(['− 10 %', '0 %', '+ 10 %']);
});

it('un mois qui ne respecte pas nos règles ne compte pas', () => {
  const janvier = mois('Abobo', '2027-01', cinq(500));
  const combien = (fevrier: Releve[], plus = {}) => suivi([...janvier, ...fevrier], plus).communes[0]!.mois.length;
  expect(combien(mois('Abobo', '2027-02', [500, 500, 500, 500]))).toBe(1);
  expect(combien(mois('Abobo', '2027-02', cinq(500), { endroit: 'Marché' }))).toBe(1);
  expect(combien(mois('Abobo', '2027-02', [500, 500, 500, 500, 2000]))).toBe(1);
  expect(combien(mois('Abobo', '2027-02', [500, 500, 500, 500, 2000]), { confirmes: ['garba/Abobo'] })).toBe(2);
  expect(combien(mois('Abobo', '2027-02', cinq(500), { produit: 'alloco' }))).toBe(1);
});

it('sans relevé, chaque commune cherchée est là, sans aucun chiffre', () => {
  const { communes } = suivi([], { essai: { produit: 'garba', communes: ['Abobo', 'Yopougon'] } });
  expect(communes.map((c) => [c.commune, c.mois, c.ceMois])).toEqual([['Abobo', [], 0], ['Yopougon', [], 0]]);
  expect(suivi([], { essai: { produit: 'alloco', communes: ['Abobo'] } }).communes).toEqual([]);
});

it("il faut trois communes pour l'ensemble, et une nouvelle commune ne le fait pas bouger", () => {
  const deux = [...mois('Abobo', '2027-01', cinq(500)), ...mois('Abobo', '2027-02', cinq(550)), ...mois('Yopougon', '2027-01', cinq(500)), ...mois('Yopougon', '2027-02', cinq(500))];
  expect(ensemble(suivi(deux).communes, regles)).toEqual([]);
  const trois = [...deux, ...mois('Adjamé', '2027-01', cinq(1000)), ...mois('Adjamé', '2027-02', cinq(1000))];
  const suite = ensemble(suivi(trois).communes, regles);
  expect(suite.map((s) => s.indice)).toEqual([100, expect.closeTo(100 * 1.1 ** (1 / 3), 9)]);
  const avecCocody = ensemble(suivi([...trois, ...mois('Cocody', '2027-02', cinq(2000))]).communes, regles);
  expect(avecCocody.at(-1)!.indice).toBeCloseTo(suite.at(-1)!.indice, 9);
});

it('la liste attend un deuxième mois', () => {
  const un = mois('Abobo', '2027-01', cinq(500));
  expect(listeIndice(suivi(un))).toEqual([]);
  const [ligne] = listeIndice(suivi([...un, ...mois('Abobo', '2027-02', cinq(550))]));
  expect(net(`${ligne!.nom} : ${ligne!.valeur}. ${ligne!.detail}`)).toBe('Indice du garba, Abobo : 110. + 10 % depuis janvier 2027, de 500 F à 550 F');
  expect(ligne!.preuve).toMatchObject({ debut: '2027-01', fin: '2027-02', collecte_le: '2027-02-28' });
});

it('les relevés du site ne donnent un indice que sur de vrais mois', () => {
  for (const c of suivre(nos, fiche, regles, 'garba', '2026-12-28').communes) for (const m of c.mois) expect(m.vendeurs).toBeGreaterThanOrEqual(regles.prix.vendeurs);
});
