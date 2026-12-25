import { expect, it } from 'vitest';
import { cheminCommune, ouvrirAbidjan, ouvrirPoints } from '../../src/carte/abidjan';
import { ouvrirCommune } from '../../src/carte/commune';
import { charger } from '../../src/data/chargement';
import { rassembler } from '../../src/domaines/catalogue';

const { communes } = await ouvrirAbidjan();
const pages = await Promise.all(communes.map(async (c) => (await ouvrirCommune(cheminCommune(c.nom).split('/').at(-1)!))!));
const page = (nom: string) => pages.find((p) => p.commune.nom === nom)!;
const fait = (nom: string, id: string) => page(nom).faits.find((f) => f.id === id)!;

it('chaque commune a sa page, complète et sourcée', () => {
  expect(pages.map((p) => p?.commune.nom)).toEqual(communes.map((c) => c.nom));
  for (const p of pages) {
    expect(JSON.stringify([p.faits, p.themes, p.listes, p.pieges]), p.commune.nom).not.toMatch(/NaN|undefined|Infinity/);
    for (const x of [...p.faits, ...p.themes.flatMap((t) => t.lignes).filter((l) => !l.fictif).map((l) => l.graphique)]) expect(x.source && x.date, `${p.commune.nom} ${x.id}`).toBeTruthy();
    expect(new Set(p.faits.map((f) => f.id)).size).toBe(p.faits.length);
    expect(p.listes[0]!.lignes).toHaveLength(p.commune.quartiers.length);
  }
});

it('une adresse inconnue ne donne rien', async () => {
  expect(await ouvrirCommune('paris')).toBeNull();
});

it('les chiffres viennent du recensement et du registre', () => {
  expect(fait('Cocody', 'pharmacies').valeur).toBe('176');
  expect(fait('Anyama', 'pharmacies').valeur).toBe('22');
  expect(fait('Attécoubé', 'pharmacies').valeur).toBe('n.d.');
  expect(fait('Yopougon', 'population').texte).toContain('1er rang sur 13');
  expect(fait('Plateau', 'population').texte).toContain('au Plateau, 13e rang');
});

it('chaque lieu est dans la liste de sa commune, une seule fois', async () => {
  const { services } = await ouvrirAbidjan();
  const tous = [...services, ...(await ouvrirPoints())];
  const listes = pages.flatMap((p) => p.listes.slice(1).flatMap((l) => l.lignes.map((o) => `${p.commune.nom} ${String(o.id)}`)));
  expect(listes.sort()).toEqual(tous.map((s) => `${s.commune} ${s.id}`).sort());
});

it('une valeur inventée se dit toujours, une vraie a toujours sa source', async () => {
  const indicateurs = (await charger('stats-communes')).flatMap((t) => t.indicateurs);
  expect(new Set(indicateurs.map((i) => i.id)).size).toBe(indicateurs.length);
  for (const i of indicateurs) {
    expect(i.fictif, i.id).toBe(!(i.source && i.date));
    for (const nom of Object.keys(i.valeurs)) expect(communes.map((c) => c.nom)).toContain(nom);
  }
  const lignes = page('Cocody').themes.flatMap((t) => t.lignes);
  expect(new Set(lignes.map((l) => l.id)).size).toBe(lignes.length);
  for (const l of lignes.filter((x) => x.fictif)) expect(l.graphique.lecture.join(), l.id).toMatch(/^Exemple/);
});

it('les valeurs inventées ne vont pas dans le catalogue', async () => {
  const fictifs = (await charger('stats-communes')).flatMap((t) => t.indicateurs).filter((i) => i.fictif);
  const catalogue = await rassembler();
  for (const i of fictifs) expect(catalogue.some((d) => d.id.startsWith('commune-') && d.id.endsWith(`-${i.id}`)), i.id).toBe(false);
});
