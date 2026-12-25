import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { MOTS, PORTRAITS, anneeDe, listeAgriculture, parMois, prixDuKilo, record } from '../../src/domaines/agriculture';
import { MOTS as MOTS_ECONOMIE } from '../../src/domaines/economie';
import { echelle } from '../../src/domaines/outils';
import { MOTS as MOTS_TRAVAIL } from '../../src/domaines/travail';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

it('les cinq cultures ont leurs récoltes et leurs prix, dans le bon ordre', async () => {
  const { cultures } = await charger('agriculture');
  expect(cultures.map((c) => c.id)).toEqual(Object.keys(PORTRAITS));
  for (const c of cultures) {
    const { tonnes } = c.production;
    expect(tonnes.every((t) => Number.isInteger(t) && t > 0), c.id).toBe(true);
    // La dernière récolte est bien celle que la source date.
    expect(String(anneeDe(c, tonnes.length - 1)), c.id).toBe(c.production.debut);
    const dates = c.prix.liste.map((p) => p.date);
    expect(dates, c.id).toEqual([...new Set(dates)].toSorted());
    // Sans trou : la courbe compte une place par campagne ou par mois.
    const [premier, dernier] = [dates[0]!, dates.at(-1)!];
    expect(parMois(c) ? 12 : Number(dernier) - Number(premier) + 1, c.id).toBe(dates.length);
    expect(c.monde.part).toBeLessThan(100);
    if (c.monde.rang === 1) expect(c.monde.part).toBeGreaterThan(20);
  }
});

it('le prix en cours et le record sont ceux des annonces', async () => {
  const { cultures } = await charger('agriculture');
  const prix = Object.fromEntries(cultures.map((c) => [c.id, prixDuKilo(c)]));
  expect(prix.cacao).toEqual({ prix: 1200, nom: '2026-2027', avant: 2800 });
  expect(prix.hevea).toEqual({ prix: 555, nom: 'Décembre 2026', avant: null });
  expect(prix.coton!.prix).toBe(prix.coton!.avant);
  expect(record(cultures[0]!)).toEqual({ annee: 2022, tonnes: 2_358_991 });
  expect(record(cultures[1]!).annee).toBe(2000);
});

it('la courbe garde un haut rond', () => {
  expect(echelle(2.359)).toEqual([0, 1.5, 3]);
  expect(echelle(2800)).toEqual([0, 1500, 3000]);
  expect(echelle(559)).toEqual([0, 300, 600]);
  expect(echelle(1000)).toEqual([0, 500, 1000]);
});

it('la recherche trouve les prix, les récoltes et les mots', async () => {
  const liste = listeAgriculture(await charger('agriculture'));
  const tous = [...liste, ...MOTS, ...MOTS_TRAVAIL, ...MOTS_ECONOMIE];
  expect(new Set(tous.map((e) => e.id)).size).toBe(tous.length);
  const matiere = await CHARGEMENTS[0]!();
  const trouver = (q: string, groupe: string) => chercherPartout(matiere, q).find((g) => g.nom === groupe)?.resultats ?? [];
  expect(trouver('prix cacao', 'Agriculture')[0]).toMatchObject({ nom: 'Prix du cacao\u00a0: 1\u00a0200\u00a0F le kilo', lien: '/agriculture?culture=cacao#prix' });
  expect(trouver('noix de cajou', 'Agriculture')[0]!.nom).toContain("Prix de l'anacarde");
  expect(trouver('récolte coton 2023', 'Agriculture')[0]!.lien).toBe('/agriculture?culture=coton&annee=2023#recoltes');
  expect(trouver('bord champ', 'Mots expliqués')[0]!.lien).toBe('/agriculture#mot-bord-champ');
});
