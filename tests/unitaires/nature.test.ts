import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { MOTS as MOTS_CULTURE } from '../../src/domaines/culture';
import { MESURES, MOTS, TERRES, centCarres, derniereAnnee, lireAnnee, listeNature, partPerdue, resumer, surface } from '../../src/domaines/nature';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

it('chaque ville a douze mois, et les saisons sont à leur place', async () => {
  const { climat } = await charger('nature');
  for (const v of climat.villes) {
    expect([v.pluie.length, v.chaleur.length], v.nom).toEqual([12, 12]);
    for (const t of v.chaleur) expect(t).toBeGreaterThan(20);
  }
  const de = (id: string) => resumer(climat.villes.find((v) => v.id === id)!);
  // Au sud, juin est le plus mouillé et août fait une pause. Au nord, c'est août.
  expect(de('abidjan')).toMatchObject({ mouille: 5, sec: 0, total: 1421 });
  expect(de('korhogo')).toMatchObject({ mouille: 7, sec: 11 });
  const abidjan = climat.villes[0]!.pluie;
  expect(abidjan[7]).toBeLessThan(abidjan[5]! / 4);
});

it('les séries tiennent dans leur courbe, avec leurs records', async () => {
  const nature = await charger('nature');
  for (const m of MESURES) for (const v of nature[m.id].valeurs) {
    expect(v, m.id).toBeGreaterThanOrEqual(m.bornes[0]);
    expect(v, m.id).toBeLessThanOrEqual(m.bornes[1]);
  }
  expect([nature.chaleur.debut_serie, derniereAnnee(nature.chaleur)]).toEqual([1901, 2024]);
  const a = lireAnnee(nature.chaleur, 2024);
  expect(a.haut).toEqual({ annee: 2024, valeur: 27.38 });
  expect(a.ecart).toBeCloseTo(0.94, 1);
  expect(lireAnnee(nature.pluie, 1983).bas).toEqual({ annee: 1983, valeur: 931 });
});

it('la forêt recule chaque année, de plus de la moitié depuis 1990', async () => {
  const { foret } = await charger('nature');
  foret.valeurs.slice(1).forEach((v, i) => expect(v).toBeLessThan(foret.valeurs[i]!));
  expect(partPerdue(foret)).toBeCloseTo(54.5, 1);
  expect(partPerdue(foret, 0)).toBe(0);
  expect((foret.inventaire.surface / foret.pays) * 100).toBeCloseTo(foret.inventaire.part, 1);
});

it('cent carrés, ni plus ni moins, et les trois sortes de terres refont le pays', async () => {
  const { sol, foret } = await charger('nature');
  for (const t of TERRES) expect(centCarres(sol.couvertures.map((c) => c[t.id])).reduce((a, b) => a + b), t.nom).toBe(100);
  for (const c of sol.couvertures) expect(Math.abs(c.parcs + c.classees + c.campagne - c.pays), c.nom).toBeLessThanOrEqual(2);
  expect(sol.couvertures.reduce((t, c) => t + c.pays, 0)).toBeCloseTo(foret.pays, -1);
  expect(sol.couvertures.find((c) => c.id === 'foret')!.pays).toBe(foret.inventaire.surface);
  expect(centCarres([1, 1, 1])).toEqual([34, 33, 33]);
});

it('8 parcs et 10 réserves, du plus grand au plus petit', async () => {
  const { parcs } = await charger('nature');
  for (const [genre, combien] of [['parc', 8], ['reserve', 10]] as const) {
    const surfaces = parcs.liste.filter((p) => p.genre === genre).map((p) => p.hectares);
    expect(surfaces).toHaveLength(combien);
    expect(surfaces).toEqual(surfaces.toSorted((a, b) => b - a));
  }
  // L'Office des parcs annonce 2 250 895 hectares : à 1 % près.
  expect(Math.abs(parcs.liste.reduce((t, p) => t + p.hectares, 0) / 2_250_895 - 1)).toBeLessThan(0.01);
  expect([surface(550), surface(1_149_150)]).toEqual(['550\u00a0hectares', '11\u00a0492\u00a0km²']);
});

it('la recherche trouve la pluie, les parcs, les arbres et les mots', async () => {
  const liste = listeNature(await charger('nature'));
  const tous = [...liste, ...MOTS, ...MOTS_CULTURE];
  expect(new Set(tous.map((e) => e.id)).size).toBe(tous.length);
  const matiere = await CHARGEMENTS[0]!();
  const trouver = (q: string, groupe = 'Nature et climat') => chercherPartout(matiere, q).find((g) => g.nom === groupe)?.resultats ?? [];
  expect(trouver('pluie korhogo')[0]!.lien).toBe('/nature?ville=korhogo&mois=8#mois');
  expect(trouver('parc banco')[0]!.lien).toBe('/nature?parc=parc-banco#parcs');
  expect(trouver('fromager')[0]!.nom).toBe('Fromager\u00a0: 25 parcelles sur 100');
  expect(trouver('déforestation')[0]!.lien).toBe('/nature#foret');
  expect(trouver('harmattan', 'Mots expliqués')[0]!.lien).toBe('/nature#mot-harmattan');
});
