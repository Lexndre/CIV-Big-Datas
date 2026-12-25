import { expect, it } from 'vitest';
import { chercherQuartier, FAMILLES, idCommune, ouvrirAbidjan, ouvrirPoints } from '../../src/carte/abidjan';
import { couleur } from '../../src/carte/couleurs';
import { placer } from '../../src/carte/etiquettes';
import { MESURES, nomTranche, TEINTES, tranche } from '../../src/carte/teintes';
import { cadre, cheminRues, dedans, dedansTout, projeter } from '../../src/carte/projection';
import { chargerRues } from '../../src/data/chargement';
import type { Point } from '../../src/data/types';
import { somme } from '../../src/domaines/outils';

const donnees = await ouvrirAbidjan();
const { carte, decret, communes, quartiers, services, faits, listes } = donnees;
const contours = new Map(carte.communes.map((c) => [c.nom, c.trace.map(([x, y]) => projeter(x, y))]));
const ou = (p: Point) => [...contours].filter(([, t]) => dedans(p, t)).map(([n]) => n);

it('les 13 communes ne se chevauchent pas', () => {
  expect(communes).toHaveLength(13);
  const c = cadre(carte.communes.flatMap((x) => x.trace));
  for (let i = 0; i < 60; i++)
    for (let j = 0; j < 60; j++) expect(ou([c.x + (c.l * (i + 0.5)) / 60, c.y + (c.h * (j + 0.5)) / 60]).length).toBeLessThanOrEqual(1);
  for (const x of communes) expect(x.terre, x.nom).toBeLessThanOrEqual(x.superficie);
  expect(new Set(communes.map((x) => couleur(x.nom))).size).toBe(13);
  expect(somme(communes, (x) => x.population)).toBe(6_321_017);
});

it('chaque quartier est dans sa commune, une seule fois', () => {
  expect(somme(communes, (c) => c.quartiers.length)).toBe(quartiers.length);
  expect(new Set(quartiers.map((q) => q.id)).size).toBe(quartiers.length);
  // Un même nom deux fois dans une commune : seulement pour deux endroits vraiment éloignés.
  for (const q of quartiers) for (const h of q.homonymes) if (h.commune === q.commune) expect(Math.hypot(h.p[0] - q.p[0], h.p[1] - q.p[1]) * 0.1106, q.nom).toBeGreaterThan(1.5);
  // Près d'une limite simplifiée à quelques mètres, un point peut basculer. Aucun ne le fait aujourd'hui, ou presque.
  const ailleurs = quartiers.filter((q) => ou(q.p)[0] !== q.commune).map((q) => q.nom);
  expect(ailleurs.length, ailleurs.join()).toBeLessThanOrEqual(2);
});

it('chaque commissariat est dans sa commune, une seule fois', () => {
  expect(new Set([...services, ...quartiers].map((s) => s.id)).size).toBe(services.length + quartiers.length);
  const numeros = services.flatMap((s) => s.numero ?? []);
  expect(new Set(numeros).size).toBe(numeros.length);
  for (const s of services) expect(ou(s.p), s.nom).toEqual([s.commune]);
  // La méthode dit que le 25ᵉ manque : à corriger le jour où il arrive.
  expect(numeros).not.toContain(25);
  for (const demande of ['commissariat 8', 'Commissariat 8e', 'commissariat du 8ème arrondissement']) expect(chercherQuartier(donnees, demande)[0]?.nom, demande).toBe('Commissariat du 8ᵉ arrondissement');
  // Un nom de quartier passe avant les commissariats.
  expect(chercherQuartier(donnees, 'abobo')[0]).toMatchObject({ detail: 'Commune' });
});

it('les hôpitaux sont triés et sans doublon', () => {
  const soins = services.filter((s) => FAMILLES.find((f) => f.id === 'lieux-de-sante')!.types.includes(s.type));
  expect(soins.filter((s) => s.type === 'chu').map((s) => s.nom).sort()).toEqual(['CHU de Cocody', 'CHU de Treichville', 'CHU de Yopougon', 'CHU d’Angré']);
  const grands = soins.filter((s) => s.type === 'chu' || s.type === 'hopital');
  expect(new Set(grands.map((s) => s.nom)).size).toBe(grands.length);
  for (const s of soins) for (const t of soins) if (s !== t && s.nom === t.nom) expect(Math.hypot(s.p[0] - t.p[0], s.p[1] - t.p[1]) * 110.6, s.nom).toBeGreaterThan(200);
  for (const s of soins) expect(s.note === undefined || s.note.lien.startsWith('https://')).toBe(true);
  expect(chercherQuartier(donnees, 'chu cocody')[0]?.nom).toBe('CHU de Cocody');
});

