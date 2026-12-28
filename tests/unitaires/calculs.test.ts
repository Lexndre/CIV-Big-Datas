import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { MOTS, budgetParJour, etatParPersonne, grandeSomme, habitants, journees, listeCalculs, parcours, partages, preuveDuCalcul, preuveDuPib } from '../../src/domaines/calculs';
import { MOTS as MOTS_ECONOMIE } from '../../src/domaines/economie';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

const bases = async () => ({ economie: await charger('economie'), travail: await charger('travail'), smig: (await charger('prix-officiels')).smig });

it('le PIB par jour se refait à la main', async () => {
  const { economie } = await bases();
  const jours = journees(economie);
  const fin = jours.at(-1)!;
  // 58 061,1 milliards ÷ 32,71 millions ÷ 365
  expect(fin.annee).toBe(2025);
  expect(fin.jour).toBeCloseTo((58_061.1e9 / 32_711_566 / 365), 0);
  expect(fin.jour).toBeCloseTo(fin.epoque, 6);
  expect(fin.seconde).toBeCloseTo(58_061.1e9 / 365 / 86_400, 0);
  // 1960, avec l'argent de l'époque : 36 456 F par an.
  expect(jours[0]!.epoque).toBeCloseTo(99.88, 2);
  expect(jours[0]!.ecart).toBeNull();
  // Recaler les prix ne change pas le rapport entre deux années.
  const [a, b] = [economie.annees.liste[18]!, economie.annees.liste.at(-1)!];
  expect(jours[18]!.jour / fin.jour).toBeCloseTo(a.par_habitant_constant / b.par_habitant_constant, 9);
});

it('les habitants du calcul sont bien ceux du pays', async () => {
  const { economie } = await bases();
  const { annees } = await charger('population');
  for (const p of annees.liste) {
    const a = economie.annees.liste.find((x) => x.annee === p.annee);
    if (a) expect(Math.abs(habitants(a) / p.habitants - 1), String(p.annee)).toBeLessThan(0.002);
  }
});

it('retrouve le record, le creux et le retour', async () => {
  const p = parcours(journees((await bases()).economie));
  expect([p.sommet.annee, p.creux.annee, p.pareil?.annee, p.retour]).toEqual([1978, 2007, 1981, 2032]);
  expect(p.rythme).toBeCloseTo(0.0322, 4);
});

it('partage la journée entre ceux qui travaillent, et la compare à deux salaires', async () => {
  const parts = Object.fromEntries(partages(await bases()).map((p) => [p.id, Math.round(p.part)]));
  expect(parts).toEqual({ travailleur: 11_611, habitant: 4863, fonctionnaire: 12_030, smig: 2466 });
});

it("l'argent de l'État par personne s'arrête aux années finies", async () => {
  const { economie } = await bases();
  const liste = etatParPersonne(economie);
  expect([liste[0]!.annee, liste.at(-1)!.annee]).toEqual([2007, 2025]);
  const fin = liste.at(-1)!;
  expect([Math.round(fin.budget), Math.round(fin.impots!), Math.round(fin.dette! / 1000)]).toEqual([1285, 715, 1013]);
  // La dette en milliards, partagée, redonne la même chose que la part du PIB.
  const e = economie.etat.liste.find((x) => x.annee === 2025)!;
  expect(((e.dette_exterieure! + e.dette_interieure!) * 1e9) / habitants(economie.annees.liste.at(-1)!) / fin.dette!).toBeCloseTo(1, 2);
  const { total, attendus, depenses } = budgetParJour(economie);
  expect(depenses.reduce((t, d) => t + d.part, 0)).toBeCloseTo(total, 6);
  expect(attendus).toBeGreaterThan(34e6);
  expect(attendus).toBeLessThan(35e6);
});

it('écrit les grandes sommes simplement', () => {
  expect([999_999, 1_841_105, 2_000_000, 159_071_000_000, 1_500_000_000].map(grandeSomme)).toEqual(['999 999 F', '1,8 million F', '2 millions F', '159 milliards F', '1,5 milliard F'].map((s) => s.replaceAll(' ', '\u00a0')));
});

it('un calcul garde la note la plus faible et toutes ses sources', async () => {
  const { economie, travail } = await bases();
  const p = preuveDuCalcul({ ...economie.annees, fiabilite: 'B' }, { ...travail.emploi, fiabilite: 'D' });
  expect(p.fiabilite).toBe('D');
  expect(p.sources.length).toBe(new Set([...economie.annees.sources, ...travail.emploi.sources].map((s) => s.adresse)).size);
  expect(preuveDuPib(economie).sources).toHaveLength(4);
});

it('tout se retrouve par la recherche, marqué comme notre calcul', async () => {
  const liste = listeCalculs(await bases());
  expect(new Set(liste.map((c) => c.id)).size).toBe(liste.length);
  expect(new Set(liste.map((c) => c.sorte))).toEqual(new Set(['Notre calcul']));
  expect(JSON.stringify(liste)).not.toMatch(/NaN|undefined|Infinity/);
  const mots = new Set<string>(MOTS_ECONOMIE.map((m) => m.nom));
  for (const m of MOTS) expect(mots.has(m.nom), m.nom).toBe(false);
  const matiere = await CHARGEMENTS[0]!();
  const trouver = (demande: string) => chercherPartout(matiere, demande).find((g) => g.nom === 'Nos calculs')?.resultats ?? [];
  expect(trouver('pib par jour 1978')[0]).toMatchObject({ lien: '/calculs?annee=1978#journee' });
  expect(trouver('dette par personne')[0]?.lien).toMatch(/^\/calculs\?etat=2025#etat/);
});
