import { beforeAll, expect, test } from 'vitest';
import { rassembler } from '../../src/domaines/catalogue';
import { construireRegion, enEntier, lireRegions, ouvrirRegion, situerVille, type Matiere, type PageRegion } from '../../src/domaines/regions';

let matiere: Matiere;
let pages: PageRegion[];
beforeAll(async () => {
  matiere = await lireRegions();
  pages = matiere.pays.lieux.regions.map((r) => construireRegion(matiere, r.id)!);
});

const page = (id: string) => pages.find((p) => p.region.id === id)!;
const ligne = (p: PageRegion, id: string) => p.themes.flatMap((t) => t.lignes).find((l) => l.id === id)!;

test('chacune des 33 a sa fiche, avec les mêmes chiffres dans le même ordre', async () => {
  expect(pages).toHaveLength(33);
  const ids = (p: PageRegion) => p.themes.flatMap((t) => t.lignes.map((l) => l.id));
  for (const p of pages) expect(ids(p)).toEqual(ids(pages[0]!));
  expect(new Set(ids(pages[0]!)).size).toBe(30);
  expect(await ouvrirRegion('paris')).toBeNull();
});

test('un chiffre qui manque reste « n.d. », sans rang ni calcul', () => {
  const absents = pages.flatMap((p) => p.themes.flatMap((t) => t.lignes.filter((l) => l.valeur === 'n.d.').map((l) => ({ region: p.region.id, l }))));
  expect(absents.every(({ l }) => l.detail === null)).toBe(true);
  const de = (region: string) => absents.filter((a) => a.region === region).map(({ l }) => l.id);
  expect(de('belier')).toEqual(['cepe', 'bepc', 'bac', 'presents-cepe', 'presents-bac', 'riz-local']);
  expect(de('yamoussoukro')).toEqual(['sante-privee', 'par-prive']);
  expect(JSON.stringify(pages.map((p) => [p.faits, p.themes]))).not.toMatch(/NaN|Infinity|undefined/);
});

test('les totaux des régions retombent sur ceux du pays', () => {
  const total = (id: string) => ligne(page('poro'), id).graphique.forme;
  const somme = (id: string) => {
    const f = total(id);
    return f.type === 'barres' ? f.lignes.reduce((n, l) => n + l.parts[0]!.valeur, 0) : NaN;
  };
  // Le recensement arrondit par région.
  expect(Math.abs(somme('habitants') - matiere.population.pays.habitants)).toBeLessThan(100);
  expect(somme('pharmacies')).toBe(matiere.pharmacies.territoires.reduce((n, t) => n + (t.pharmacies ?? 0), 0));
  expect(somme('sante-privee')).toBe(matiere.sante.territoires.reduce((n, t) => n + (t.etablissements_prives ?? 0), 0));
  expect(somme('formelles') + somme('informelles')).toBe(somme('entreprises'));
});

test('deux directions dans une région : leurs admis sur leurs présents', () => {
  const [a, b] = matiere.education.directions.liste.filter((d) => d.nom.startsWith('Bouaké'));
  const taux = (100 * (a!.bac.admis! + b!.bac.admis!)) / (a!.bac.presents! + b!.bac.presents!);
  expect(ligne(page('gbeke'), 'bac').valeur).toBe(`${taux.toFixed(1).replace('.', ',')}\u00a0%`);
});

test('chaque ville, direction et marché tombe dans une région, et une seule', () => {
  const { pays, sante, supermarches, education, 'prix-marche': marche } = matiere;
  const villes = [
    ...sante.etablissements.filter((e) => e.zone !== 'Abidjan').map((e) => e.ville),
    ...supermarches.magasins.filter((m) => m.zone !== 'Abidjan').map((m) => m.ville),
    ...education.directions.liste.map((d) => d.nom.replace(/ \d$/, '')),
    ...marche.bulletin.villes.map((v) => v.nom),
  ].filter((v) => v !== null);
  expect(villes.filter((v) => !situerVille(pays, v!))).toEqual([]);
  const ranges = pages.reduce((n, p) => n + p.hopitaux.length, 0);
  expect(ranges).toBe(sante.etablissements.filter((e) => e.zone !== 'Abidjan').length);
});

test('les sous-préfectures d’un département font sa population', () => {
  for (const { region, sousPrefectures } of pages)
    for (const d of region.enfants) {
      const siennes = sousPrefectures.get(d.id)!;
      expect(siennes.length).toBe(matiere.pays.decoupage.departements.find((x) => x.id === d.id)!.sous_prefectures.length);
      expect(Math.abs(siennes.reduce((n, s) => n + s.habitants, 0) - d.habitants), d.nom).toBeLessThan(10);
    }
});

test('le catalogue mène aux fiches, avec un nom complet', async () => {
  expect(enEntier(page('abidjan').region)).toBe("District d'Abidjan");
  expect(enEntier(page('yamoussoukro').region)).toBe('District de Yamoussoukro');
  const donnees = await rassembler();
  expect(donnees.find((d) => d.id === 'poro-par-pharmacie')).toMatchObject({ domaine: 'Hôpitaux et cliniques', lien: '/carte/poro?chiffre=par-pharmacie#statistiques', texte: expect.stringContaining('région Poro') });
  expect(new Set(donnees.map((d) => d.id)).size).toBe(donnees.length);
});
