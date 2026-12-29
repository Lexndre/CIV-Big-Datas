import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { billets, comparer, listeTransport, prixDesCars } from '../../src/domaines/transport';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

it('chaque prix a une source, une date et une caisse où le voir', async () => {
  const transport = await charger('transport');
  const liste = listeTransport(transport);
  expect(new Set(liste.map((p) => p.id)).size).toBe(liste.length);
  for (const p of liste) {
    expect(p.valeur, p.id).toMatch(/\d\sF$/);
    expect(p.preuve.debut <= p.preuve.collecte_le, p.id).toBe(true);
    // Le vendeur qui publie ses propres prix suffit, comme l'usager qui paie. Tout le reste a deux sources.
    if (!p.donne && (p.ancre !== 'cars' || p.estime)) expect(p.preuve.sources.length, p.id).toBeGreaterThan(1);
  }
  for (const t of [...transport.cars_estimes.trajets, ...transport.taxi.aeroport, ...transport.moto_taxi.lieux]) expect(t.mini).toBeLessThan(t.maxi);
  for (const t of transport.pointe.trajets) expect(t.normal, t.id).toBeLessThan(t.plus);
  // Ce qui ne vient ni d'un texte ni d'un vendeur reste une estimation.
  expect(new Set(liste.filter((p) => p.estime).map((p) => p.ancre))).toEqual(new Set(['pointe', 'taxi', 'moto-taxi', 'cars']));
  expect(liste.filter((p) => p.ancre === 'cars' && p.estime).map((p) => p.nom)).toEqual(['Car d\'Abidjan à San-Pédro', 'Car d\'Abidjan à Man']);
});

it('compare le ticket et l’abonnement', () => {
  expect(comparer(3000, 200, 44)).toBe('Tu\u00a0gagnes 5\u00a0800\u00a0F');
  // À quinze trajets, c'est le même prix : l'abonnement gagne au seizième.
  expect(comparer(3000, 200, 15)).toBe('Dès 16\u00a0trajets');
  expect(comparer(3000, 200, 16)).toContain('200');
  expect(comparer(15000, 200, 0)).toBe('Dès 76\u00a0trajets');
});

it('les wôrô-wôrô de Cocody coûtent de 200 à 700 F, comme le dit la presse', async () => {
  const { woro_woro, ...reste } = await charger('transport');
  expect(woro_woro.lignes).toHaveLength(12);
  const montants = woro_woro.lignes.flatMap((l) => l.arrets.flatMap((a) => a.montant ?? []));
  expect([Math.min(...montants), Math.max(...montants)]).toEqual([200, 700]);
  // L'article coupe la dernière ligne avant la fin : on le dit, on ne devine pas.
  expect(woro_woro.lignes.filter((l) => l.arrets.some((a) => a.montant === null)).map((l) => l.id)).toEqual(['riviera-2-angre']);
  expect(listeTransport({ woro_woro, ...reste }).find((p) => p.id === 'woro-riviera-2-angre')!.unite).toContain('n.d.');
});

it('le prix d’un car vient des billets ordinaires, le VIP est à part', async () => {
  const transport = await charger('transport');
  const { cars, cars_estimes, cars_bouake } = transport;
  expect(billets(cars.trajets.find((t) => t.arrivee === 'Bouaké')!)).toEqual({ mini: 6100, maxi: 7100, vip: null });
  expect(billets(cars.trajets.find((t) => t.arrivee === 'Yamoussoukro')!)).toEqual({ mini: 4000, maxi: 4000, vip: 9100 });
  // La page dit que le VIP a le même prix pour toutes les villes.
  expect(new Set(cars.trajets.flatMap((t) => billets(t).vip ?? []))).toEqual(new Set([9100]));
  expect(prixDesCars(transport).size).toBe(cars.trajets.length + cars_estimes.trajets.length);
  // La gare de Bouaké et les billets vendus à Abidjan donnent le même prix, dans les deux sens.
  expect(cars_bouake.trajets.find((t) => t.arrivee === 'Abidjan')!.montant).toBe(7100);
});

