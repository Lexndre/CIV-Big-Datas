import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { attenduLongtemps, listeSeSoigner, parmi, visite } from '../../src/domaines/se-soigner';
import { estSentiEnDanger, heuresEntre, listeSecurite, parJour } from '../../src/domaines/securite';

const [soins, securite] = await Promise.all([charger('se-soigner'), charger('securite')]);
const somme = (parts: number[]) => parts.reduce((a, b) => a + b, 0);

it('la CMU laisse 30 % à payer, et une visite sans tarif reste vide', () => {
  const [village, , general] = soins.public.niveaux;
  expect(visite(general!, 'specialiste', soins.public.part)).toEqual({ tarif: 2000, assure: 600 });
  expect(visite(village!, 'urgences', soins.public.part)).toBeNull();
});

it("l'attente se compte parmi les personnes allées à l'hôpital", () => {
  const { longtemps, alles } = soins.attente;
  expect(longtemps.jamais + attenduLongtemps(longtemps)).toBeCloseTo(alles, 0);
  expect(parmi(attenduLongtemps(longtemps), alles)).toBe(67);
});

it('les parts font cent', () => {
  const { jamais, parfois, souvent } = soins.manque;
  for (const parts of [soins.trajet.parts.map((p) => p.part), [jamais, parfois, souvent], securite.route.victimes.map((v) => v.part), securite.danger.reponses.map((r) => r.part)]) expect(Math.abs(somme(parts) - 100)).toBeLessThan(0.5);
  expect(soins.maternite.pays + soins.maternite.maison).toBe(100);
});

it('la route : un mort toutes les sept heures', () => {
  expect(heuresEntre(securite.route.morts)).toBe(7);
  expect(parJour(164, 42)).toBe(3.9);
  expect(estSentiEnDanger(securite.danger)).toBe(36.5);
});

it('chaque ligne du catalogue est unique et sourcée', () => {
  for (const lignes of [listeSeSoigner(soins), listeSecurite(securite)]) {
    expect(new Set(lignes.map((l) => l.id)).size).toBe(lignes.length);
    for (const l of lignes) {
      expect(l.preuve.sources.length, l.id).toBeGreaterThan(0);
      expect(l.id).toMatch(/^[a-z0-9-]+$/);
    }
  }
});
