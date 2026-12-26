import { beforeAll, expect, test } from 'vitest';
import { dedans, projeter } from '../../src/carte/projection';
import { VILLES } from '../../src/domaines/registre';
import { ouvrirVille, type PageVille } from '../../src/domaines/villes';
import { CHARGEMENTS, chercherPartout, type Matiere } from '../../src/recherche/moteur';

let pages: PageVille[];
beforeAll(async () => {
  pages = (await Promise.all(VILLES.map((v) => ouvrirVille(v.id)))).map((p) => p!);
});

test('chaque ville du registre a sa page, une ville inconnue n’en a pas', async () => {
  expect(pages.map((p) => [p.ville.carte.id, p.ville.carte.nom, p.ville.carte.region])).toEqual(VILLES.map((v) => [v.id, v.nom, v.region]));
  expect(await ouvrirVille('paris')).toBeNull();
});

test('tous les quartiers et les lieux sont dans la commune, avec un identifiant à eux', () => {
  for (const { ville } of pages) {
    const contour = ville.carte.communes[0]!.trace.map(([lon, lat]) => projeter(lon, lat));
    const tous = [...ville.quartiers, ...ville.services];
    expect(new Set(tous.map((x) => x.id)).size).toBe(tous.length);
    for (const x of tous) expect(dedans(x.p, contour), x.nom).toBe(true);
  }
});

test('un quartier déduit cite au moins deux lieux, et un quartier cité existe sur la carte', () => {
  for (const { ville } of pages) {
    for (const q of ville.quartiers) if (q.appuis) expect(q.appuis.length, q.nom).toBeGreaterThan(1);
    const noms = new Set(ville.quartiers.map((q) => q.nom));
    for (const c of ville.carte.cites.noms) if (c.carte) expect(noms, c.nom).toContain(c.carte);
  }
});

test('deux quartiers voisins de la ville n’ont pas la même teinte', () => {
  for (const { ville } of pages) {
    const enVille = ville.quartiers.filter((q) => !q.parent && q.genre === 'quartier');
    for (const q of enVille) {
      const pres = enVille.filter((v) => v !== q).sort((a, b) => Math.hypot(a.p[0] - q.p[0], a.p[1] - q.p[1]) - Math.hypot(b.p[0] - q.p[0], b.p[1] - q.p[1]))[0]!;
      expect(ville.decor.teinte(pres), `${q.nom}, ${pres.nom}`).not.toBe(ville.decor.teinte(q));
    }
  }
});

test('les chiffres de Bouaké viennent des données, sans trou ni calcul faux', async () => {
  const { faits, themes, croissance, listes } = pages.find((p) => p.ville.carte.id === 'bouake')!;
  expect(faits.map((f) => f.valeur.replace(/\s/g, ' '))).toEqual(['832 371', '536 719', '44', '121', '743 km²']);
  const lignes = themes.flatMap((t) => t.lignes);
  expect(lignes).toHaveLength(16);
  expect(new Set(lignes.map((l) => l.id)).size).toBe(16);
  expect(lignes.find((l) => l.id === 'evolution')!.valeur).toMatch(/^\+37/);
  expect(lignes.every((l) => l.valeur !== 'n.d.' && l.graphique.source)).toBe(true);
  expect(croissance!.forme).toMatchObject({ type: 'colonnes', points: [{ valeur: 175264 }, { valeur: 329850 }, { valeur: 461618 }, { valeur: 536719 }] });
  expect(listes.every((l) => l.lignes.length > 0)).toBe(true);
  expect(JSON.stringify([faits, themes])).not.toMatch(/NaN|Infinity|undefined/);
});

test('la recherche trouve un quartier et un lieu de Bouaké, même avec l’autre orthographe', async () => {
  let matiere: Matiere = {};
  for (const lire of CHARGEMENTS) matiere = { ...matiere, ...(await lire()) };
  const groupe = (demande: string, nom: string) => chercherPartout(matiere, demande).find((g) => g.nom === nom)?.resultats.map((r) => [r.nom, r.lien]);
  expect(groupe('Ahougnanssou', 'Quartiers de Bouaké')![0]![0]).toBe('Ahougnansou');
  expect(groupe('CHU Bouaké', 'Lieux de Bouaké')).toContainEqual(['CHU de Bouaké', '/villes/bouake#w315450061']);
  expect(groupe('bouaké', 'Sujets')).toContainEqual(['Bouaké', '/villes/bouake']);
});

test('les chiffres de Yamoussoukro viennent des données ; un prix absent reste « n.d. »', () => {
  const { ville, faits, themes, croissance } = pages.find((p) => p.ville.carte.id === 'yamoussoukro')!;
  expect(faits.map((f) => f.valeur.replace(/\s/g, ' '))).toEqual(['340 234', '212 670', '21', '60', '410 km²']);
  const lignes = themes.flatMap((t) => t.lignes);
  expect(lignes).toHaveLength(16);
  expect(lignes.filter((l) => l.valeur === 'n.d.').map((l) => l.id)).toEqual(['oignon']);
  expect(croissance!.forme).toMatchObject({ type: 'colonnes', points: [{ valeur: 37253 }, { valeur: 106786 }, { valeur: 155803 }, { valeur: 212670 }] });
  expect(ville.commune.nonPlaces).toEqual(['Cabinebo', 'Makora', 'Mofaitai']);
  expect(ville.carte.noms_eau.filter((n) => n.nom.startsWith('Lac n°'))).toHaveLength(10);
  expect(JSON.stringify([faits, themes])).not.toMatch(/NaN|Infinity|undefined/);
});
