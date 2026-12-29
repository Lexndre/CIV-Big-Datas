import { expect, it } from 'vitest';
import { chargerSujet } from '../../src/data/chargement';
import { rassembler } from '../../src/domaines/catalogue';
import { SERIES } from '../../src/domaines/fiches';
import { SUJETS } from '../../src/domaines/registre';
import { calculer, ecrireCalcul, ecrirePart, SUJETS_ECRITS } from '../../src/domaines/sujets';

const ids = SUJETS.map((s) => s.id);

it.each(SUJETS_ECRITS)('les blocs écrits de « %s » : des sources, des chiffres, une seule place chacun', async (page) => {
  expect(ids).toContain(page);
  const { sources, parties, methode, page: entete } = await chargerSujet(page);
  const blocs = parties.flatMap((p) => p.blocs);

  const places = [...parties.map((p) => p.id), ...blocs.map((b) => b.id)];
  expect(new Set(places).size).toBe(places.length);
  for (const id of places) expect(id).toMatch(/^[a-z0-9-]+$/);
  // Chaque source sert, et chaque bloc a la sienne.
  const citees = new Set(blocs.flatMap((b) => b.sources));
  expect([...citees].filter((s) => !sources[s])).toEqual([]);
  expect(Object.keys(sources).filter((s) => !citees.has(s))).toEqual([]);
  for (const s of Object.values(sources)) expect(s.adresse, s.nom).toMatch(/^https?:\/\//);

  for (const b of blocs) {
    expect(b.sources.length, b.id).toBeGreaterThan(0);
    // Un bloc dit toujours quelque chose.
    expect(Boolean(b.gros || b.texte || b.parts || b.lignes || b.etapes || b.courbe), b.id).toBe(true);
    // Toutes les lignes d'une courbe couvrent les mêmes années.
    for (const [nom, valeurs] of b.courbe?.series ?? []) {
      expect(valeurs.length, nom).toBe(b.courbe!.series[0]![1].length);
      expect(valeurs.filter((v) => v !== null).length, nom).toBeGreaterThan(2);
    }
    if (b.calcul) {
      expect(calculer(b.calcul.compte), b.id).toBeGreaterThan(0);
      expect(ecrireCalcul(b.calcul), b.id).not.toMatch(/[{}]|NaN|Infinity/);
    }
    // Un lien interne mène à une page qui existe.
    const lien = b.lien?.[1];
    if (lien?.startsWith('/')) expect(SUJETS.some((s) => lien.split(/[?#]/)[0] === s.chemin || lien.startsWith(`${s.chemin}/`)) || lien.split(/[?#]/)[0] === '/', lien).toBe(true);
  }
  expect(methode.length).toBeGreaterThan(0);

  if (entete) {
    expect(entete.voisines).toHaveLength(3);
    for (const v of entete.voisines) expect(ids).toContain(v);
    expect(entete.voisines).not.toContain(page);
    // Une page n'ouvre qu'avec cinq blocs, ou une série de fiches.
    if (!SERIES.some((s) => s.page === page)) expect(blocs.length).toBeGreaterThanOrEqual(5);
  }
});

it('les opérations se font de gauche à droite, et le résultat prend sa place dans la phrase', () => {
  expect(calculer('10 + 2 * 3')).toBe(36);
  expect(calculer('10 ^ 2')).toBeNaN();
  expect(ecrireCalcul({ phrase: 'Soit {r} par jour.', compte: '7300 / 2' })).toMatch(/^Soit 3\s650 par jour\.$/);
  expect(ecrireCalcul({ phrase: 'Soit {r1} %.', compte: '1 / 3 * 100' })).toBe('Soit 33,3 %.');
  expect(ecrirePart('%')(66.8)).toMatch(/^66,8\s%$/);
});

it('un bloc écrit entre dans le catalogue, avec le lien vers sa place', async () => {
  const ligne = (await rassembler()).find((d) => d.lien === '/population#naissances-ecrites')!;
  expect(ligne.valeur).toMatch(/589\s667/);
  expect(ligne.source).toContain('Connectionivoirienne');
});
