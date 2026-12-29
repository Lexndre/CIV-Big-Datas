import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { chercherLigne, lireLignes, nomDeLigne } from '../../src/domaines/lignes';

it('chaque bus et chaque bateau a son dessin, à Abidjan', async () => {
  const lignes = lireLignes(await charger('lignes'));
  const { traces } = await charger('lignes-traces');
  const dessinees = lignes.filter((l) => l.sorte === 'bus' || l.sorte === 'bateau');
  // Les tracés suivent l'ordre du fichier : les bus et les bateaux sont en tête.
  expect(dessinees.map((l) => l.rang)).toEqual(traces.map((_, i) => i));
  for (const [i, t] of traces.entries()) {
    expect(t.length, nomDeLigne(lignes[i]!)).toBeGreaterThan(0);
    for (const [lon, lat] of t.flat()) expect(lon > -4.4 && lon < -3.5 && lat > 5.1 && lat < 5.7, `${i}`).toBe(true);
  }
});

it('une ligne a deux bouts différents, et une durée vraisemblable', async () => {
  const lignes = lireLignes(await charger('lignes'));
  expect(lignes.length).toBeGreaterThan(600);
  for (const l of lignes) {
    expect(l.de).not.toBe(l.a);
    if (l.minutes !== null) expect(l.minutes >= 3 && l.minutes < 240, `${l.rang}`).toBe(true);
  }
});

it('on cherche par quartier, par gare ou par numéro, sans les accents', async () => {
  const lignes = lireLignes(await charger('lignes'));
  expect(chercherLigne(lignes, 'bus', '06').map(nomDeLigne)).toContain('Bus 06');
  const deux = chercherLigne(lignes, 'bus', 'aeroport gare sud');
  expect(deux.map((l) => l.numero)).toContain('06');
  expect(chercherLigne(lignes, 'gbaka', 'adjame').length).toBeGreaterThan(5);
  expect(chercherLigne(lignes, 'bus', 'nulle part')).toEqual([]);
});
