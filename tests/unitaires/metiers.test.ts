import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { rassembler } from '../../src/domaines/catalogue';
import { auRecensement, compter, estPaye, listeMetiers, moisDe, montantDe, parHeure, parSorte } from '../../src/domaines/metiers';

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
    for (const p of [...m.paroles, ...m.depenses.map((d) => ({ ...d, qui: d.nom })), ...m.departs.map((d) => ({ ...d, qui: d.nom }))]) {
      expect(p.qui && p.ou, m.nom).toBeTruthy();
      expect(p.debut, m.nom).toMatch(/^\d{4}-\d\d-\d\d$/);
      expect(p.sources.length, m.nom).toBeGreaterThan(0);
      expect(['C', 'D'], m.nom).toContain(p.fiabilite);
      if (p.haut !== null) expect(p.haut, m.nom).toBeGreaterThan(p.bas);
      // Avant 2021, les prix ont trop changé.
      if (p.debut < '2021') expect(p.fiabilite, m.nom).toBe('D');
    }
});

it('les heures et le temps pour apprendre disent aussi qui parle', () => {
  for (const m of metiers)
    for (const h of [...m.horaires, ...m.apprentissages]) {
      expect(h.texte && h.qui && h.ou, m.nom).toBeTruthy();
      expect(h.sources.length, m.nom).toBeGreaterThan(0);
      expect(['C', 'D'], m.nom).toContain(h.fiabilite);
    }
});

it('refait le compte d’une journée', () => {
  expect(compter({ rentre: 20_000, sorties: [12_500, null, 0, 500], heures: 10, jours: 6 })).toEqual({ sort: 13_000, reste: 7000, parHeure: 700, parMois: 182_000 });
  expect(compter({ rentre: 1000, sorties: [3000], heures: null, jours: null })).toEqual({ sort: 3000, reste: -2000, parHeure: null, parMois: null });
  expect(compter({ rentre: null, sorties: [3000], heures: 8, jours: 6 })).toEqual({ sort: 3000, reste: null, parHeure: null, parMois: null });
});

it('le gain d’une heure demande les deux chiffres à la même personne', () => {
  const heures = metiers.flatMap((m) => (parHeure(m) ? [[m.id, net(parHeure(m)!.montant)]] : []));
  expect(heures).toEqual([['livraison', '580 à 830 F']]);
});

it('ramène un métier à un mois, pour une personne et sans les chiffres douteux', () => {
  const mois = (id: string, jours = 6) => {
    const m = moisDe(metiers.find((x) => x.id === id)!, jours);
    return m && [m.bas, m.haut];
  };
  expect(mois('livraison')).toEqual([182_000, 260_000]);
  expect(mois('livraison', 5)).toEqual([152_000, 217_000]);
  // Deux tenanciers se partagent la semaine : les jours n'y changent rien.
  expect(mois('garba')).toEqual([163_000, 173_000]);
  expect(mois('garba', 7)).toEqual(mois('garba'));
  expect(mois('menage')).toEqual([35_000, null]);
  for (const id of ['cabine', 'couture', 'repas', 'boutique']) expect(mois(id), id).toBeNull();
  for (const m of metiers) expect(moisDe(m, 6)?.parole.fiabilite, m.nom).not.toBe('D');
});

it('ne montre ni ventes ni dépenses à ceux qui touchent une paie', () => {
  expect(metiers.filter(estPaye).map((m) => m.id)).toEqual(['couture', 'apprenti-gbaka', 'chantier', 'menage']);
});

it('le recensement ne parle que des métiers qu’il publie', () => {
  const connus = metiers.filter((m) => m.activite);
  expect(connus).toHaveLength(5);
  for (const m of connus) expect(auRecensement(m, travail), m.nom).not.toBeNull();
  expect(auRecensement(metiers.find((m) => m.id === 'livraison')!, travail)).toBeNull();
});

it('écrit les montants et les range par sorte, puis dans le catalogue', async () => {
  expect(net(montantDe({ bas: 7000, haut: 10_000, sens: null }))).toBe('7 000 à 10 000 F');
  expect(net(montantDe({ bas: 0, haut: null, sens: null }))).toBe('0 F');
  expect(net(montantDe({ bas: 2000, haut: null, sens: 'au moins' }))).toBe('au moins 2 000 F');
  expect(parSorte(metiers, 'reste').map((l) => l.metier.id)).toEqual(['garba', 'marche', 'cabine', 'mototaxi', 'livraison', 'cireur']);
  const liste = listeMetiers(metiers);
  expect(new Set(liste.map((l) => l.id)).size).toBe(liste.length);
  const livreur = (await rassembler()).find((d) => d.id === 'metiers-livraison-0')!;
  expect(livreur).toMatchObject({ domaine: 'La débrouille', lien: '/metiers?metier=livraison#ton-metier', date: '2026-07-30' });
});
