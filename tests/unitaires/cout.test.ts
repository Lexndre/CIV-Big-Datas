import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { FAMILLE_PETITES, FAMILLE_SERVICES, auKilo, auMilieu, coupesParCommune, enTravail, jourALaMaison, laCouche, listeCout, moisEnClair, montantPublie, petitesDepenses, plats, repas, robinetOuSachet, telephoneDuMois } from '../../src/domaines/cout';
import { nosPrix } from '../../src/domaines/nos-prix';
import type { Releve } from '../../src/data/types';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

const [cout, budget, prix, marche, fiche, { regles }, telephone] = await Promise.all([charger('cout-de-la-vie'), charger('budget-du-mois'), charger('prix-officiels'), charger('prix-marche'), charger('fiche'), charger('releves'), charger('telephone')]);
const bases = { cout, budget, prix, marche, telephone };
const net = (t: string) => t.replace(/[\u00a0\u202f]/g, ' ');

it('chaque prix publié a un produit de la fiche, un lieu, une date et une source', () => {
  const connus = new Set(fiche.produits.map((p) => p.id));
  for (const p of cout.publies) {
    expect(connus.has(p.produit), p.id).toBe(true);
    expect(p.montant[0]).toBeLessThanOrEqual(p.montant[1]);
    expect(p.debut).toMatch(/^\d{4}-\d{2}/);
    expect(p.sources[0]!.adresse).toMatch(/^https:/);
    // Un vieux prix ne peut pas se dire sûr.
    if (p.debut < '2025') expect(p.fiabilite, p.id).toBe('D');
  }
  const dates = cout.publies.map((p) => p.debut);
  expect(dates).toEqual(dates.toSorted().reverse());
});

it('les prix se lisent en clair', () => {
  expect(cout.publies.map((p) => net(montantPublie(p)))).toEqual(['environ 1 000 F', '500 F', '200 F', '300 à 350 F']);
  expect(moisEnClair('2021-12-22')).toBe('décembre 2021');
});

it('le mois se refait à la main', () => {
  const r = repas(bases, 1000, 1, 22);
  expect([r.mois, r.an]).toEqual([22_000, 264_000]);
  expect(r.part).toBeCloseTo((22_000 / 75_000) * 100, 6);
  // 75 000 F pour 40 h × 52 / 12
  expect(net(enTravail(bases, 1000))).toBe('2 h 19');
  expect(repas(bases, 0, 1, 22).mois).toBe(0);
  const mois = (jourALaMaison(bases) * 365) / 12;
  expect(mois).toBeGreaterThan(10_000);
  expect(mois).toBeLessThan(40_000);
});

it('les six plats sont là, et un prix à nous remplace le n.d.', () => {
  const six = plats(cout, fiche, []);
  expect(six.map((p) => p.id)).toEqual(['garba', 'attieke-poisson', 'placali', 'alloco', 'pain-garni', 'cafe']);
  expect(six.filter((p) => p.publie).map((p) => [p.id, p.publie!.id])).toEqual([['garba', 'garba-2026']]);
  const releves = [500, 500, 600, 600, 700].map((n, i): Releve => ({ id: String(i), produit: 'alloco', prix: n, quantite: 1, commune: 'Abobo', endroit: i % 2 ? 'Marché' : 'Gare', vendeur: 'Étal ou table', date: '2027-01-05' }));
  const avec = plats(cout, fiche, nosPrix({ releves, confirmes: [] }, fiche, regles, '2027-01-10'));
  expect(avec.find((p) => p.id === 'alloco')!.anous[0]).toMatchObject({ commune: 'Abobo', milieu: 600 });
});

it('les petites dépenses se refont à la main', () => {
  const rien = { eau: 0, couches: 0, savon: 0, lessive: 0, telephone: 0 };
  expect(petitesDepenses(bases, rien).total).toBe(0);
  // 2 sachets × 30 × 50, 2 savons à 650, une lessive à 2 050, 1 000 F de crédit, 5 couches × 30 × 111
  const m = petitesDepenses(bases, { eau: 2, couches: 5, savon: 2, lessive: 1, telephone: 1000 });
  expect(m.lignes.map((l) => l.cout)).toEqual([3000, 1000, 1300, 2050, 16_650]);
  expect(m.part).toBeCloseTo((24_000 / 75_000) * 100, 6);
  expect(telephoneDuMois(bases)).toBe(1540);
  expect(cout.menage.savons.map(auKilo)).toEqual([1081, 1250, 2000]);
  expect(cout.couches.liste.map(laCouche)).toEqual([96, 111, 252]);
  for (const x of [...cout.menage.savons, cout.menage.lessive, ...cout.couches.liste]) expect(x.promo, x.nom).toBeLessThan(x.prix);
});

it('mille litres au robinet valent cinq sachets', () => {
  const r = robinetOuSachet(bases);
  expect([r.sachets, r.milleLitres]).toEqual([5, 100_000]);
  expect(r.fois).toBeCloseTo(100_000 / 250.3, 6);
});

it('les quatre petites dépenses de la fiche ont un prix publié', () => {
  const quatre = plats(cout, fiche, [], FAMILLE_PETITES);
  expect(quatre.map((p) => [p.id, p.publie?.montant[0]])).toEqual([['eau', 50], ['savon', 650], ['lessive', 2050], ['couches', 111]]);
});

it('les prix du milieu des salons, et rien sous cinq salons', () => {
  expect(auMilieu(cout.coupes.salons)).toEqual({ salons: 18, milieu: 2000, bas: 1000, haut: 10_000 });
  expect(coupesParCommune(cout).map((c) => [c.commune, c.salons, c.milieu])).toEqual([['Cocody', 6, 2000], ['Koumassi', 8, 1500], ['Yopougon', 4, null]]);
  expect(auMilieu(cout.tresses.nattes)).toMatchObject({ salons: 9, milieu: 2000 });
  expect(auMilieu(cout.tresses.meches)).toMatchObject({ salons: 16, milieu: 15_000 });
});

it("les services de la fiche : un prix publié, ou n.d. quand il ne dit pas la même chose", () => {
  const six = plats(cout, fiche, [], FAMILLE_SERVICES);
  expect(six.map((p) => [p.id, p.publie?.montant ?? null])).toEqual([['coupe', [2000, 2000]], ['tresses', [2000, 2000]], ['couture', null], ['chemise', null], ['charge', null], ['robinet', [10_000, 20_000]]]);
});

it('la recherche trouve le garba, le thon et le repas des étudiants', async () => {
  expect(new Set(listeCout(bases).map((c) => c.id)).size).toBe(listeCout(bases).length);
  const matiere = await CHARGEMENTS[0]!();
  const trouver = (demande: string) => chercherPartout(matiere, demande).find((g) => g.nom === 'Coût de la vie')?.resultats ?? [];
  expect(net(trouver('garba')[0]!.nom)).toContain('environ 1 000 F');
  expect(trouver('thon plafond')[0]!.lien).toBe('/cout-de-la-vie#poisson');
  expect(trouver('couches bébé')[0]!.lien).toBe('/cout-de-la-vie#bebe');
  expect(trouver('coupe homme')[0]!.lien).toBe('/cout-de-la-vie#coupe-homme');
  expect(trouver('plombier')[0]!.lien).toMatch(/^\/cout-de-la-vie/);
  expect(trouver('sachet eau')[0]!.lien).toBe('/cout-de-la-vie#sachet');
  expect(trouver('repas étudiant')[0]!.lien).toBe('/cout-de-la-vie#universite');
});
