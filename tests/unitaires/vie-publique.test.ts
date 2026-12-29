import { surLesPages } from './trouver';
import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { MOTS as MOTS_CULTURE } from '../../src/domaines/culture';
import { MOTS as MOTS_LOGEMENT } from '../../src/domaines/logement';
import { MOTS as MOTS_NATURE } from '../../src/domaines/nature';
import { MOTS as MOTS_TELEPHONE } from '../../src/domaines/telephone';
import { MOTS, PARTIS, VOTES, hemicycle, lignesDeParticipation, listeViePublique, majorite, peutVoter, resultatsComplets, venus } from '../../src/domaines/vie-publique';
import { CHARGEMENTS } from '../../src/recherche/moteur';

it('les voix font 100, et la participation est celle des sources', async () => {
  const { presidentielles } = await charger('vie-publique');
  for (const v of presidentielles.votes) {
    expect(v.votants, v.nom).toBeLessThan(v.inscrits);
    expect(v.resultats.reduce((t, r) => t + r.part, 0), v.nom).toBeLessThanOrEqual(100.001);
    expect(resultatsComplets(v).reduce((t, r) => t + r.part, 0), v.nom).toBeCloseTo(100, 1);
    expect(v.resultats.map((r) => r.part), v.nom).toEqual(v.resultats.map((r) => r.part).toSorted((a, b) => b - a));
  }
  const lire = (id: string) => venus(presidentielles.votes.find((v) => v.id === id)!);
  // Les taux écrits dans les sources.
  for (const [id, taux] of [['2025', 50.1], ['2020', 53.9], ['2010-1', 83.73], ['2010-2', 81.12], ['2000', 37.42], ['1995', 52.32], ['1990', 69.16], ['1980', 82.27], ['1960', 98.8]] as const) expect(lire(id), id).toBeCloseTo(taux, 1);
});

it('chaque Assemblée a tous ses sièges, et l\'hémicycle aussi', async () => {
  const { assemblee } = await charger('vie-publique');
  for (const a of assemblee.annees) {
    expect(a.sieges.reduce((t, s) => t + s.sieges, 0), String(a.annee)).toBe(a.total);
    const places = hemicycle(a);
    expect(places).toHaveLength(a.total);
    for (const s of a.sieges) expect(places.filter((p) => p.parti === s.parti), `${a.annee} ${s.parti}`).toHaveLength(s.sieges);
    for (const p of places) expect(p.x >= 3 && p.x <= 197 && p.y >= 1 && p.y <= 98.01).toBe(true);
    for (const s of a.sieges) expect(PARTIS.some((p) => p.id === s.parti)).toBe(true);
    // Deux ronds ne se touchent jamais.
    const ecart = Math.min(...places.flatMap((p, i) => places.slice(i + 1).map((q) => Math.hypot(p.x - q.x, p.y - q.y))));
    expect(ecart, String(a.annee)).toBeGreaterThan(a.total > 200 ? 5.4 : 6.4);
  }
  expect(majorite(255)).toBe(128);
  expect(majorite(100)).toBe(51);
});

it('les autres comptes tombent juste', async () => {
  const v = await charger('vie-publique');
  expect(v.electeurs.hommes + v.electeurs.femmes).toBe(v.electeurs.inscrits);
  const [communes, regions, senat] = v.locaux.niveaux.map((n) => n.total - n.lignes.reduce((t, l) => t + l.part, 0));
  // La région du Guémon n'avait pas encore de résultat.
  expect([communes, regions, senat]).toEqual([0, 1, 0]);
  for (const t of VOTES) for (const l of lignesDeParticipation(v, t.id)) if (l.part !== null) expect(l.part > 0 && l.part <= 100, l.nom).toBe(true);
  expect(v.participation.votes.legislatives.find((l) => l.nom === '1995')!.part).toBeNull();
  for (const i of v.confiance.institutions) expect(i.pays, i.nom).toBeGreaterThanOrEqual(Math.min(i.ville, i.village));
  expect(v.femmes.monde).toHaveLength(v.femmes.valeurs.length);
});

it('dit à partir de quand on peut voter', () => {
  expect(peutVoter(2010, 2028, 18)).toBe('anniversaire');
  expect(peutVoter(2010, 2030, 18)).toBe('oui');
  expect(peutVoter(2011, 2028, 18)).toBe('non');
});

it('la recherche trouve les votes, les mairies et les mots', async () => {
  const liste = listeViePublique(await charger('vie-publique'));
  const tous = [...liste, ...MOTS, ...MOTS_CULTURE, ...MOTS_NATURE, ...MOTS_TELEPHONE, ...MOTS_LOGEMENT];
  expect(new Set(tous.map((e) => e.id)).size).toBe(tous.length);
  const matiere = await CHARGEMENTS[0]!();
  const trouver = (q: string, ...pages: string[]) => surLesPages(matiere, q, ...(pages.length ? pages : ['Élections', 'Qui fait quoi', 'Papiers']));
  expect(trouver('participation présidentielle 2000')[0]!.lien).toBe('/elections?vote=2000#presidentielles');
  expect(trouver('sièges assemblée 2016 rhdp')[0]!.lien).toBe('/elections?assemblee=2016#assemblee');
  expect(trouver('ordures')[0]!.lien).toBe('/qui-fait-quoi?sujet=ordures#qui');
  expect(trouver('confiance tribunaux')[0]!.lien).toBe('/qui-fait-quoi#confiance');
  expect(trouver('référendum', 'Mots expliqués')[0]!.lien).toBe('/elections#mot-referendum');
});
