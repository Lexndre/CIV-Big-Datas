import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { bebes, entre, groupeDe, jourDeNaissance, listePopulation, nomAge, trouverVilles } from '../../src/domaines/population';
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
  expect(trouver('espérance de vie')[0]!).toMatchObject({ nom: expect.stringContaining('en 2024') as string, lien: '/population#annee' });
  expect(trouver('population').map((r) => r.nom).join()).not.toContain('1960');
  expect(trouver('20 à 24 ans')[0]!.lien).toBe('/population#ages');
});

it('l’évolution finit là où le recensement commence', async () => {
  const { pays, regions, villes, croissance, reperes, annees, villes_seules } = await charger('population');
  const de = (annee: number) => croissance.recensements.find((r) => r.annee === annee)!.habitants;
  expect(de(2021)).toBe(pays.habitants);
  presque(somme(regions.liste.map((r) => r.en_1998)), de(1998), 5, '1998');
  presque(somme(regions.liste.map((r) => r.en_2014)), de(2014), 5, '2014');
  presque(somme(villes.liste.map((v) => v.en_2014)), de(2014), 5, 'villes, 2014');
  // Une année par ligne, sans trou : la page s'en sert pour retrouver une année.
  annees.liste.forEach((a, i) => expect(a.annee).toBe(annees.liste[0]!.annee + i));
  for (const r of reperes.indicateurs) expect(r.valeurs, r.nom).toHaveLength(reperes.annees.length);
  // Deux sources, même ordre de grandeur.
  for (const [id, champ, ecart] of [['natalite', 'natalite', 4], ['enfants', 'enfants', 0.5], ['deces', 'deces', 1.5], ['vie', 'vie', 2]] as const)
    reperes.annees.forEach((annee, i) => presque(annees.liste.find((a) => a.annee === annee)![champ], reperes.indicateurs.find((r) => r.id === id)!.valeurs[i]!, ecart, `${id} en ${annee}`));
  // La ville seule ne dépasse jamais sa sous-préfecture.
  for (const v of villes_seules.liste.filter((x) => x.en_2014 >= 100_000)) expect(v.en_2014, v.nom).toBeLessThanOrEqual(villes.liste.find((x) => x.nom === v.nom)!.en_2014);
});

it('calcule les bébés de l’année', async () => {
  const { annees } = await charger('population');
  expect(bebes({ ...annees.liste[0]!, habitants: 1_000_000, natalite: 40.06 })).toBe(40_100);
});

it('les langues, les peuples, les religions et les nationalités redonnent leurs totaux', async () => {
  const { pays, langues, peuples, religions, nationalites, croissance, prenoms } = await charger('population');
  // L'enquête compte aussi 2,7 % d'autres langues.
  presque(somme(langues.liste.map((l) => l.ensemble)), 97.3, 0.3, 'langues');
  for (const l of langues.liste) if (l.village !== null) expect(l.ensemble >= Math.min(l.ville, l.village) && l.ensemble <= Math.max(l.ville, l.village), l.nom).toBe(true);
  expect(somme(peuples.liste.map((p) => p.en_2021)) + peuples.naturalises + peuples.sans_precision).toBe(peuples.ivoiriens);
  presque(peuples.ivoiriens + nationalites.total, pays.habitants, 5_000, 'nationalités');
  expect(somme(nationalites.liste.map((n) => n.en_2021))).toBeLessThan(nationalites.total);
  religions.annees.forEach((annee, i) => {
    const habitants = croissance.recensements.find((r) => r.annee === annee)!.habitants;
    presque(somme(religions.liste.map((r) => r.valeurs[i] ?? 0)), habitants, annee === 2021 ? 115_000 : 0, `religions, ${annee}`);
  });
  expect(new Set(prenoms.jours.flatMap((j) => [j.garcon, j.fille])).size).toBe(14);
});

it('trouve le jour de naissance, sans dépendre du fuseau horaire', async () => {
  const { prenoms } = await charger('population');
  const jourDe = (date: string) => prenoms.jours[jourDeNaissance(date)!]!.jour;
  expect([jourDe('1960-08-07'), jourDe('2000-02-29'), jourDe('2021-12-14')]).toEqual(['dimanche', 'mardi', 'mardi']);
  expect([jourDeNaissance(''), jourDeNaissance('0019-03-04'), jourDeNaissance('2000')]).toEqual([null, null, null]);
});

it('la recherche mène aux langues, aux religions et aux prénoms', async () => {
  const matiere = await CHARGEMENTS[0]!();
  const liens = (q: string) => chercherPartout(matiere, q).find((g) => g.nom === 'Population')?.resultats.map((r) => r.lien) ?? [];
  expect(liens('langue baoulé')).toContain('/population#langues');
  expect(liens('religion')).toContain('/population#religions');
  expect(liens('ethnie')).toContain('/population#peuples');
  expect(liens('prénom')).toContain('/population#prenoms');
  expect(liens('étrangers')).toContain('/population#nationalites');
});
