import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import type { NosTrajets } from '../../src/data/types';
import { aChronometrer, attenteVue, avancementDesTrajets, deCommune, duree, enAttente, enTrajet, enUneHeure, fichierDesTrajets, listeTrajets, minutes, momentDe, nosAttentes, nosTemps, parDuree, relireChrono, relireTrajets, surLaRoute, verifierTrajet, vitesse, type SaisieTrajet, type Trajet } from '../../src/domaines/trajets';

const [temps, nos, { regles }, fiche] = await Promise.all([charger('temps-de-trajet'), charger('nos-trajets'), charger('releves'), charger('fiche')]);
const communes = fiche.communes.map((c) => c.nom);
const net = (t: string) => t.replace(/[\u00a0\u202f]/g, ' ');
const dossier = mkdtempSync(join(tmpdir(), 'trajets-'));
afterAll(() => rmSync(dossier, { recursive: true }));

const saisie: SaisieTrajet = { de: 'Yopougon', depart: ' Gare  de Siporex ', vers: 'Plateau', arrivee: 'Cité administrative', moyen: 'Gbaka', vehicules: '1', attente: '10', route: '50', prix: '500', date: '2027-01-04', heure: '06:40' };
/** Des trajets d'essai, pour les tests seulement. Le 4 janvier 2027 est un lundi. */
const cinq = (plus: Partial<Trajet> = {}): Trajet[] => [40, 50, 60, 55, 90].map((route, i) => ({ ...enTrajet(saisie, `1799000000000-${i}`), route, date: `2027-01-0${4 + (i % 2)}`, ...plus }));
const publiables = (liste: Trajet[]) => ({ trajets: liste.map(({ heure, ...t }) => ({ ...t, moment: momentDe(t.date, heure, nos.heures) })) });

it('écrit les durées et les noms comme on les dit', () => {
  expect([45, 60, 78, 125, 1452].map((m) => net(duree(m)))).toEqual(['45 min', '1 h', '1 h 18', '2 h 05', '24 h 12']);
  expect(['Abobo', 'Plateau', 'Yopougon', 'Anyama'].map(deCommune)).toEqual(["d'Abobo", 'du Plateau', 'de Yopougon', "d'Anyama"]);
  expect(surLaRoute(30, 2, 20)).toEqual({ mois: 1200, an: 10 });
});

it("les tableaux recopiés tombent juste avec ceux des études", () => {
  expect(temps.autour.villes.map(parDuree)).toEqual([[23, 34, 32, 11], [21, 21, 35, 23], [17, 17, 0, 66]]);
  for (const v of temps.autour.villes) for (const c of Object.keys(v.vers)) expect(communes, c).toContain(c);
  // L'étude écrit 20 en bout de ligne pour Treichville, mais ses cases et ses colonnes donnent 21.
  expect(enUneHeure(temps.autour.villes[0]!, 10)).toEqual([{ commune: 'Marcory', vite: 21, sur: 21 }, { commune: 'Treichville', vite: 12, sur: 21 }, { commune: 'Plateau', vite: 8, sur: 30 }, { commune: 'Adjamé', vite: 1, sur: 10 }]);
  // La vitesse autorisée est de 100 km/h sur l'autoroute, de 60 ailleurs.
  for (const a of temps.yopougon.axes) expect(vitesse({ metres: a.metres, pointe: a.libre }), a.nom).toBeCloseTo(a.id === 'autoroute' ? 100 : 60, 0);
});

it('range un trajet dans son moment', () => {
  const m = (date: string, heure: string) => momentDe(date, heure, nos.heures);
  expect([m('2027-01-04', '05:59'), m('2027-01-04', '06:00'), m('2027-01-04', '09:00'), m('2027-01-04', '19:59'), m('2027-01-04', '20:00'), m('2027-01-03', '08:00'), m('2027-01-02', '08:00')]).toEqual(['nuit', 'matin', 'journee', 'soir', 'nuit', 'weekend', 'weekend']);
});

