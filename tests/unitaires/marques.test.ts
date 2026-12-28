import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import type { Releve } from '../../src/data/types';
import { rassembler } from '../../src/domaines/catalogue';
import { enMots, estUnCalcul, sansMarque } from '../../src/domaines/marques';
import { dOu, listeNosPrix, nosPrix, preuveDuReleve } from '../../src/domaines/nos-prix';

const [fiche, { regles }, nos, catalogue] = await Promise.all([charger('fiche'), charger('releves'), charger('nos-releves'), rassembler()]);

const releves = (prix: number[], plus: Partial<Releve> = {}): Releve[] =>
  prix.map((p, i) => ({ id: String(i), produit: 'garba', prix: p, quantite: 1, commune: 'Abobo', endroit: i % 2 ? 'Gare' : 'Marché', vendeur: fiche.vendeurs[0]!, date: '2027-01-03', ...plus }));
const publies = (liste: Releve[], jour = '2027-01-10', confirmes: string[] = []) => nosPrix({ releves: liste, confirmes }, fiche, regles, jour);

it('un prix à nous dit combien de vendeurs, où et quand', () => {
  const [p] = publies(releves([500, 700, 500, 600, 1000]));
  expect(p).toMatchObject({ milieu: 600, mini: 500, maxi: 1000, combien: 5, endroits: 2, ancien: false });
  expect(dOu(p!)).toBe('5 vendeurs, dans 2 endroits, à Abobo, le 3 janvier 2027');
  expect(preuveDuReleve(p!)).toMatchObject({ fiabilite: 'A', verifie_le: null });
  expect(listeNosPrix([p!])[0]).toMatchObject({ sorte: 'Notre relevé', date: '2027-01-03' });
  expect(dOu({ ...p!, commune: 'Plateau', debut: '2027-01-02' })).toBe('5 vendeurs, dans 2 endroits, au Plateau, du 2 au 3 janvier 2027');
});

it('le prix se compte pour une unité', () => {
  expect(publies(releves([1000, 1200, 1100, 1000, 1400], { quantite: 2 }))[0]).toMatchObject({ milieu: 550, maxi: 700 });
});

it('rien ne sort sans les règles', () => {
  expect(publies(releves([500, 500, 500, 500]))).toEqual([]);
  expect(publies(releves([500, 500, 500, 500, 500], { endroit: 'Marché' }))).toEqual([]);
  const etonnant = releves([500, 500, 500, 500, 2000]);
  expect(publies(etonnant)).toEqual([]);
  expect(publies(etonnant, '2027-01-10', ['garba/Abobo'])).toHaveLength(1);
  expect(publies(releves([500, 500, 500, 500, 500], { produit: 'inconnu' }))).toEqual([]);
});

it('un prix vieillit, puis disparaît', () => {
  const liste = releves([500, 500, 500, 500, 500]);
  expect(publies(liste, '2027-02-20')[0]!.ancien).toBe(true);
  expect(publies(liste, '2027-06-01')).toEqual([]);
  // De nouveaux relevés suffisants remplacent les anciens.
  expect(publies([...liste, ...releves([800, 800, 800, 800, 800], { date: '2027-02-18' })], '2027-02-20')[0]).toMatchObject({ milieu: 800, combien: 5, ancien: false });
});

it('chaque relevé publié existe dans la fiche et ne nomme personne', () => {
  for (const r of nos.releves) {
    expect(fiche.produits.some((p) => p.id === r.produit), r.id).toBe(true);
    expect(r.endroit.replace(/\D/g, '').length, r.id).toBeLessThan(8);
  }
});

it('la marque et la source vont ensemble dans tout le catalogue', () => {
  expect(estUnCalcul('Calcul : ANStat ; AIRP')).toBe(true);
  expect(sansMarque('Calcul : ANStat ; AIRP')).toBe('ANStat ; AIRP');
  expect(enMots('Calcul : ANStat')).toBe('notre calcul, à partir de\u00a0: ANStat');
  expect(enMots('ANStat')).toBe('ANStat');
  const calculs = catalogue.filter((d) => d.sorte === 'Notre calcul');
  expect(calculs.length).toBeGreaterThan(100);
  for (const d of calculs) expect(estUnCalcul(d.source), d.id).toBe(true);
  for (const d of catalogue) if (estUnCalcul(d.source)) expect(['Notre calcul', 'Point de graphique'], d.id).toContain(d.sorte);
  // Ceux qu'on a longtemps montrés sans le dire.
  for (const id of ['recensement-naissances-2024', 'telephone-telephone-sms', 'agriculture-monde-cacao']) expect(calculs.some((d) => d.id === id), id).toBe(true);
  expect(calculs.some((d) => d.id === 'agriculture-monde-hevea')).toBe(false);
});
