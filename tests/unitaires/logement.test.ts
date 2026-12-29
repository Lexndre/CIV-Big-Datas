import { surLesPages } from './trouver';
import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { MOTS as MOTS_CULTURE } from '../../src/domaines/culture';
import { MESURES, MOTS, QUESTIONS, TAILLES, coutAppareil, fourchette, listeLogement, litresParJour, louer, prixDuKwh, prixDuTerrain } from '../../src/domaines/logement';
import { MOTS as MOTS_NATURE } from '../../src/domaines/nature';
import { MOTS as MOTS_TELEPHONE } from '../../src/domaines/telephone';
import { CHARGEMENTS } from '../../src/recherche/moteur';

it('les parts et les totaux tombent juste', async () => {
  const { statut, courant, robinet, barrages } = await charger('logement');
  expect(statut.liste.reduce((t, s) => t + s.ville, 0)).toBe(100);
  expect(statut.liste.reduce((t, s) => t + s.village, 0)).toBe(100);
  expect(courant.production.reduce((t, p) => t + p.gwh, 0)).toBe(courant.total);
  const [pays, abidjan, interieur] = robinet.zones as [(typeof robinet.zones)[0], (typeof robinet.zones)[0], (typeof robinet.zones)[0]];
  for (const cle of ['clients', 'avant', 'produit', 'facture'] as const) expect(abidjan[cle] + interieur[cle], cle).toBe(pays[cle]);
  // La part facturée que la SODECI écrit elle-même : 85,51 %.
  expect((pays.facture / pays.produit) * 100).toBeCloseTo(85.51, 1);
  expect(Math.round(litresParJour(pays))).toBe(400);
  expect(barrages.liste.map((b) => b.mw)).toEqual(barrages.liste.map((b) => b.mw).toSorted((a, b) => b - a));
});

it('chaque lieu répond à chaque question, et chaque série fait face au monde', async () => {
  const { foyers, evolution } = await charger('logement');
  expect(foyers.lieux).toHaveLength(17);
  for (const l of foyers.lieux) for (const q of QUESTIONS) expect(l[q.id] >= 0 && l[q.id] <= 100, `${l.nom} ${q.id}`).toBe(true);
  for (const m of MESURES) {
    const { valeurs, monde, ville, village } = evolution[m.id];
    for (const s of [monde, ville, village]) expect(s, m.id).toHaveLength(valeurs.length);
    for (const v of [...valeurs, ...monde, ...ville, ...village]) if (v !== null) expect(v >= 0 && v <= 100, m.id).toBe(true);
  }
});

it('trouve les communes où louer, de la moins chère à la plus chère', async () => {
  const { loyers } = await charger('logement');
  for (const c of loyers.communes) for (const t of TAILLES) expect(c[t.id][0], `${c.nom} ${t.id}`).toBeLessThan(c[t.id][1]);
  const deux = louer(loyers.communes, 'deux', 100_000);
  expect(deux[0]).toMatchObject({ nom: 'Adjamé', min: 45_000, max: 85_000, possible: true });
  expect(deux.filter((c) => !c.possible).map((c) => c.nom)).toEqual(['Cocody', 'Plateau']);
  expect(louer(loyers.communes, 'studio', 30_000).filter((c) => c.possible)).toHaveLength(1);
});

it('calcule le prix d\'un terrain et le coût d\'un appareil', async () => {
  const { terrains } = await charger('logement');
  const lieu = (id: string) => terrains.lieux.find((t) => t.id === id)!;
  const bingerville = prixDuTerrain(lieu('bingerville'), 400);
  expect(bingerville).toEqual({ min: 8_000_000, max: 68_000_000, impots: 13_858_800 });
  expect(fourchette(bingerville.min, bingerville.max)).toBe('de 8\u00a0millions à 68\u00a0millions\u00a0F');
  // Le bas n'est pas connu : on ne l'invente pas.
  expect(fourchette(prixDuTerrain(lieu('abobo'), 100).min, 3_000_000)).toBe("jusqu'à 3\u00a0millions\u00a0F");
  const kwh = prixDuKwh(await charger('prix-officiels'));
  expect(kwh).toBeGreaterThan(50);
  expect(coutAppareil(1000, 1, kwh)).toEqual({ kwh: 30, francs: 30 * kwh });
});

it('la recherche trouve les loyers, les terrains, les barrages et les mots', async () => {
  const liste = listeLogement(await charger('logement'));
  const tous = [...liste, ...MOTS, ...MOTS_CULTURE, ...MOTS_NATURE, ...MOTS_TELEPHONE];
  expect(new Set(tous.map((e) => e.id)).size).toBe(tous.length);
  const matiere = await CHARGEMENTS[0]!();
  const trouver = (q: string, ...pages: string[]) => surLesPages(matiere, q, ...(pages.length ? pages : ['Logement', 'Eau et courant']));
  expect(trouver('loyer studio yopougon')[0]!.lien).toBe('/logement?taille=studio#loyers');
  expect(trouver('terrain songon', 'Terrain et construction')[0]!.lien).toBe('/terrain?terrain=songon#terrains');
  expect(trouver('barrage soubre')[0]!.lien).toBe('/eau-et-courant#barrages');
  expect(trouver('frigo savanes')[0]!.lien).toBe('/logement?lieu=savanes&question=frigo#foyers');
  expect(trouver('caution', 'Mots expliqués')[0]!.lien).toBe('/logement#mot-caution');
});