it('refuse une saisie fausse, avec une phrase par case', () => {
  const e = (plus: Partial<SaisieTrajet>) => Object.keys(verifierTrajet({ ...saisie, ...plus }, nos, communes, '2027-01-10'));
  expect(e({})).toEqual([]);
  expect(e({ attente: '0', prix: '0' })).toEqual([]);
  expect(e({ vers: 'Yopougon' })).toEqual(['vers']);
  expect(e({ depart: 'Chez moi 07 00 00 00 00' })).toEqual(['depart']);
  expect(e({ attente: '', route: '0', prix: '-5', heure: '25:00', date: '2027-01-11', vehicules: '0', moyen: '' })).toEqual(['moyen', 'vehicules', 'attente', 'route', 'prix', 'date', 'heure']);
  expect(enTrajet(saisie, 'x').depart).toBe('Gare de Siporex');
});

it('relit ce que le téléphone a gardé, même abîmé', () => {
  expect(relireTrajets(JSON.stringify([...cinq(), { id: 'x' }, null]))).toHaveLength(5);
  expect(relireTrajets('{')).toEqual([]);
  expect(relireChrono('{"arret":5,"monte":null}')).toEqual({ arret: 5, monte: null });
  expect(relireChrono('n')).toBeNull();
  expect(relireChrono(null)).toBeNull();
  expect(minutes(0, 89_000)).toBe(1);
});

it('publie le temps du milieu, attente comprise, avec cinq trajets sur deux jours', () => {
  const [t] = nosTemps(publiables(cinq()), regles, '2027-01-10');
  expect(t).toMatchObject({ milieu: 65, mini: 50, maxi: 100, attente: 10, prix: 500, combien: 5, jours: 2, moment: 'matin', ancien: false });
  expect(nosTemps(publiables(cinq().slice(1)), regles, '2027-01-10')).toEqual([]);
  expect(nosTemps(publiables(cinq({ date: '2027-01-04' })), regles, '2027-01-10')).toEqual([]);
  // Le bus et le gbaka ne se mélangent pas.
  expect(nosTemps(publiables([...cinq().slice(2), ...cinq({ moyen: 'Bus' }).slice(3)]), regles, '2027-01-10')).toEqual([]);
  expect(nosTemps(publiables(cinq()), regles, '2027-09-01')[0]!.ancien).toBe(true);
  expect(nosTemps(publiables(cinq()), regles, '2028-03-01')).toEqual([]);
  expect(avancementDesTrajets(cinq().slice(0, 1), nos, regles)[0]).toMatchObject({ nom: 'De Yopougon au Plateau', moment: 'Le matin', suite: 'Encore 4 fois, dont un autre jour', fini: false });
  expect(net(avancementDesTrajets(cinq(), nos, regles)[0]!.suite)).toBe('Complet : 1 h 05 au milieu');
});

it("l'attente du milieu, par moyen et par moment, tous arrêts mélangés", () => {
  expect(enAttente(30, 2, 22)).toEqual({ mois: 1320, journees: 2.75 });
  // Trois attentes à Siporex, deux à Abobo : aucun trajet n'est complet, mais l'attente du gbaka l'est.
  const liste = cinq().map((t, i) => ({ ...t, attente: [5, 8, 12, 20, 45][i]!, ...(i > 2 && { de: 'Abobo', depart: 'Gare' }) }));
  const avec = { ...nos, ...publiables(liste) };
  expect(nosTemps(avec, regles, '2027-01-10')).toEqual([]);
  expect(nosAttentes(avec, regles, '2027-01-10')).toMatchObject([{ moyen: 'Gbaka', moment: 'matin', milieu: 12, mini: 5, maxi: 45, combien: 5, jours: 2, arrets: 2, ancien: false }]);
  expect(listeTrajets(temps, avec, [], nosAttentes(avec, regles, '2027-01-10')).at(-1)).toMatchObject({ nom: "L'attente, gbaka, le matin", sorte: 'Notre relevé', lien: '#attente' });
  expect(nosAttentes({ ...nos, ...publiables(cinq({ moyen: 'Voiture ou moto à moi' })) }, regles, '2027-01-10')).toEqual([]);
  expect(nosAttentes({ ...nos, ...publiables(liste.slice(1)) }, regles, '2027-01-10')).toEqual([]);
  for (const m of nos.attendre) expect(nos.moyens).toContain(m);
});

