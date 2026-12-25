import { describe, expect, it } from 'vitest';
import { areteCaisse, eclairage, extruder, matriceFace, melanger, nb, projeter, type Point } from '../../src/scene/geometrie';
import python from './geometrie.python.json';

/** Les tableaux du JSON mélangent nombres, textes et points. */
const cas = <T>(liste: unknown) => liste as T[];

describe('geometrie.ts donne les mêmes résultats que gbaka.py', () => {
  it.each(cas<[number, number, number, number, Point]>(python.projeter))('projeter(%d, %d, %d, %d°)', (x, y, z, angle, attendu) => {
    const [px, py] = projeter(x, y, z, angle);
    expect(px).toBeCloseTo(attendu[0], 9);
    expect(py).toBeCloseTo(attendu[1], 9);
  });

  it.each(cas<[string, number, string]>(python.melanger))('melanger(%s, %d)', (c, k, attendu) => {
    expect(melanger(c, k)).toBe(attendu);
  });

  it.each(cas<[number, string]>(python.nb))('nb(%d)', (v, attendu) => {
    expect(nb(v)).toBe(attendu);
  });

  it.each(cas<[number, number]>(python.eclairage))('eclairage(%d°)', (angle, attendu) => {
    expect(eclairage(angle)).toBeCloseTo(attendu, 12);
  });

  it.each(cas<[Point, Point, Point, number, number, string]>(python.matrice))('matriceFace(%j, %j, %j)', (o, u, v, cx, cy, attendu) => {
    expect(matriceFace(o, u, v, cx, cy)).toBe(attendu);
  });

  it.each(cas<[Point[], number, number, number, string]>(python.extruder))('extruder(%j, %d, %d, %d)', (profil, profondeur, x, y, attendu) => {
    const svg = extruder(profil, profondeur, x, y)
      .map(({ d, arete }) => `<path d="${d}" fill="${arete}" stroke="${arete}" stroke-width=".7"/>`)
      .join('');
    expect(svg).toBe(attendu);
  });

  it.each(cas<[number, number]>(python.arete))('areteCaisse(%d)', (nombre, attendu) => {
    expect(areteCaisse(nombre)).toBeCloseTo(attendu, 9);
  });
});

it('le volume d’une caisse est proportionnel au nombre de lieux', () => {
  expect(areteCaisse(2000) ** 3 / areteCaisse(1000) ** 3).toBeCloseTo(2, 9);
});
