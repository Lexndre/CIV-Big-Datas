import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { FAMILLES_DE_MUSIQUE, direArtiste, droitsParCreateur, listeMusique } from '../../src/domaines/culture';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

const m = await charger('culture');

it('chaque artiste a un genre et une page source', () => {
  const adresses = new Set(m.artistes.sources.map((s) => s.adresse));
  for (const a of m.artistes.liste) expect(adresses.has(a.source), a.nom).toBe(true);
  expect(new Set(m.artistes.liste.map((a) => a.source))).toEqual(adresses);
  for (const { id } of FAMILLES_DE_MUSIQUE) {
    expect(m.musiques.liste.some((g) => g.famille === id), id).toBe(true);
    expect(m.artistes.liste.filter((a) => a.famille === id).length, id).toBeGreaterThan(3);
  }
});

it('des noms de scène et des œuvres, rien de la vie privée', () => {
  for (const a of m.artistes.liste) expect(a.texte, a.nom).not.toMatch(/\bné(e)?\b|mort|décéd|mari[ée]|enfant|malad|vrai nom|téléphone/i);
});

it('les années se suivent', () => {
  const annees = m.frise.dates.map((d) => d.annee);
  expect(annees).toEqual([...new Set(annees)].sort((a, b) => a - b));
  expect(m.primud.ors.map((o) => o.annee)).toEqual(Array.from({ length: 11 }, (_, i) => 2016 + i));
  for (const x of [...m.artistes.liste, ...m.maisons.liste]) if (x.depuis) expect(x.depuis > 1950 && x.depuis <= 2026, x.nom).toBe(true);
  expect(m.droits.debut_serie + m.droits.valeurs.length - 1).toBe(2026);
});

it('le calcul des droits, et la fin des phrases', () => {
  expect(droitsParCreateur(m.droits)).toBe(252_386);
  expect(m.droits.decembre.montant / 1e9).toBeLessThan(m.droits.valeurs.at(-1)!);
  expect(direArtiste(m.artistes.liste.find((a) => a.id === 'magic-system')!)).toBe('Groupe, depuis 1996');
  expect(direArtiste(m.artistes.liste.find((a) => a.id === 'trk')!)).toBe('Artiste');
});

it('chaque bloc a sa source, sa date et sa note', () => {
  for (const p of [m.musiques, m.artistes, m.frise, m.concerts, m.festivals, m.primud, m.maisons, m.promoteurs, m.droits, m.ecoutes]) {
    expect(p.debut).toMatch(/^\d{4}/);
    expect(p.fiabilite).toMatch(/^[A-D]$/);
    expect(p.collecte_le).toBe('2026-12-29');
    for (const s of p.sources) expect(s.adresse).toMatch(/^https:\/\//);
  }
  const lignes = listeMusique(m);
  expect(new Set(lignes.map((l) => l.id)).size).toBe(lignes.length);
  for (const l of lignes) expect(l.id).toMatch(/^[a-z0-9-]+$/);
});

it('la recherche trouve les artistes, les labels et les festivals', async () => {
  const matiere = await CHARGEMENTS[0]!();
  const liens = (q: string) => chercherPartout(matiere, q).flatMap((g) => g.resultats.map((r) => r.lien));
  expect(liens('alpha blondy')).toContain('/musique?musique=reggae#musiques');
  expect(liens('gaou productions')).toContain('/musique#maisons');
  expect(liens('gbeke reggae')).toContain('/musique#gbeke-reggae');
  expect(liens('burida')).toContain('/musique#droits');
  expect(liens('primud 2024')).toContain('/musique#primud');
});
