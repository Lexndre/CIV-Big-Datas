import { expect, it } from 'vitest';
import { chargerFiches } from '../../src/data/chargement';
import { rassembler } from '../../src/domaines/catalogue';
import { cheminFiche, ouvrirSerie, proches, SERIES } from '../../src/domaines/fiches';
import { SUJETS } from '../../src/domaines/registre';

it.each(SERIES.map((s) => [s.id, s] as const))('la série « %s » : une seule forme pour toutes ses fiches', async (_, serie) => {
  expect(SUJETS.find((s) => s.id === serie.page)!.chemin).toBe(serie.chemin);
  const fiches = await ouvrirSerie(serie);
  // Une série n'ouvre qu'avec dix fiches.
  expect(fiches.length).toBeGreaterThanOrEqual(10);
  expect(new Set(fiches.map((f) => f.id)).size).toBe(fiches.length);
  const groupes = serie.filtre.groupes.map((g) => g.id);
  for (const f of fiches) {
    expect(f.id, f.nom).toMatch(/^[a-z0-9-]+$/);
    expect(groupes, f.nom).toContain(f.groupe);
    expect(f.phrase, f.nom).toMatch(/^\p{Lu}.{8,110}[.!?]$/u);
    expect(f.faits, f.nom).toHaveLength(3);
    expect(f.faits.filter(Boolean).length, f.nom).toBeGreaterThanOrEqual(2);
    expect(f.blocs.length, f.nom).toBeGreaterThanOrEqual(1);
    expect(f.blocs.length, f.nom).toBeLessThanOrEqual(4);
    for (const x of [...f.faits.filter((y) => y !== null), ...f.blocs]) {
      expect(x.preuve.sources.length, f.nom).toBeGreaterThan(0);
      for (const s of x.preuve.sources) expect(s?.adresse, f.nom).toMatch(/^https?:\/\//);
    }
    expect(proches(fiches, f)).toHaveLength(3);
    expect(proches(fiches, f)).not.toContain(f);
  }
});

it('un fichier de fiches ne garde aucune source inutile, ni une fiche fermée sans raison', async () => {
  for (const serie of SERIES) {
    const fichier = await chargerFiches(serie.id);
    if (!fichier) continue;
    const citees = new Set(fichier.fiches.flatMap((f) => [...f.sources, ...f.faits.flatMap((x) => x?.sources ?? []), ...f.blocs.flatMap((b) => b.sources ?? [])]));
    expect(Object.keys(fichier.sources).filter((s) => !citees.has(s)), serie.id).toEqual([]);
    expect([...citees].filter((s) => !fichier.sources[s]), serie.id).toEqual([]);
  }
});

it('un métier sans paie ni études connues reste dans « La débrouille », sans fiche', async () => {
  const noms = (await ouvrirSerie(SERIES.find((s) => s.id === 'metiers')!)).map((f) => f.id);
  expect(noms).toContain('garba');
  expect(noms).not.toContain('boutique');
});

it('chaque fait du catalogue mène à sa fiche', async () => {
  const lignes = (await rassembler()).filter((d) => d.lien === cheminFiche({ chemin: '/plats' }, 'attieke'));
  expect(lignes).toHaveLength(4);
  expect(lignes[0]!.domaine).toBe('Plats et recettes');
  expect(lignes[0]!.valeur).toBe('Du manioc');
});
