import { surLesPages } from './trouver';
import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { MOTS as MOTS_COMMERCE } from '../../src/domaines/commerce';
import { MOTS, PARCOURS, dansJours, joue, jourEnClair, joursFeries, listeCulture, prochain, raconter, titresDe } from '../../src/domaines/culture';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

/** Le dimanche de Pâques, par le calcul de Meeus. */
function paques(a: number): number {
  const [b, c, d] = [a % 19, Math.floor(a / 100), a % 100];
  const g = (19 * b + c - Math.floor(c / 4) - Math.floor((c - Math.floor((c + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (c % 4) + 2 * Math.floor(d / 4) - g - (d % 4)) % 7;
  const m = Math.floor((b + 11 * g + 22 * l) / 451);
  const n = g + l - 7 * m + 114;
  return Date.UTC(a, Math.floor(n / 31) - 1, (n % 31) + 1);
}
const plus = (temps: number, jours: number) => new Date(temps + jours * 86_400_000).toISOString().slice(0, 10);

it('le calendrier : les mêmes années partout, et les fêtes chrétiennes suivent Pâques', async () => {
  const { feries } = await charger('culture');
  const annees = feries.jours[0]!.dates.map((d) => d.slice(0, 4));
  expect(feries.jours).toHaveLength(14);
  for (const j of feries.jours) expect(j.dates.map((d) => d.slice(0, 4)), j.id).toEqual(annees);
  const dates = (id: string) => feries.jours.find((j) => j.id === id)!.dates;
  for (const [id, ecart] of [['lundi-de-paques', 1], ['ascension', 39], ['pentecote', 50]] as const) expect(dates(id), id).toEqual(annees.map((a) => plus(paques(Number(a)), ecart)));
  // La Tabaski tombe environ 70 jours après la fin du ramadan.
  dates('tabaski').forEach((d, i) => {
    const jours = (Date.parse(d) - Date.parse(dates('ramadan')[i]!)) / 86_400_000;
    expect(jours).toBeGreaterThan(65);
    expect(jours).toBeLessThan(72);
  });
});

it('le prochain jour férié, même quand deux fêtes tombent ensemble', async () => {
  const jours = joursFeries(await charger('culture'));
  expect(prochain(jours, '2026-12-26')).toMatchObject({ dans: 6, date: '2027-01-01' });
  expect(prochain(jours, '2027-05-17')).toMatchObject({ dans: 0, fetes: [{ nom: 'Lundi de Pentecôte' }, { nom: 'Tabaski', lune: true }] });
  expect(prochain(jours, '2029-01-01')).toBeNull();
  expect(jours.find((j) => j.id === 'ramadan' && j.date.startsWith('2028'))!.lundi).toBe(true);
  expect(jours.find((j) => j.id === 'tabaski' && j.date.startsWith('2026'))!.lune).toBe(false);
  expect(jourEnClair('2027-01-01')).toBe('vendredi 1er\u00a0janvier 2027');
  expect([0, 1, 6].map(dansJours)).toEqual(["Aujourd'hui", 'Demain', 'Dans 6\u00a0jours']);
});

it('la CAN : 26 participations, 111 matchs et trois titres', async () => {
  const { can, mondial } = await charger('culture');
  const jouees = can.editions.filter(joue);
  const total = (cle: 'gagnes' | 'nuls' | 'perdus' | 'pour' | 'contre') => jouees.reduce((s, e) => s + e.bilan![cle], 0);
  expect(jouees).toHaveLength(26);
  expect([total('gagnes'), total('nuls'), total('perdus'), total('pour'), total('contre')]).toEqual([51, 29, 31, 162, 117]);
  expect(can.editions.filter((e) => e.resultat === 'champions').map((e) => e.annee)).toEqual([1992, 2015, 2023]);
  for (const e of can.editions) {
    expect(Boolean(e.finale), String(e.annee)).toBe(['champions', 'finalistes'].includes(e.resultat));
    expect(e.finie - e.annee).toBeLessThanOrEqual(1);
    expect(PARCOURS[e.resultat]).toBeTruthy();
  }
  for (const e of mondial.editions) for (const m of e.matchs) expect(m.score).toMatch(/^\d-\d$/);
});

it('les clubs : un champion par an, et 67 titres en tout', async () => {
  const culture = await charger('culture');
  const { championnat, coupes } = culture;
  const nombres = championnat.clubs.map((c) => titresDe(culture, c.id).length);
  expect(nombres).toEqual([30, 17, 6, 3, 3, 2, 2, 1, 1, 1, 1]);
  expect(nombres.reduce((a, b) => a + b)).toBe(championnat.champions.length);
  for (const c of coupes.liste) expect(championnat.clubs.some((x) => x.id === c.club), c.club).toBe(true);
});

it('chaque année a une capitale et une histoire', async () => {
  const culture = await charger('culture');
  for (let a = 1893; a <= 2026; a++) expect(raconter(culture, a).date.annee).toBeLessThanOrEqual(a);
  expect(raconter(culture, 1899).capitale).toBe('Grand-Bassam');
  expect(raconter(culture, 1950)).toMatchObject({ capitale: 'Abidjan', champion: null, can: null });
  expect(raconter(culture, 1960)).toMatchObject({ champion: 'USC Bassam', date: { nom: "L'indépendance" } });
  expect(raconter(culture, 1992).date.nom).toBe("Les Éléphants champions d'Afrique");
  expect(raconter(culture, 2024)).toMatchObject({ champion: 'FC San-Pédro', can: { annee: 2023 } });
  expect(raconter(culture, 2020).date.annee).toBe(2020);
});

it('la recherche trouve les fêtes, les clubs, les plats et les mots', async () => {
  const liste = listeCulture(await charger('culture'));
  const tous = [...liste, ...MOTS, ...MOTS_COMMERCE];
  expect(new Set(tous.map((e) => e.id)).size).toBe(tous.length);
  const matiere = await CHARGEMENTS[0]!();
  const trouver = (q: string, ...pages: string[]) => surLesPages(matiere, q, ...(pages.length ? pages : ['Sport', 'Fêtes et traditions', 'Manger et boire', 'Musique et cinéma', 'Peuples et langues']));
  expect(trouver('tabaski 2027')[0]!.lien).toBe('/traditions?jours=2027#feries');
  expect(trouver('champion 1976')[0]!.nom).toContain('SC Gagnoa');
  expect(trouver('zaouli')[0]!.lien).toBe('/traditions#zaouli');
  expect(chercherPartout(await CHARGEMENTS[1]!(), 'kedjenou').find((g) => g.nom === 'Fiches')!.resultats[0]!.lien).toBe('/manger/kedjenou');
  expect(trouver('can 2015')[0]!.nom).toContain('Champions');
  expect(trouver('tirs au but', 'Mots expliqués')[0]!.lien).toBe('/sport#mot-tirs-au-but');
});