it('les marchés et les gares sont triés', () => {
  const nombre = (type: string) => services.filter((s) => s.type === type).length;
  expect(nombre('grandmarche')).toBeGreaterThan(15);
  expect(nombre('gare')).toBeGreaterThan(15);
  expect(nombre('lagunaire')).toBeGreaterThan(10);
  // Toutes les sortes ont une famille, et une seule.
  expect(services.filter((s) => FAMILLES.filter((f) => f.types.includes(s.type)).length !== 1)).toEqual([]);
  // Aucun lieu nommé seulement « Marché » ou « Gare ».
  expect(services.filter((s) => /^(petit )?(marché|gare)( routière)?$/i.test(s.nom))).toEqual([]);
  // Une gare qui porte le nom d'une autre commune dit que c'est une destination.
  expect(services.filter((s) => s.nom === 'Gare de Bingerville')).toEqual([]);
});

it('chaque commune a sa mairie', () => {
  for (const c of communes) expect(c.services.filter((s) => s.type === 'mairie').length, c.nom).toBeGreaterThan(0);
  expect(chercherQuartier(donnees, 'mairie cocody')[0]?.nom).toBe('Mairie de Cocody');
  expect(services.filter((s) => s.type === 'universite').map((s) => s.nom)).toContain('Université Félix Houphouët-Boigny');
});

it('les points sont dans leur commune et ont un vrai nom', async () => {
  const points = await ouvrirPoints();
  expect(new Set([...points, ...services, ...quartiers].map((s) => s.id)).size).toBe(points.length + services.length + quartiers.length);
  for (const type of ['pharmacie', 'banque', 'magasin'] as const) expect(points.filter((p) => p.type === type).length, type).toBeGreaterThan(200);
  expect(points.filter((p) => ou(p.p)[0] !== p.commune).length).toBeLessThanOrEqual(3);
  expect(points.filter((p) => /^(pharmacie|banque|supermarché|centre commercial)$|western union|assurance/i.test(p.nom))).toEqual([]);
});

it('un petit quartier et celui qui le contient ont la même commune', () => {
  const ecarts = quartiers.filter((q) => q.parent && q.parent.commune !== q.commune).map((q) => `${q.nom} (${q.commune}) dans ${q.parent!.nom} (${q.parent!.commune})`);
  expect(ecarts).toEqual([]);
});

it('le décret de 1980 confirme les communes, sauf deux désaccords affichés', () => {
  for (const [commune, noms] of Object.entries(decret.communes)) {
    expect(communes.map((c) => c.nom)).toContain(commune);
    for (const { carte: nom } of noms) if (nom && nom !== 'commune' && nom !== 'parc') expect(quartiers.filter((q) => q.nom === nom), nom).not.toHaveLength(0);
  }
  expect(quartiers.filter((q) => q.desaccord).map((q) => [q.nom, q.commune, q.desaccord])).toEqual([
    ['Djorogobité', 'Cocody', 'Abobo'],
    ['Adiopodoumé', 'Songon', 'Yopougon'],
  ]);
  // Article 5 : Attécoubé englobe tout le parc national du Banco.
  expect(ou(projeter(-4.052, 5.386))).toEqual(['Attécoubé']);
});

it('une zone entoure son point, et un contour contient le nom', () => {
  const dehors = quartiers.filter((q) => (q.trace ?? q.zone) && !dedansTout(q.p, (q.trace ?? q.zone)!.map((t) => t.map(([x, y]) => projeter(x, y)))));
  // Le point peut tomber juste de l'autre côté de la rue, jamais plus loin.
  for (const q of dehors) {
    const d = Math.min(...(q.trace ?? q.zone)!.flat().map(([x, y]) => projeter(x, y)).map((p) => Math.hypot(p[0] - q.p[0], p[1] - q.p[1]) * 110.6));
    expect(d, q.nom).toBeLessThan(350);
  }
  expect(dehors.length).toBeLessThan(quartiers.length / 10);
});

