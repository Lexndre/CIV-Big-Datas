import { expect, it } from 'vitest';
import { ouvrirAbidjan } from '../../src/carte/abidjan';
import { charger } from '../../src/data/chargement';
import { CIBLES, bilanDuCarnet, fichierDuCarnet, listeQuartier, marcher, nosCoupures, nouveauCarnet, ordures, relireCarnet, semaineDEcole, verifierCoupure } from '../../src/domaines/quartier';

const [quartier, aPied, nos, { regles }, questionnaires, stats, { communes, quartiers }] = await Promise.all([charger('quartier'), charger('a-pied'), charger('nos-coupures'), charger('releves'), charger('questionnaires'), charger('stats-communes'), ouvrirAbidjan()]);
const noms = communes.map((c) => c.nom);
const simple = (t: string) => t.replace(/\s/g, ' ');

it('les treize communes et tous les quartiers de la carte ont leurs temps à pied', () => {
  expect(aPied.communes.map((c) => c.nom).toSorted()).toEqual(noms.toSorted());
  const connus = new Set(quartiers.map((q) => q.id));
  for (const q of aPied.quartiers) {
    expect(connus.has(q.id), q.nom).toBe(true);
    for (const { id } of CIBLES) if (q.minutes[id] !== null) expect(q.minutes[id], q.nom).toBeGreaterThanOrEqual(0);
  }
});

it('les pages de communes reprennent les mêmes temps et les mêmes endroits à risque', () => {
  const valeurs = (id: string) => stats.flatMap((t) => t.indicateurs).find((i) => i.id === id)!.valeurs;
  for (const c of aPied.communes) {
    expect(valeurs('trajet-ecole')[c.nom], c.nom).toBe(c.milieu.ecole);
    expect(valeurs('trajet-soin')[c.nom], c.nom).toBe(c.milieu.sante);
  }
  expect(valeurs('sites-pluie')).toEqual(Object.fromEntries(quartier.pluie.communes.map((c) => [c.nom, c.sites])));
});

it('les plaintes par zone redonnent le total', () => {
  expect(quartier.bruit.zones.reduce((t, z) => t + z.plaintes, 0)).toBe(quartier.bruit.plaintes);
});

it('les calculs', () => {
  expect(semaineDEcole(6, false)).toBe(1);
  expect(semaineDEcole(6, true)).toBe(2);
  expect(simple(marcher(91))).toBe('plus de 1 h 30');
  expect(marcher(null)).toBe('n.d.');
  expect(ordures(quartier.ordures, 5_000_000)).toEqual([0.9, 1]);
});

it('une coupure écrite après coup peut passer minuit', () => {
  const s = { quoi: 'courant', date: '2027-01-04', debut: '22:30', fin: '01:00' };
  expect(verifierCoupure(s, '2027-01-05')).toEqual({ coupure: { quoi: 'courant', date: '2027-01-04', heure: '22:30', minutes: 150 } });
  expect(Object.keys((verifierCoupure({ ...s, quoi: '', date: '2027-01-06', fin: '22:30' }, '2027-01-05') as { erreurs: object }).erreurs)).toEqual(['quoi', 'date', 'fin']);
});

it('le carnet se relit, même abîmé, et se télécharge même vide', () => {
  const carnet = { ...nouveauCarnet('abc', '2027-01-01'), commune: 'Abobo', quartier: 'Avocatier', encours: { eau: 5 } };
  expect(relireCarnet(JSON.stringify({ ...carnet, coupures: [null, { id: 'x' }] }))).toEqual(carnet);
  expect(relireCarnet('non')).toBeNull();
  expect(fichierDuCarnet(carnet, '2027-01-28').split('\r\n')[1]).toBe('abc;2027-01-01;2027-01-28;Abobo;Avocatier;rien;2027-01-28;;;;');
  expect(bilanDuCarnet([], '2027-01-01', '2027-01-28').jours).toBe(28);
});

it('une commune se publie seulement avec assez de carnets assez longs', () => {
  const { carnets: assez, jours, vitesses } = regles.coupures;
  expect([assez, jours, vitesses]).toEqual([5, 28, 10]);
  const carnet = (id: number, au: string) => ({ id: String(id), commune: 'Abobo', quartier: 'Avocatier', du: '2027-01-01', au, coupures: [{ quoi: 'courant' as const, date: '2027-01-02', minutes: 60 * id }] });
  const longs = [1, 2, 3, 4, 5].map((n) => carnet(n, '2027-01-30'));
  const abobo = (carnets: typeof longs) => nosCoupures({ ...nos, carnets }, regles).find((c) => c.commune === 'Abobo')!;
  expect(abobo(longs).heures).toEqual({ courant: 3, eau: 0 });
  expect(abobo([...longs.slice(0, 4), carnet(9, '2027-01-10')])).toMatchObject({ carnets: 4, heures: null, mbps: null });
  expect(nosCoupures(nos, regles).map((c) => c.commune)).toEqual(expect.arrayContaining(nos.cherchees));
});

it('chaque ligne du catalogue a sa source, et le questionnaire propose les mêmes réseaux', () => {
  const lignes = listeQuartier({ quartier, aPied });
  expect(new Set(lignes.map((l) => l.id)).size).toBe(lignes.length);
  for (const l of lignes) expect(l.preuve.sources.length, l.id).toBeGreaterThan(0);
  const reseaux = questionnaires.questionnaires.find((q) => q.id === 'quartier')!.questions.find((q) => q.id === 'operateur')!.choix!;
  expect(reseaux).toEqual(expect.arrayContaining(nos.reseaux));
});
