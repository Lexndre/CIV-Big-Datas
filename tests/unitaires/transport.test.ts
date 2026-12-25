import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { comparer, listeTransport } from '../../src/domaines/transport';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

it('chaque prix a une source, une date et une caisse où le voir', async () => {
  const transport = await charger('transport');
  const liste = listeTransport(transport);
  expect(new Set(liste.map((p) => p.id)).size).toBe(liste.length);
  for (const p of liste) {
    expect(p.valeur, p.id).toMatch(/\d\sF$/);
    expect(p.preuve.debut <= p.preuve.collecte_le, p.id).toBe(true);
    expect(p.preuve.sources.length, p.id).toBeGreaterThan(1);
  }
  for (const t of transport.cars.trajets) expect(t.mini, t.arrivee).toBeLessThan(t.maxi);
  // Les cars ne viennent d'aucune source officielle : ils restent des estimations.
  expect(new Set(liste.filter((p) => p.estime).map((p) => p.ancre))).toEqual(new Set(['cars']));
});

it('compare le ticket et l’abonnement', () => {
  expect(comparer(3000, 200, 44)).toBe('Tu\u00a0gagnes 5\u00a0800\u00a0F');
  // À quinze trajets, c'est le même prix : l'abonnement gagne au seizième.
  expect(comparer(3000, 200, 15)).toBe('Dès 16\u00a0trajets');
  expect(comparer(3000, 200, 16)).toContain('200');
  expect(comparer(15000, 200, 0)).toBe('Dès 76\u00a0trajets');
});

it('un trajet en wôrô-wôrô relevé un jour prendra sa place tout seul', async () => {
  const transport = await charger('transport');
  const woro_woro = { ...transport.gbaka, depart: 'Cocody', trajets: [{ arrivee: 'Plateau', montant: 1 }] };
  expect(listeTransport({ ...transport, woro_woro }).find((p) => p.ancre === 'woro-woro')).toMatchObject({ nom: 'Wôrô-wôrô de Cocody à Plateau' });
  expect(listeTransport(transport).some((p) => p.ancre === 'woro-woro')).toBe(false);
});

it('la recherche mène au bon prix', async () => {
  const matiere = await CHARGEMENTS[0]!();
  const liens = (q: string) => chercherPartout(matiere, q).find((g) => g.nom === 'Prix des trajets')?.resultats.map((r) => r.lien);
  expect(liens('prix du ticket express')).toEqual(['/transport#bus']);
  expect(liens('car korhogo')).toEqual(['/transport#cars']);
  expect(liens('gbaka adjamé')).toEqual(['/transport#gbaka']);
  expect(liens('péage singrobo')).toEqual(['/transport#peages']);
  // Pas encore de prix : la page reste trouvable.
  expect(liens('wôrô-wôrô')).toBeUndefined();
  expect(chercherPartout(matiere, 'wôrô-wôrô').flatMap((g) => g.resultats).map((r) => r.lien)).toContain('/transport');
});
