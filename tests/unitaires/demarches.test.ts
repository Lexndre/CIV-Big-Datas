import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { rassembler } from '../../src/domaines/catalogue';
import { ouvrirSerie, SERIES } from '../../src/domaines/fiches';
import { francs } from '../../src/domaines/outils';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

it('chaque cas dit quoi apporter, où aller et d’où vient l’information', async () => {
  const demarches = await charger('demarches');
  const cas = demarches.flatMap((d) => d.cas);
  const ids = [...demarches.map((d) => d.id), ...cas.map((c) => c.id)];
  expect(new Set(ids).size).toBe(ids.length);
  for (const c of cas) {
    expect(c.pieces.length, c.id).toBeGreaterThan(0);
    expect(c.etapes.length, c.id).toBeGreaterThan(1);
    expect(c.lieu, c.id).toBeTruthy();
    expect(c.sources.length, c.id).toBeGreaterThan(0);
    for (const s of c.sources) expect(s.adresse).toMatch(/^https:\/\//);
    // « B » demande deux sites différents.
    if (c.fiabilite === 'B') expect(new Set(c.sources.map((s) => new URL(s.adresse).hostname)).size, c.id).toBeGreaterThan(1);
    expect(c.collecte_le).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    // Un renvoi mène à un autre cas qui existe.
    for (const p of c.pieces) if (p.vers) expect(cas.filter((x) => x.id === p.vers && x !== c), `${c.id} vers ${p.vers}`).toHaveLength(1);
  }
});

it('le total du permis est la somme de ses deux frais', async () => {
  const permis = (await charger('demarches')).flatMap((d) => d.cas).find((c) => c.id === 'permis-premier')!;
  const [enregistrement, edition] = [...permis.detail_montant!.matchAll(/([\d\u00a0]+)\u00a0F d'/g)].map((m) => Number(m[1]!.replaceAll('\u00a0', '')));
  expect(enregistrement! + edition!).toBe(permis.montant);
});

it('dix papiers au moins, et dix problèmes', async () => {
  expect((await charger('demarches')).length).toBeGreaterThanOrEqual(10);
  const problemes = await ouvrirSerie(SERIES.find((s) => s.id === 'problemes')!);
  expect(problemes.length).toBeGreaterThanOrEqual(10);
  // Chaque fiche dit quoi faire, dans l'ordre.
  for (const p of problemes) expect(p.blocs.some((b) => (b.etapes?.length ?? 0) >= 3), p.id).toBe(true);
});

it('un prix inconnu n’est pas gratuit', () => {
  expect([francs(null), francs(0), francs(40000)]).toEqual(['n.d.', 'Gratuit', '40\u00a0000\u00a0F']);
});

it('la recherche et le catalogue mènent au bon cas', async () => {
  const matiere = await CHARGEMENTS[0]!();
  const premier = (q: string) => chercherPartout(matiere, q)[0]!.resultats[0]!.lien;
  expect(premier('passeport')).toBe('/demarches#passeport-premier');
  expect(premier('renouvellement cni')).toBe('/demarches#cni-renouvellement');
  expect(premier('carte perdue')).toBe('/demarches#cni-perdue');
  expect(premier('extrait de naissance')).toBe('/demarches#acte-copie');
  expect(premier('permis')).toBe('/demarches#permis-premier');
  expect(premier('casier judiciaire')).toBe('/demarches#casier');
  expect(premier('livret de famille')).toBe('/demarches#livret-perdu');
  const tarifs = (await rassembler()).filter((d) => d.id.startsWith('demarche-'));
  expect(tarifs).toHaveLength(27);
  expect(tarifs.find((t) => t.lien === '/demarches#passeport-premier')?.valeur).toBe('40\u00a0000\u00a0F');
});
