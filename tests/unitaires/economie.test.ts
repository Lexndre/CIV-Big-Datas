import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { MOTS, SECTEURS, arrondir, enPrixDe, listeEconomie, resteDesSecteurs } from '../../src/domaines/economie';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

const somme = (nombres: number[]) => nombres.reduce((t, n) => t + n, 0);

it('une ligne par année, sans trou, et des séries qui se confirment', async () => {
  const { annees } = await charger('economie');
  const { liste } = annees;
  expect(liste.map((a) => a.annee)).toEqual(liste.map((_, i) => 1960 + i));
  for (const [i, a] of liste.entries()) {
    if (i === 0) continue;
    const avant = liste[i - 1]!;
    expect(Math.abs((a.prix / avant.prix - 1) * 100 - a.inflation!), `prix ${a.annee}`).toBeLessThan(0.12);
    // La population déduite des deux mesures du PIB grandit chaque année, sans saut.
    const habitants = (x: typeof a) => x.pib / x.par_habitant;
    expect(habitants(a) / habitants(avant), `habitants ${a.annee}`).toBeGreaterThan(1);
    expect(habitants(a) / habitants(avant), `habitants ${a.annee}`).toBeLessThan(1.07);
  }
  const base = liste.find((a) => a.annee === annees.base)!;
  expect(base.par_habitant).toBe(base.par_habitant_constant);
});

it('les secteurs sont complets, ou absents', async () => {
  const { annees } = await charger('economie');
  for (const a of annees.liste) {
    const absents = SECTEURS.filter(({ id }) => a[id] === undefined).length;
    expect(absents, `${a.annee}`).toBe(a.annee >= 1996 && a.annee <= 2014 ? 3 : 0);
    if (absents) continue;
    expect(resteDesSecteurs(a), `${a.annee}`).toBeGreaterThan(-0.3);
    expect(resteDesSecteurs(a), `${a.annee}`).toBeLessThan(9);
  }
});

it("le déficit et la dette de l'État se recalculent", async () => {
  const { annees, etat, budget } = await charger('economie');
  expect(etat.liste.map((e) => e.annee)).toEqual(etat.liste.map((_, i) => 2007 + i));
  for (const e of etat.liste) {
    const pib = annees.liste.find((a) => a.annee === e.annee)?.pib;
    if (!pib || e.depenses === null) continue;
    expect(Math.abs(((e.depenses - e.recettes!) / pib) * 100 - e.deficit), `déficit ${e.annee}`).toBeLessThan(0.3);
    expect(Math.abs(((e.dette_exterieure! + e.dette_interieure!) / pib) * 100 - e.dette!), `dette ${e.annee}`).toBeLessThan(1);
  }
  expect(etat.liste.at(-1)).toMatchObject({ annee: budget.annee, budget: budget.total });
  for (const liste of [budget.ressources, budget.depenses, budget.domaines]) expect(somme(liste.map((p) => p.part))).toBeCloseTo(100, 5);
});

it("l'argent d'avant se compte en prix d'aujourd'hui", async () => {
  const { liste } = (await charger('economie')).annees;
  const [avant, apres] = [liste.find((a) => a.annee === 1990)!, liste.at(-1)!];
  expect(enPrixDe(1000, apres, apres)).toBe(1000);
  expect(arrondir(enPrixDe(1000, avant, apres))).toBe(3300);
  expect(arrondir(24_843)).toBe(24_800);
});

it('la recherche trouve les chiffres et explique les mots', async () => {
  const liste = listeEconomie(await charger('economie'));
  expect(new Set([...liste, ...MOTS].map((e) => e.id)).size).toBe(liste.length + MOTS.length);
  const matiere = await CHARGEMENTS[0]!();
  const trouver = (q: string, groupe: string) => chercherPartout(matiere, q).find((g) => g.nom === groupe)?.resultats ?? [];
  expect(trouver('inflation 1994', 'Économie')[0]).toMatchObject({ nom: 'Inflation 1994\u00a0: 26,1\u00a0%', lien: '/economie?annee=1994#annee' });
  expect(trouver('dette 2025', 'Économie')[0]!.lien).toBe('/economie?budget=2025#etat');
  expect(trouver('dollar 1993', 'Économie')[0]!.lien).toBe('/economie?depuis=1993#valeur');
  expect(trouver('déficit', 'Mots expliqués')[0]!.lien).toBe('/economie#mot-deficit');
});
