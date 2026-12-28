import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { ancien, classer, lieux, listeMarche, semaine } from '../../src/domaines/marche';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

it('chaque prix du bulletin est complet et cohérent', async () => {
  const { bulletin } = await charger('prix-marche');
  const villes = bulletin.villes.map((v) => v.id);
  expect(new Set(villes).size).toBe(villes.length);
  expect(bulletin.debut < bulletin.fin && bulletin.fin <= bulletin.collecte_le).toBe(true);
  for (const p of bulletin.produits) {
    // Une ville oubliée se verrait comme un prix absent : elle doit être écrite, avec null.
    expect(Object.keys(p.prix), p.id).toEqual(villes);
    for (const [ville, prix] of Object.entries(p.prix)) {
      if (!prix) continue;
      const [mini, maxi, moyen] = prix;
      expect(mini > 0 && mini <= moyen && moyen <= maxi, `${p.id} ${ville}`).toBe(true);
      // Un zéro de trop, comme la tomate d'Aboisso.
      expect(maxi / mini, `${p.id} ${ville}`).toBeLessThan(5);
    }
  }
});

it('chaque prix de la liste a un lieu où le voir, une source et une date', async () => {
  const liste = listeMarche(await charger('prix-marche'));
  expect(new Set(liste.map((p) => p.id)).size).toBe(liste.length);
  for (const p of liste) {
    expect(p.montant, p.id).toBeGreaterThan(0);
    expect(p.date, p.id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(p.preuve.sources.length, p.id).toBeGreaterThan(0);
  }
  expect(liste.find((p) => p.id === 'riz-importe-abidjan')).toMatchObject({ montant: 595, ancre: 'abidjan' });
  expect(liste.some((p) => p.id === 'tomate-aboisso')).toBe(false);
});

it('un prix d’attiéké relevé un jour prendra sa place tout seul', async () => {
  const marche = await charger('prix-marche');
  const attieke = { ...marche.huile_rouge, releves: [{ lieu: 'Dabou', unite: 'kilo', montant: 1, date: '2027-01-05' }] };
  expect(listeMarche({ ...marche, attieke }).at(-1)).toMatchObject({ nom: 'Attiéké à Dabou', ancre: 'attieke', unite: 'le kilo' });
});

it('classe les villes sans celles qui n’ont pas de prix', async () => {
  const { bulletin } = await charger('prix-marche');
  const rang = classer(bulletin.villes, bulletin.produits.find((p) => p.id === 'riz-importe')!);
  expect(rang).toHaveLength(21);
  expect([rang[0]!.moyen, rang.at(-1)!.nom]).toEqual([400, 'Agboville']);
});

it('écrit les villes et les dates simplement', () => {
  expect(lieux(['Man'])).toBe('à Man');
  expect(lieux(['Man', 'Daloa', 'Odienné'])).toBe('à Man, Daloa et Odienné');
  expect(lieux(['a', 'b', 'c', 'd'])).toBe('dans 4 villes');
  expect(semaine('2026-12-14', '2026-12-20')).toBe('du 14 au 20 décembre 2026');
  expect(semaine('2026-12-28', '2027-01-03')).toBe('du 28 décembre 2026 au 3 janvier 2027');
  expect([ancien('2026-12-20', '2027-01-20'), ancien('2026-12-20', '2027-01-21')]).toEqual([false, true]);
});

it('la recherche mène au prix de la bonne ville', async () => {
  const matiere = await CHARGEMENTS[0]!();
  const groupe = (q: string) => chercherPartout(matiere, q).find((g) => g.nom === 'Prix du marché');
  expect(groupe('riz')!.resultats[0]).toMatchObject({ nom: 'Riz importé à Abidjan\u00a0: 595\u00a0F', lien: '/prix-du-marche#abidjan' });
  expect(groupe('prix du riz à Bouaké')!.resultats.map((r) => r.lien)).toEqual(['/prix-du-marche#bouake', '/prix-du-marche#bouake']);
  expect(groupe('viande')!.resultats[0]!.nom).toContain('Bœuf à Abidjan');
  expect(groupe('pain')!.resultats[0]!.lien).toBe('/prix-du-marche#pain');
  // Pas encore de prix : la page reste trouvable.
  expect(groupe('attiéké')).toBeUndefined();
  expect(chercherPartout(matiere, 'attiéké').find((g) => g.nom === 'Sujets')!.resultats.map((r) => r.lien)).toEqual(['/prix-du-marche', '/cout-de-la-vie', '/metiers']);
});
