import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { rassembler } from '../../src/domaines/catalogue';
import { auRecensement, listeMetiers, montantDe, parSorte } from '../../src/domaines/metiers';

const { metiers } = await charger('metiers');
const travail = await charger('travail');
const net = (t: string) => t.replace(/[\u00a0\u202f]/g, ' ');

it('quinze métiers, les mêmes que dans le questionnaire', async () => {
  expect(metiers).toHaveLength(15);
  expect(new Set(metiers.map((m) => m.id)).size).toBe(15);
  const { questionnaires } = await charger('questionnaires');
  const choix = questionnaires.find((q) => q.id === 'metier')!.questions[0]!.choix;
  expect(choix).toEqual([...metiers.map((m) => m.nom), 'Autre métier']);
});

it('chaque chiffre dit qui, où et quand, et un seul témoin ne vaut jamais mieux que C', () => {
  for (const m of metiers)
    for (const p of m.paroles) {
      expect(p.qui && p.ou, m.nom).toBeTruthy();
      expect(p.debut, m.nom).toMatch(/^\d{4}-\d\d-\d\d$/);
      expect(p.sources.length, m.nom).toBeGreaterThan(0);
      expect(['C', 'D'], m.nom).toContain(p.fiabilite);
      if (p.haut !== null) expect(p.haut, m.nom).toBeGreaterThan(p.bas);
      // Avant 2021, les prix ont trop changé.
      if (p.debut < '2021') expect(p.fiabilite, m.nom).toBe('D');
    }
});

it('le recensement ne parle que des métiers qu’il publie', () => {
  const connus = metiers.filter((m) => m.activite);
  expect(connus).toHaveLength(5);
  for (const m of connus) expect(auRecensement(m, travail), m.nom).not.toBeNull();
  expect(auRecensement(metiers.find((m) => m.id === 'livraison')!, travail)).toBeNull();
});

it('écrit les montants et les range par sorte, puis dans le catalogue', async () => {
  expect(net(montantDe({ bas: 7000, haut: 10_000, sens: null }))).toBe('7 000 à 10 000 F');
  expect(net(montantDe({ bas: 2000, haut: null, sens: 'au moins' }))).toBe('au moins 2 000 F');
  expect(parSorte(metiers, 'reste').map((l) => l.metier.id)).toEqual(['garba', 'marche', 'cabine', 'livraison', 'cireur']);
  const liste = listeMetiers(metiers);
  expect(new Set(liste.map((l) => l.id)).size).toBe(liste.length);
  const livreur = (await rassembler()).find((d) => d.id === 'metiers-livraison-0')!;
  expect(livreur).toMatchObject({ domaine: 'La débrouille', lien: '/metiers?metier=livraison#ton-metier', date: '2026-07-30' });
});
