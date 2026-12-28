import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { SECONDES, depuisMinuit, dire, jadis, listeJour, parPersonne, rythme, rythmes, uneJournee, type BasesDuJour } from '../../src/domaines/jour';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

const bases = async (): Promise<BasesDuJour> => ({
  economie: await charger('economie'),
  population: await charger('population'),
  logement: await charger('logement'),
  telephone: await charger('telephone'),
  agriculture: await charger('agriculture'),
  commerce: await charger('commerce-exterieur'),
  nature: await charger('nature'),
  travail: await charger('travail'),
});

it('une journée se refait à la main', async () => {
  const b = await bases();
  const jour = Object.fromEntries(uneJournee(b).map((x) => [x.id, x.jour]));
  expect(jour.naissances).toBeCloseTo((31_934_230 * 31.6) / 1000 / 365, 4);
  // 331 996 000 m³ d'eau facturés, à 1 000 litres
  expect(jour.eau).toBeCloseTo((331_996_000 * 1000) / 365, 0);
  // 14 720 GWh, en kWh
  expect(jour.courant).toBeCloseTo(14_720e6 / 365, 0);
  expect(jour.cacao).toBeCloseTo(1_890_442 / 365, 4);
  expect(jour.ventes).toBeCloseTo(17_126.9e9 / 365, 0);
  // 38 550 − 37 741 km², en hectares
  expect(jour.foret).toBeCloseTo(80_900 / 365, 4);
});

it('les appels couvrent bien trois mois', async () => {
  const b = await bases();
  const { usages } = b.telephone;
  // Du 1er juillet au 30 septembre : 92 jours.
  expect(usages.debut).toBe('2026-09-30');
  expect(uneJournee(b).find((x) => x.id === 'appels')!.jour).toBeCloseTo(usages.minutes / 92, 0);
});

it('les grands nombres se disent court, avec la bonne unité', () => {
  const lire = (n: number, unite: string) => Object.values(dire(n, unite)).join(' ').replace(/\s/g, ' ');
  expect(lire(909_578_082, 'litres')).toBe('910 millions de litres');
  expect(lire(1_955_100_000, 'francs')).toBe('2 milliards de francs');
  expect(lire(1_677_000, 'kWh')).toBe('1,7 million de kWh');
  expect(lire(1.92, 'bébés')).toBe('1,9 bébé');
  expect(lire(0.4, 'tonnes')).toBe('400 kilos');
  expect(lire(0.154, 'hectares')).toBe('1 540 mètres carrés');
});

it('les rythmes vont du plus rapide au plus lent', async () => {
  const b = await bases();
  const liste = rythmes(b);
  expect(liste.map((r) => r.secondes)).toEqual(liste.map((r) => r.secondes).toSorted((x, y) => x - y));
  expect(liste.find((r) => r.id === 'naissance')!.secondes).toBeCloseTo(SECONDES / 2764.72, 2);
  const dit = (s: number) => rythme(s).replace(/\s/g, ' ');
  expect([dit(1), dit(31.2), dit(59.6), dit(130), dit(185), dit(1169)]).toEqual(['1 seconde', '31 secondes', '1 min', '2 min 10', '3 min 05', '19 min']);
});

it('la part de chacun ne vaut jamais zéro', async () => {
  for (const p of parPersonne(await bases())) expect(p.valeur, p.nom).not.toMatch(/^0\D*$/);
});

it('les journées depuis 1960, et le cacao depuis 1961', async () => {
  const liste = jadis(await bases());
  expect(liste[0]).toMatchObject({ annee: 1960, cacao: null });
  expect(liste.slice(1).every((x) => x.cacao !== null)).toBe(true);
  expect(liste.at(-1)!.cacao).toBeCloseTo(1_890_442 / 365, 4);
});

it("le compteur repart à minuit, à l'heure d'Abidjan", () => {
  expect(depuisMinuit(Date.parse('2026-12-28T00:00:00Z'))).toBe(0);
  expect(depuisMinuit(Date.parse('2026-12-28T12:00:01Z'))).toBe(43_201);
});

it('la recherche mène à la journée du pays', async () => {
  const liste = listeJour(await bases());
  expect(new Set(liste.map((c) => c.id)).size).toBe(liste.length);
  const matiere = await CHARGEMENTS[0]!();
  const trouver = (demande: string) => chercherPartout(matiere, demande).find((g) => g.nom === 'Nos calculs')?.resultats ?? [];
  expect(trouver('cacao par jour')[0]?.lien).toBe('/calculs#jour');
  expect(trouver('naissances par jour 1980')[0]?.lien).toBe('/calculs?jadis=1980#jadis');
});
