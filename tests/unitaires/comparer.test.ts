import { expect, test } from 'vitest';
import { choisirDeux, citer, dire, mesurerEcart, mettreCoteACote, ouvrirComparaison, SORTES } from '../../src/domaines/comparer';
import { francs, nombre } from '../../src/domaines/outils';
import { ouvrirRegion } from '../../src/domaines/regions';
import { ouvrirVille } from '../../src/domaines/villes';
import { ouvrirCommune } from '../../src/carte/commune';

const sansInsecable = (t: string) => t.replace(/\s/g, ' ');
const ouvrir = (sorte: string) => ouvrirComparaison(sorte)!;

test('trois sortes de lieux, et rien d’autre', async () => {
  expect(ouvrirComparaison('pays')).toBeNull();
  const lues = await Promise.all(SORTES.map((s) => ouvrir(s.id)));
  expect(lues.map((c) => c.lieux.length)).toEqual([12, 33, 13]);
  for (const c of lues) {
    expect(new Set(c.lieux.map((l) => l.id)).size).toBe(c.lieux.length);
    for (const l of c.lieux) expect(l.trace ?? l.point, l.nom).toBeTruthy();
  }
});

test('le même chiffre que sur la fiche de chaque lieu', async () => {
  const [villes, regions, communes] = await Promise.all(['villes', 'regions', 'communes'].map(ouvrir));
  const [bouake, poro, cocody] = await Promise.all([ouvrirVille('bouake'), ouvrirRegion('poro'), ouvrirCommune('cocody')]);
  for (const [c, id, page] of [[villes!, 'bouake', bouake!], [regions!, 'poro', poro!]] as const) {
    const attendues = new Map(page.themes.flatMap((t) => t.lignes).map((l) => [l.id, l.valeur]));
    const lieux = choisirDeux(c, id, null);
    const lignes = c.themes.flatMap((t) => mettreCoteACote(t.mesures, lieux).rangees);
    expect(lignes.length).toBeGreaterThan(12);
    for (const l of lignes) expect(l.cotes[0].valeur, l.mesure.id).toBe(attendues.get(l.mesure.id));
  }
  const lieux = choisirDeux(communes!, 'cocody', 'yopougon');
  const lignes = new Map(communes!.themes.flatMap((t) => mettreCoteACote(t.mesures, lieux).rangees).map((l) => [l.mesure.id, l.cotes[0].valeur]));
  const themes = cocody!.themes.flatMap((t) => t.lignes);
  expect(lignes.get('habitants')).toBe(themes.find((l) => l.id === 'habitants')!.valeur);
  expect(lignes.get('par-pharmacie')).toBe(themes.find((l) => l.id === 'pharmacie')!.valeur);
  for (const l of cocody!.listes) if (lignes.has(l.id)) expect(lignes.get(l.id), l.id).toBe(nombre(l.lignes.length));
});

test('les valeurs d’exemple des communes ne sont jamais comparées', async () => {
  const [c, page] = await Promise.all([ouvrir('communes'), ouvrirCommune('cocody')]);
  const fictives = new Set(page!.themes.flatMap((t) => t.lignes).filter((l) => l.fictif).map((l) => l.nom));
  expect(fictives.size).toBeGreaterThan(0);
  for (const m of c.themes.flatMap((t) => t.mesures)) {
    expect(fictives, m.nom).not.toContain(m.nom);
    expect(m.source, m.nom).toBeTruthy();
    expect(m.date, m.nom).toBeTruthy();
  }
});

test('un lieu manquant ou en double est remplacé par le plus proche en habitants', async () => {
  const c = await ouvrir('regions');
  const noms = (a: string | null, b: string | null) => choisirDeux(c, a, b).map((l) => l.id);
  expect(noms(null, null)).toEqual(['gbeke', 'poro']);
  expect(noms('inconnu', 'poro')[1]).toBe('poro');
  const [poro, voisin] = choisirDeux(c, 'poro', 'poro');
  expect(voisin).not.toBe(poro);
  const loin = Math.abs(voisin.habitants - poro.habitants);
  expect(c.lieux.filter((l) => l !== poro).every((l) => Math.abs(l.habitants - poro.habitants) >= loin)).toBe(true);
});

test('l’écart se dit en fois, en pour cent, en points ou en francs', () => {
  const dire = (a: number, b: number, ecrire: (n: number) => string) => {
    const e = mesurerEcart(a, b, ecrire);
    return e && [e.cote, sansInsecable(e.texte)];
  };
  expect(dire(300, 100, nombre)).toEqual([0, '3 fois plus']);
  expect(dire(100, 130, nombre)).toEqual([1, '30 % de plus']);
  expect(dire(100, 102, nombre)).toEqual([null, 'Presque pareil']);
  expect(dire(100, 100.2, nombre)).toEqual([null, 'Pareil']);
  expect(dire(48.6, 50.1, (n) => `${nombre(n, 1)} %`)).toEqual([1, '1,5 point de plus']);
  expect(dire(1200, 950, francs)).toEqual([0, '250 F de plus']);
  // Zéro ne se multiplie pas, et « 3 fois » contre « 6 fois » dirait n'importe quoi.
  expect(dire(0, 5, nombre)).toBeNull();
  expect(dire(3, 6, (n) => `${n} fois`)).toBeNull();
});

test('toutes les paires se comparent sans trou ni calcul faux', async () => {
  for (const { id } of SORTES) {
    const c = await ouvrir(id);
    for (const a of c.lieux)
      for (const b of c.lieux) {
        if (a === b) continue;
        const lus = c.themes.map((t) => mettreCoteACote(t.mesures, [a, b]));
        for (const [i, { rangees, vides }] of lus.entries()) expect(rangees.length + vides.length).toBe(c.themes[i]!.mesures.length);
        const texte = JSON.stringify(lus.map((l) => l.rangees.map((r) => [r.cotes, r.ecart]))) + dire([a, b]);
        expect(texte, `${a.nom}, ${b.nom}`).not.toMatch(/NaN|Infinity|undefined/);
        expect(lus.flatMap((l) => l.rangees.flatMap((r) => r.cotes)).every((x) => x.part >= 0 && x.part <= 1)).toBe(true);
      }
  }
});

test('chaque source n’est citée qu’une fois', async () => {
  const sante = (await ouvrir('regions')).themes.find((t) => t.id === 'sante')!;
  const sources = citer(sante.mesures).split(/\s; /);
  expect(new Set(sources.map((s) => s.split(', 2')[0])).size).toBe(sources.length);
  expect(citer(sante.mesures)).not.toContain('Calcul');
});

test('une famille de lieux que la carte ne connaît pas reste « n.d. », pas zéro', async () => {
  const c = await ouvrir('communes');
  const gares = c.themes.flatMap((t) => t.mesures).find((m) => m.id === 'gares')!;
  expect(gares.valeurs.get('port-bouet')).toBeNull();
  expect([...gares.valeurs.values()]).not.toContain(0);
});