it('chaque attente racontée garde son article', () => {
  const { cas, pinasse, sources } = temps.attentes_vues;
  expect(cas.map((c) => net(attenteVue(c)))).toEqual(["jusqu'à 5 h", 'plus de 1 h', 'plus de 1 h', '1 h ou plus', 'plus de 45 min', 'au moins 30 min']);
  expect([...cas.map((c) => c.source), pinasse.source].sort()).toEqual(sources.map((_, i) => i));
  for (const c of cas) expect(sources[c.source]!.date!.slice(0, 4)).toBe(c.quand.slice(0, 4));
});

it('le soir, le trajet cherché est le retour', () => {
  const avec: NosTrajets = { ...nos, ...publiables(cinq({ de: 'Plateau', vers: 'Yopougon', heure: '18:00' })) };
  const [y] = aChronometrer(avec, nosTemps(avec, regles, '2027-01-10'));
  expect(y).toMatchObject({ nom: 'Yopougon, Plateau', combien: 5 });
  expect(y!.temps.map((t) => t.publie?.milieu ?? null)).toEqual([null, null, 65]);
});

it('la liste du site : des temps publiés, et les nôtres seulement avec les règles', () => {
  const liste = listeTrajets(temps, nos, nosTemps(nos, regles, '2026-12-28'));
  expect(new Set(liste.map((l) => l.id)).size).toBe(liste.length);
  expect(net(liste[0]!.valeur)).toBe('33 min');
  const avec: NosTrajets = { ...nos, ...publiables(cinq()) };
  expect(listeTrajets(temps, avec, nosTemps(avec, regles, '2027-01-10')).at(-1)).toMatchObject({ nom: 'De Yopougon au Plateau, le matin', sorte: 'Notre relevé' });
});

it('dix trajets différents, entre des communes de la fiche', () => {
  expect(new Set(nos.cherches.map((c) => [c.de, c.vers].sort().join())).size).toBe(10);
  for (const c of nos.cherches) for (const n of [c.de, c.vers]) expect(communes, n).toContain(n);
});

it("du téléphone au site : vérifié, ajouté une seule fois, sans l'heure exacte", () => {
  const site = join(dossier, 'nos.json');
  const recu = join(dossier, 'recu.csv');
  const recevoir = (...plus: string[]) => execFileSync('python3', ['-B', 'outils/trajets.py', recu, '--dans', site, ...plus], { encoding: 'utf8' });
  const lire = (): NosTrajets => JSON.parse(readFileSync(site, 'utf8'));
  // Des dates déjà passées, quel que soit le jour du test.
  const passes = cinq().map((t, i) => ({ ...t, date: `2026-12-${14 + (i % 2)}` }));
  writeFileSync(site, JSON.stringify({ ...nos, trajets: [] }));
  writeFileSync(recu, fichierDesTrajets([...passes, { ...passes[0]!, id: 'faux', vers: 'Yopougon' }]));
  expect(recevoir()).toContain('Yopougon > Plateau, matin, Gbaka : 5 trajets, 2 jours, 65 min au milieu');
  expect(lire().trajets).toEqual([]);
  expect(recevoir('--garder')).toContain('5 nouveaux, 0 déjà là, 1 refusés');
  expect(recevoir('--garder')).toContain('0 nouveaux, 5 déjà là');
  expect(JSON.stringify(lire())).not.toMatch(/06:40|1799000000000/);
  expect(nosTemps(lire(), regles, '2026-12-28')).toMatchObject([{ milieu: 65, combien: 5 }]);
});
