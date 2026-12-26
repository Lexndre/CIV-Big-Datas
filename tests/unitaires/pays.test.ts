import { expect, it } from 'vitest';
import { assembler, MESURES_PAYS, NIVEAUX, nomDeTranche, ouvrirPays, trancheDe, type Lieu } from '../../src/carte/pays';
import { dedansTout } from '../../src/carte/projection';
import { charger } from '../../src/data/chargement';
import { faitsDuPays, listePays, listesDuPays } from '../../src/domaines/pays';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

const somme = (l: readonly Lieu[], f: (x: Lieu) => number) => l.reduce((t, x) => t + f(x), 0);
/** Surface d'un contour, en unités de carte. */
const aire = (l: Lieu) =>
  Math.abs(l.contours.reduce((t, c) => t + c.reduce((s, [x, y], i) => s + (i ? c[i - 1]![0] * y - x * c[i - 1]![1] : 0), 0), 0)) / 2;

it('chaque niveau redonne tout le pays', async () => {
  const { lieux } = await ouvrirPays();
  const { pays } = await charger('population');
  expect(NIVEAUX.map((n) => lieux[n.id].length)).toEqual([14, 33, 111]);
  for (const { id } of NIVEAUX) {
    expect(Math.abs(somme(lieux[id], (l) => l.habitants) - pays.habitants), id).toBeLessThan(12);
    expect(new Set(lieux[id].map((l) => l.id)).size).toBe(lieux[id].length);
  }
  for (const l of [...lieux.districts, ...lieux.regions]) {
    expect(l.enfants.length, l.nom).toBeGreaterThan(0);
    expect(Math.abs(somme(l.enfants, (e) => e.habitants) - l.habitants), l.nom).toBeLessThan(6);
    expect(Math.abs(somme(l.enfants, (e) => e.superficie) / l.superficie - 1), l.nom).toBeLessThan(0.03);
  }
});

it('les contours sont fermés, à leur place et à leur taille', async () => {
  const { lieux } = await ouvrirPays();
  // Une unité de carte vaut un douzième de degré, soit environ 9,25 km.
  for (const { id } of NIVEAUX)
    for (const l of lieux[id]) {
      for (const c of l.contours) expect(c.at(-1), l.cle).toEqual(c[0]);
      expect(dedansTout(l.centre, l.contours), l.cle).toBe(true);
      expect(Math.abs((aire(l) * 9.25 ** 2) / l.superficie - 1), l.cle).toBeLessThan(0.08);
      for (const e of l.enfants) expect(dedansTout(e.centre, l.contours), e.cle).toBe(true);
    }
});

it('assemble des limites données dans le désordre et dans les deux sens', () => {
  const [a, b, c, d] = [[0, 0], [1, 0], [1, 1], [0, 1]] as [number, number][];
  const [contour, ...reste] = assembler([[a!, b!], [d!, c!, b!], [d!, a!]]);
  expect(reste).toEqual([]);
  expect(contour).toEqual([a, b, c, d, a]);
});

it('chaque chef-lieu est dans sa région', async () => {
  const { lieux, chefsLieux } = await ouvrirPays();
  expect(chefsLieux).toHaveLength(33);
  for (const r of lieux.regions) {
    const { p } = chefsLieux.find((c) => c.nom === r.chef_lieu)!;
    const ou = lieux.regions.find((x) => dedansTout(p, x.contours))?.nom;
    expect(ou, r.nom).toBe(r.nom);
  }
});

it('deux voisins de même niveau gardent des couleurs différentes', async () => {
  const { lieux, decoupage } = await ouvrirPays();
  const par = new Map(lieux.departements.map((l) => [l.id, l]));
  for (const [a, b] of decoupage.limites) {
    if (b === -1) continue;
    const [x, y] = [a!, b!].map((i) => par.get(decoupage.departements[i]!.id)!);
    expect(x!.couleur, `${x!.nom}, ${y!.nom}`).not.toBe(y!.couleur);
  }
});

it('les teintes et leur légende se suivent', async () => {
  const { lieux } = await ouvrirPays();
  for (const m of MESURES_PAYS)
    for (const { id } of NIVEAUX) {
      expect(new Set([0, 1, 2, 3, 4].map((i) => nomDeTranche(m, id, i))).size).toBe(5);
      for (const l of lieux[id]) expect(trancheDe(m, l)).toBeLessThan(5);
    }
  expect(nomDeTranche(MESURES_PAYS[2]!, 'regions', 0)).toBe('En baisse');
  expect(nomDeTranche(MESURES_PAYS[0]!, 'departements', 4)).toBe('400\u00a0000 et plus');
});

it('les listes, les faits et la recherche connaissent le découpage', async () => {
  const pays = await ouvrirPays();
  expect(listePays(pays)).toHaveLength(111);
  for (const l of listesDuPays(pays)) expect(Object.keys(l.lignes[0]!)).toEqual(expect.arrayContaining([...l.recherche, ...l.filtres.map((f) => f.champ)]));
  expect(JSON.stringify(faitsDuPays(pays))).not.toMatch(/NaN|undefined|Infinity/);
  const matiere = Object.assign({}, ...(await Promise.all(CHARGEMENTS.map((c) => c()))));
  const trouves = (q: string) => chercherPartout(matiere, q).find((g) => g.nom === 'Carte du pays')?.resultats ?? [];
  expect(trouves('bouaké')[0]).toMatchObject({ nom: 'Bouaké', lien: '/carte?niveau=departements&lieu=bouake' });
  expect(trouves('bouaké').map((r) => r.nom)).toContain('Gbêkê');
  expect(trouves('région poro')[0]!.nom).toBe('Poro');
  expect(trouves('Ouellé')[0]!.detail).toContain('Iffou');
});
