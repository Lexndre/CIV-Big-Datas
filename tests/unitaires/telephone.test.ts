import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { MOTS as MOTS_CULTURE } from '../../src/domaines/culture';
import { MOTS as MOTS_NATURE } from '../../src/domaines/nature';
import { DUREES, MESURES, MOTS, QUESTIONS, comptesEcrits, duree, forfaitsDe, frais, gros, listeTelephone, meilleur, parMois, resumerService, signe, volume } from '../../src/domaines/telephone';
import { enPart } from '../../src/domaines/outils';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

it('les opérateurs font bien le total, aujourd\'hui et un an plus tôt', async () => {
  const { operateurs } = await charger('telephone');
  for (const s of operateurs.services) {
    expect(s.operateurs.reduce((t, o) => t + o.nombre, 0), s.nom).toBe(s.total);
    expect(s.operateurs.reduce((t, o) => t + o.avant, 0), s.nom).toBe(s.avant);
  }
  const de = (id: string) => resumerService(operateurs.services.find((s) => s.id === id)!);
  // Les hausses que l'ARTCI écrit elle-même.
  expect(operateurs.services.map((s) => enPart(de(s.id).hausse))).toEqual(['0,8', '11,2', '59,9', '13,6'].map((t) => `${t}\u00a0%`));
  expect(de('mobile')).toMatchObject({ premier: { id: 'orange' }, progres: { id: 'moov' }, gagnes: 443_572 });
  expect(de('maison')).toMatchObject({ progres: { id: 'mtn' } });
});

it('les séries vont jusqu\'au bout, face au monde', async () => {
  const t = await charger('telephone');
  for (const m of MESURES) {
    const { valeurs, monde } = t[m.id];
    expect(monde).toHaveLength(valeurs.length);
    for (const v of [...valeurs, ...monde]) if (v !== null) expect(v >= m.bornes[0] && v <= m.bornes[1], m.id).toBe(true);
  }
});

it('partout, les hommes sont mieux équipés que les femmes', async () => {
  const { gens } = await charger('telephone');
  expect(gens.lieux).toHaveLength(17);
  for (const l of gens.lieux) for (const q of QUESTIONS) expect(l[q.id][0], `${l.nom} ${q.id}`).toBeLessThanOrEqual(l[q.id][1]);
});

it('trouve le meilleur forfait pour un budget', async () => {
  const { forfaits } = await charger('telephone');
  const [orange, mtn, moov] = forfaits as [(typeof forfaits)[0], (typeof forfaits)[0], (typeof forfaits)[0]];
  const [courts, semaine, mois] = DUREES;
  expect(meilleur(forfaitsDe(orange.liste, semaine), 1000)).toMatchObject({ go: 4, prix: 1000 });
  expect(meilleur(forfaitsDe(mtn.liste, mois), 5000)).toMatchObject({ go: 7.2 });
  expect(meilleur(forfaitsDe(moov.liste, courts), 499)).toMatchObject({ go: 0.65, prix: 200 });
  expect(meilleur(forfaitsDe(mtn.liste, semaine), 999)).toBeNull();
  // À volume égal, le moins cher. Et chaque forfait est dans une seule durée.
  expect(meilleur([{ prix: 300, go: 1, jours: 1, note: null }, { prix: 200, go: 1, jours: 1, note: null }], 500)!.prix).toBe(200);
  for (const o of forfaits) expect(DUREES.reduce((n, d) => n + forfaitsDe(o.liste, d).length, 0)).toBe(o.liste.length);
});

it('calcule les frais, les moyennes, et écrit les grands nombres', async () => {
  expect([frais(10_000, 1), frais(10_000, 0), frais(10_000, null)]).toEqual([100, 0, null]);
  const m = parMois(await charger('telephone'));
  expect(duree(m.minutes)).toBe('1\u00a0h\u00a033');
  expect([Math.round(m.sms), volume(m.goMobile), Math.round(m.goMaison)]).toEqual([20, '5,2\u00a0Go', 339]);
  expect([gros(30_391_540), gros(1_090_434), gros(443_572), gros(360_100_000_000)]).toEqual(['30,4\u00a0millions', '1,1\u00a0million', '443\u00a0572', '360,1\u00a0milliards']);
  expect([comptesEcrits(295_000), comptesEcrits(8_700_000)]).toEqual(['295\u00a0000 comptes', '8,7\u00a0millions de comptes']);
  expect([volume(0.22), signe(-3, String), duree(45)]).toEqual(['220\u00a0Mo', '−\u00a03', '45\u00a0min']);
});

it('la recherche trouve les forfaits, les opérateurs, la 5G et les mots', async () => {
  const liste = listeTelephone(await charger('telephone'));
  const tous = [...liste, ...MOTS, ...MOTS_CULTURE, ...MOTS_NATURE];
  expect(new Set(tous.map((e) => e.id)).size).toBe(tous.length);
  const matiere = await CHARGEMENTS[0]!();
  const trouver = (q: string, groupe = 'Téléphone et internet') => chercherPartout(matiere, q).find((g) => g.nom === groupe)?.resultats ?? [];
  expect(trouver('forfait mtn')[0]!.lien).toBe('/telephone?duree=jours#forfaits');
  expect(trouver('5g korhogo')[0]!.lien).toBe('/telephone#cinq-g');
  expect(trouver('smartphone savanes')[0]!.lien).toBe('/telephone?lieu=savanes&question=smartphone#gens');
  expect(trouver('frais mtn')[0]!.nom).toBe('Frais MTN MoMo\u00a0: n.d.');
  expect(trouver('starlink')[0]!.lien).toBe('/telephone?service=maison#operateurs');
  expect(trouver('fibre', 'Mots expliqués')[0]!.lien).toBe('/telephone#mot-fibre');
});
