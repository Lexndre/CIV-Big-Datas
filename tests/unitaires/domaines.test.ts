import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { listeCatalogue, rassembler } from '../../src/domaines/catalogue';
import { chercher, csv, indexer, normaliser } from '../../src/domaines/recherche';
import { BESOINS, besoinsDe, pagesDuBesoin } from '../../src/contenu/besoins';
import { FAMILLES, REGISTRE, SUJETS } from '../../src/domaines/registre';
import { classes } from '../../src/domaines/tableau';

const ouvrir = async (id: string) => {
  const { default: definition } = await REGISTRE.find((d) => d.id === id)!.charger();
  return { definition, contenu: await definition.construire() };
};

it.each(REGISTRE.map((d) => d.id))('%s : contenu complet, sans trou de calcul', async (id) => {
  const { definition, contenu } = await ouvrir(id);
  const { chiffres, petites, statistiques, listes } = contenu;
  expect(JSON.stringify({ chiffres, petites, statistiques })).not.toMatch(/NaN|undefined|Infinity/);
  const ids = [...chiffres, ...petites, ...statistiques].map((x) => x.id).concat('statistiques', 'petites-donnees', 'details', 'methode');
  expect(new Set(ids).size).toBe(ids.length);
  for (const x of [...chiffres, ...petites, ...statistiques]) expect(x.source, x.id).toBeTruthy();
  for (const l of listes) {
    expect(l.lignes.length).toBeGreaterThan(0);
    const champs = Object.keys(l.lignes[0]!);
    expect(champs).toEqual(expect.arrayContaining([...l.recherche, ...l.filtres.map((f) => f.champ)]));
  }
  for (const s of definition.sources) expect(s.adresse).toMatch(/^https?:/);
});

it("les adresses des sources sont celles de l'ancien site", async () => {
  const html = readFileSync('reference/site-actuel.html', 'utf8');
  const adresses = new Set([...html.matchAll(/href="(https?:[^"]+)"/g)].map((m) => m[1]!.replaceAll('&amp;', '&')));
  for (const { id } of REGISTRE) {
    const { definition } = await ouvrir(id);
    for (const s of definition.sources) expect([...adresses], s.nom).toContain(s.adresse);
  }
});

it('les repères et les petites données viennent des fichiers du site', async () => {
  const [reperes, pharmacies, isolees] = await Promise.all([charger('reperes'), charger('pharmacies'), charger('petites-donnees')]);
  const html = readFileSync('reference/site-actuel.html', 'utf8').replace(/[\u00a0\u202f]/g, ' ');
  const communes = Object.fromEntries(pharmacies.territoires.filter((t) => t.type === 'Commune').map((t) => [t.nom, t.population]));
  expect(reperes.population.communes).toEqual(communes);
  const valeur = (id: string) => isolees.find((d) => d.id === id)!.valeur;
  expect(valeur('population-pays')).toBe(reperes.population.pays);
  expect(valeur('population-yopougon')).toBe(communes.Yopougon);
  expect(valeur('population-plateau')).toBe(communes.Plateau);
  const { nature, enregistrement, personnel } = reperes.sante_privee;
  const nombres = [reperes.population.pays, reperes.population.abidjan, ...nature.map((n) => n.nombre), ...Object.values(enregistrement).flatMap(Object.values), ...personnel.flatMap((p) => [p.temps_plein, p.temps_partiel])];
  for (const n of nombres) expect(html).toMatch(new RegExp(`(?<!\\d)${n}(?!\\d)`));
  for (const phrase of ['1 218 lignes', '1 400 officines', '200 points de vente']) expect(html).toContain(phrase);
});

it('range les valeurs dans la bonne classe', () => {
  expect(classes([1, 10, 11, 30], 10)).toEqual([
    { nom: '1-10', nombre: 2 },
    { nom: '11-20', nombre: 1 },
    { nom: '21-30', nombre: 1 },
  ]);
  expect(classes([], 10)).toEqual([]);
});

it('cherche sans accents et exporte un CSV lisible', () => {
  expect(normaliser('Sainte-Thérèse')).toBe('ste therese');
  const liste = { ...listeCatalogue([]), recherche: ['nom'], lignes: [{ nom: 'Pharmacie St Éloi', a: 'x;y' }, { nom: 'Autre', a: 'dit "oui"' }] };
  expect(chercher(liste, indexer(liste), 'saint eloi', {})).toHaveLength(1);
  expect(chercher(liste, indexer(liste), '', { nom: 'Autre' })).toHaveLength(1);
  expect(csv(liste.lignes)).toBe('\ufeffnom;a\r\nPharmacie St Éloi;"x;y"\r\nAutre;"dit ""oui"""\r\n');
});

it('le catalogue réunit tout, une seule fois', async () => {
  const donnees = await rassembler();
  expect(new Set(donnees.map((d) => d.id)).size).toBe(donnees.length);
  expect(new Set(donnees.map((d) => d.domaine))).toEqual(new Set([...REGISTRE.map((d) => d.nom), 'Population', 'Éducation', 'Économie', 'Travail', 'La débrouille', 'Grandes villes', 'Mon quartier', 'Famille et solidarité', 'Se soigner', 'Sécurité et secours', 'Agriculture', 'Commerce extérieur', 'Culture et sport', 'Nature et climat', 'Téléphone et internet', 'Logement, eau et énergie', 'Vie publique et élections', 'Nos calculs', 'Coût de la vie', 'Abidjan', 'Bouaké', 'Yamoussoukro', 'Numéros utiles', 'Démarches', 'Prix officiels', 'Prix du marché', 'Transport']));
  expect(JSON.stringify(donnees)).not.toMatch(/NaN|undefined/);
});

it('le menu montre chaque page une seule fois, et seulement des pages ouvertes', () => {
  const auMenu = FAMILLES.flatMap((f) => [...f.pages]) as string[];
  expect(new Set(auMenu).size).toBe(auMenu.length);
  const ouvertes = SUJETS.map((s) => s.id);
  expect(auMenu.filter((id) => !ouvertes.includes(id))).toEqual([]);
  // Notre méthode se trouve par « Toutes les données » et « À propos ».
  expect(ouvertes.filter((id) => !auMenu.includes(id))).toEqual(['releves']);
  for (const { nom, detail } of SUJETS) expect(detail.length, nom).toBeLessThanOrEqual(62);
});

it('chaque besoin mène à deux ou trois pages ouvertes', () => {
  expect(BESOINS).toHaveLength(12);
  for (const b of BESOINS) expect([2, 3], b.phrase).toContain(pagesDuBesoin(b).length);
  for (const f of FAMILLES) expect(new Set(besoinsDe(f.id)).size).toBe(4);
  expect(new Set(FAMILLES.flatMap((f) => besoinsDe(f.id))).size).toBe(12);
});