it("les prix donnés par un usager : ceux des bus sont ceux des tickets, ceux des taxis restent dans leur sens", async () => {
  const { lignes_bus, tickets, taxis_cocody, ...reste } = await charger('transport');
  const numeros = lignes_bus.prix.flatMap((p) => p.lignes);
  expect(new Set(numeros).size).toBe(numeros.length);
  expect(numeros).toEqual(expect.arrayContaining(Object.keys(lignes_bus.anciens)));
  for (const p of lignes_bus.prix) expect(tickets.lignes.map((t) => t.montant)).toContain(p.montant);
  const prix = (de: string, vers: string) => taxis_cocody.departs.find((d) => d.nom === de)?.prix.find((p) => p.vers.includes(vers))?.montant;
  expect([prix('Petro Ivoire', '22e arrondissement'), prix('22e arrondissement', 'Petro Ivoire'), prix('La Vie', 'Saint-Jean'), prix('Dokui', 'La Vie')]).toEqual([200, 100, 200, undefined]);
  for (const d of taxis_cocody.departs) {
    const vers = d.prix.flatMap((p) => p.vers);
    expect(new Set([...vers, d.nom]).size, d.nom).toBe(vers.length + 1);
  }
  expect(listeTransport({ lignes_bus, tickets, taxis_cocody, ...reste }).filter((p) => p.donne)).toHaveLength(numeros.length + taxis_cocody.departs.flatMap((d) => d.prix.flatMap((p) => p.vers)).length);
});

it("l'outil lit le format « Départ -> Arrivée, Arrivée : prix » et signale ce qui cloche", () => {
  const dossier = mkdtempSync(join(tmpdir(), 'taxis-'));
  const [site, recu] = [join(dossier, 'taxis.json'), join(dossier, 'recu.txt')];
  writeFileSync(site, JSON.stringify({ departs: [{ nom: 'La Vie', prix: [{ montant: 200, vers: ['Saint-Jean'] }] }] }));
  writeFileSync(recu, '# un titre\nst jean -> La vie, 22e : 300 F\nLa Vie -> Dokui :\nLa Vie -> BMW : cent\nDokui -> Chez moi 07 00 00 00 00 : 200\n');
  const sortie = execFileSync('python3', ['-B', 'outils/taxis.py', recu, '--dans', site, '--garder'], { encoding: 'utf8' });
  const lu = JSON.parse(readFileSync(site, 'utf8'));
  rmSync(dossier, { recursive: true });
  expect(sortie).toContain('ligne 4 : prix illisible');
  expect(sortie).toContain('ligne 5 : lieu illisible');
  expect(sortie).toContain('À vérifier, La Vie et Saint-Jean : 200 dans un sens, 300 dans l’autre');
  expect(lu.departs).toEqual([{ nom: 'La Vie', prix: [{ montant: 200, vers: ['Saint-Jean'] }] }, { nom: 'Saint-Jean', prix: [{ montant: 300, vers: ['22e arrondissement', 'La Vie'] }] }]);
});

it('la recherche mène au bon prix', async () => {
  const matiere = await CHARGEMENTS[0]!();
  const liens = (q: string, groupe = 'Prix des trajets') => chercherPartout(matiere, q).find((g) => g.nom === groupe)?.resultats.map((r) => r.lien);
  expect(liens('prix du ticket express')).toEqual(['/transport#bus']);
  expect(new Set(liens('car korhogo', 'Lignes et gares'))).toEqual(new Set(['/lignes#cars']));
  expect(liens('ligne 719', 'Lignes et gares')).toContain('/lignes#numeros-bus');
  expect(liens('bus 06 aéroport gare sud', 'Lignes et gares')![0]).toMatch(/^\/lignes\?sorte=bus&ligne=\d+#chercher$/);
  expect(new Set(liens('taxi 22e ena'))).toEqual(new Set(['/transport#taxis-cocody']));
  expect(liens('moto-taxi anyama')).toEqual(['/transport#moto-taxi']);
  expect(new Set(liens('wôrô-wôrô angré'))).toEqual(new Set(['/transport#woro-woro', '/transport#pointe']));
  expect(liens('taxi aéroport yopougon')).toEqual(['/transport#taxi']);
  expect(liens('taxi communal')).toContain('/transport#communal');
  expect(new Set(liens('gbaka adjamé'))).toEqual(new Set(['/transport#gbaka', '/transport#pointe']));
  expect(liens('péage singrobo', 'Voiture, moto et permis')).toEqual(['/voiture#peages']);
});
