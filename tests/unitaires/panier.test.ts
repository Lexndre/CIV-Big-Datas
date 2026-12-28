import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { avecUnSmig, classerPar, listePaniers, mesures, panier, paniers, prixIci, regionDe, sans } from '../../src/domaines/panier';
import { marmite, type BasesDuMois } from '../../src/domaines/smig';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

const bases = async (): Promise<BasesDuMois> => ({
  budget: await charger('budget-du-mois'),
  prix: await charger('prix-officiels'),
  marche: await charger('prix-marche'),
  transport: await charger('transport'),
  logement: await charger('logement'),
});

it("à Abidjan, c'est la même marmite que dans la partie SMIG", async () => {
  const b = await bases();
  expect(panier(b, 'abidjan').total).toBeCloseTo(marmite(b).reduce((t, a) => t + a.cout, 0), 6);
});

it('la marmite de Daloa se refait à la main', async () => {
  const b = await bases();
  // Riz 400, manioc 60, banane 250, chinchard 1 700, bœuf 3 000, pain 200, huile 1 333, oignon 700, tomate 750
  expect(panier(b, 'daloa').total).toBeCloseTo(6.5 * 400 + 14 * 60 + 19.5 * 250 + 2 * 1700 + 3000 + 8 * 200 + 1200 / 0.9 + 700 + 0.5 * 750, 6);
});

it('le riz est le moins cher des deux, et un prix absent reste absent', async () => {
  const b = await bases();
  const riz = { prix: 'riz-importe' };
  expect(prixIci(b, 'korhogo', riz)).toBe(360);
  // Pas de riz importé à Minignan, mais du riz local.
  expect(prixIci(b, 'minignan', riz)).toBe(400);
  expect(prixIci(b, 'gagnoa', riz)).toBeNull();
});

it("une ville où il manque un prix n'entre pas dans le classement", async () => {
  const b = await bases();
  const incompletes = paniers(b).filter((p) => p.manque.length);
  expect(incompletes.map((p) => p.nom)).toEqual(['Man', 'Gagnoa', 'Aboisso', 'Yamoussoukro']);
  const classement = classerPar(b, 'panier');
  expect(classement.slice(-4).every((c) => c.valeur === null)).toBe(true);
  const connues = classement.map((c) => c.valeur).filter((v) => v !== null);
  expect(connues).toEqual(connues.toSorted((x, y) => x - y));
  expect(sans(['oignon', 'tomate'])).toBe('sans oignon ni tomate');
  expect(avecUnSmig(b, 'man', 1).complet).toBe(false);
});

it('chaque mesure classe les 24 villes, avec au moins un prix', async () => {
  const b = await bases();
  for (const m of mesures(b)) {
    const liste = classerPar(b, m.id);
    expect(liste, m.nom).toHaveLength(24);
    expect(liste[0]!.valeur, m.nom).not.toBeNull();
  }
});

it('chaque ville a sa région sur la carte, et une seule', async () => {
  const { marche } = await bases();
  const { regions } = await charger('population');
  const ids = marche.bulletin.villes.map((v) => regionDe(v.region, regions.liste));
  expect(ids).not.toContain(undefined);
  expect(new Set(ids).size).toBe(ids.length);
});

it('la recherche mène à la marmite de ma ville', async () => {
  const liste = listePaniers(await bases());
  expect(new Set(liste.map((c) => c.id)).size).toBe(liste.length);
  const matiere = await CHARGEMENTS[0]!();
  const trouver = (demande: string) => chercherPartout(matiere, demande).find((g) => g.nom === 'Nos calculs')?.resultats ?? [];
  expect(trouver('nourriture du mois korhogo')[0]?.lien).toBe('/calculs?ville=korhogo#ici');
  expect(trouver('smig man')).toBeDefined();
});
