import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { entre, groupeDe, listePopulation, nomAge, trouverVilles } from '../../src/domaines/population';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

const somme = (nombres: number[]) => nombres.reduce((t, n) => t + n, 0);
/** Les tableaux officiels arrondissent : quelques habitants d'écart, jamais plus. */
const presque = (recu: number, attendu: number, ecart: number, quoi: string) => expect(Math.abs(recu - attendu), quoi).toBeLessThanOrEqual(ecart);

it('les âges, les régions et les villes redonnent le pays', async () => {
  const { pays, ages, regions, villes } = await charger('population');
  expect(pays.hommes + pays.femmes).toBe(pays.habitants);
  presque(entre(ages.groupes, 0) + ages.non_declare, pays.habitants, 5, 'âges');
  for (const g of ages.groupes) presque(g.hommes + g.femmes, g.total, 1, nomAge(g));
  expect(regions.liste).toHaveLength(33);
  presque(somme(regions.liste.map((r) => r.habitants)), pays.habitants, 5, 'régions');
  expect(somme(regions.liste.map((r) => r.menages))).toBe(pays.menages);
  presque(somme(regions.liste.map((r) => r.moins_15)), entre(ages.groupes, 0, 14), 5, 'moins de 15 ans');
  for (const r of regions.liste) {
    presque(r.hommes + r.femmes, r.habitants, 1, r.nom);
    presque(r.habitants / r.menages, r.taille, 0.1, `ménages, ${r.nom}`);
    presque(somme(villes.liste.filter((v) => v.region === r.id).map((v) => v.habitants)), r.habitants, 12, `villes, ${r.nom}`);
    expect(villes.liste.some((v) => v.region === r.id && v.nom === r.chef_lieu), r.chef_lieu).toBe(true);
  }
});

it('concorde avec les chiffres déjà sur le site', async () => {
  const { pays, regions } = await charger('population');
  const { population } = await charger('reperes');
  expect(pays.habitants).toBe(population.pays);
  expect(regions.liste.find((r) => r.id === 'abidjan')!.habitants).toBe(population.abidjan);
});

it('trouve le groupe d’un âge et la bonne ville', async () => {
  const { ages, villes } = await charger('population');
  const nom = (age: number) => nomAge(groupeDe(ages.groupes, age));
  expect([nom(0), nom(4), nom(5), nom(84), nom(85), nom(120)]).toEqual(['0 à 4\u00a0ans', '0 à 4\u00a0ans', '5 à 9\u00a0ans', '80 à 84\u00a0ans', '85\u00a0ans et plus', '85\u00a0ans et plus']);
  const noms = (q: string) => trouverVilles(villes.liste, q).map((v) => v.nom);
  expect(noms('man')[0]).toBe('Man');
  expect(noms('BOUAKE')).toContain('Bouaké');
  expect(noms('  ')).toHaveLength(villes.liste.length);
  expect(noms('zzz')).toEqual([]);
});

it('chaque chiffre a une source et la recherche mène à sa place', async () => {
  const liste = listePopulation(await charger('population'));
  expect(new Set(liste.map((p) => p.id)).size).toBe(liste.length);
  for (const p of liste) expect(p.preuve.sources.length, p.id).toBeGreaterThan(0);
  const matiere = await CHARGEMENTS[0]!();
  const trouver = (q: string) => chercherPartout(matiere, q).find((g) => g.nom === 'Population')?.resultats ?? [];
  expect(trouver('population')[0]!.nom).toMatch(/29\s389\s150/);
  expect(trouver('région poro')[0]!.lien).toBe('/population?region=poro#region');
  expect(trouver('habitants odienné').map((r) => r.lien)).toContain('/population?ville=Odienn%C3%A9#villes');
  expect(trouver('20 à 24 ans')[0]!.lien).toBe('/population#ages');
});