it('les rues sont complètes et bien placées', async () => {
  const plateau = carte.communes.find((c) => c.nom === 'Plateau')!;
  const c = cadre(plateau.trace);
  const { rues } = await chargerRues('plateau');
  expect(rues.length).toBeGreaterThan(50);
  for (const [x, y] of rues) {
    const p = projeter(x! / 1e5, y! / 1e5);
    expect(p[0]).toBeGreaterThan(c.x - 10);
    expect(p[0]).toBeLessThan(c.x + c.l + 10);
    expect(p[1]).toBeGreaterThan(c.y - 10);
    expect(p[1]).toBeLessThan(c.y + c.h + 10);
  }
  for (const { nom } of communes) expect((await chargerRues(idCommune(nom).replace('commune-', ''))).rues.length, nom).toBeGreaterThan(50);
  expect(cheminRues([[-402000, 533000, 5, -3, 2, 0]])).toBe('M-402000 533000l5 -3 2 0');
});

it('les noms trompeurs sont signalés', () => {
  const de = (nom: string, commune: string) => quartiers.find((q) => q.nom === nom && q.commune === commune)!;
  expect(de('Abobo Doumé', 'Attécoubé').trompeur).toBe('Abobo');
  expect(de('Port-Bouët II', 'Yopougon').trompeur).toBe('Port-Bouët');
  expect(de('Fanny', 'Koumassi').homonymes.map((q) => q.commune)).toEqual(['Yopougon']);
});

it('la recherche trouve la commune, sans accents et avec les autres orthographes', () => {
  const premiere = (d: string) => chercherQuartier(donnees, d)[0];
  expect(premiere('angre')).toMatchObject({ nom: 'Angré', commune: 'Cocody' });
  expect(premiere('BIETRI')).toMatchObject({ commune: 'Marcory' });
  expect(premiere('blokosso')).toMatchObject({ nom: 'Blockauss', commune: 'Cocody' });
  expect(premiere('quartier tsf')).toMatchObject({ commune: 'Marcory', quartier: null });
  expect(premiere('Yopougon')).toMatchObject({ detail: 'Commune' });
  expect(chercherQuartier(donnees, '  ')).toEqual([]);
  expect(chercherQuartier(donnees, 'zzzz')).toEqual([]);
});

it('les teintes suivent les chiffres', () => {
  for (const m of MESURES) {
    const rangees = [...communes].sort((a, b) => m.valeur(a) - m.valeur(b)).map((c) => tranche(m, c));
    expect(rangees, m.id).toEqual([...rangees].sort());
    expect(new Set(rangees).size, 'aucune tranche vide').toBe(TEINTES.length);
  }
  const [, densite] = MESURES;
  expect(nomTranche(densite!, 0)).toMatch(/^Moins de 1.000$/);
  expect(tranche(densite!, communes.find((c) => c.nom === 'Koumassi')!)).toBe(4);
});

it('les textes sont complets', () => {
  expect(JSON.stringify([faits, listes])).not.toMatch(/NaN|undefined|Infinity/);
});

it('les étiquettes ne se couvrent pas, et une commune passe avant les dessins', () => {
  const e = (cle: string, x: number, genre: 'quartier' | 'commune' = 'quartier') => ({ cle, texte: 'Cocody', x, y: 0, taille: 14, genre });
  expect(placer([e('a', 0), e('b', 20), e('c', 200)]).map((x) => x.cle)).toEqual(['a', 'c']);
  expect(placer([e('a', 0, 'commune'), e('b', 20, 'commune')]).map((x) => x.cle)).toEqual(['a']);
  expect(placer([e('a', 0, 'commune')], [{ x1: -5, y1: -5, x2: 5, y2: 5 }])).toHaveLength(1);
  // Un chiffre sous un nom s'efface s'il couvre le nom d'une autre commune.
  const chiffres = placer([{ ...e('a', 0, 'commune'), sous: '1 000' }, { ...e('b', 20, 'commune'), y: 20, sous: '2 000' }]);
  expect(chiffres.map((x) => x.sous)).toEqual([undefined, '2 000']);
  expect(placer([e('a', 0)], [{ x1: -5, y1: -5, x2: 5, y2: 5 }])).toEqual([]);
});
