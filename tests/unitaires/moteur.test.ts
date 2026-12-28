import { beforeAll, expect, it } from 'vitest';
import { CHARGEMENTS, chercherPartout, motsDe, type Matiere } from '../../src/recherche/moteur';

let tout: Matiere;
beforeAll(async () => {
  tout = Object.assign({}, ...(await Promise.all(CHARGEMENTS.map((charger) => charger()))));
}, 30_000);

const groupe = (demande: string, nom: string) => chercherPartout(tout, demande).find((g) => g.nom === nom);

it('garde les mots utiles, au singulier', () => {
  expect(motsDe('Combien de pharmacies à Bouaké ?')).toEqual(['pharmacie', 'bouake']);
  expect(motsDe('les')).toEqual(['les']);
  expect(motsDe('  ')).toEqual([]);
});

it('trouve un sujet, même avec un autre mot, et annonce ceux qui arrivent', () => {
  expect(groupe('dentiste', 'Sujets')!.resultats[0]!.lien).toBe('/sante');
  expect(groupe('autoroute', 'Sujets')!.resultats[0]!.lien).toBe('/transport');
  expect(groupe('Téléphone', 'Sujets')!.resultats.find((r) => r.nom === 'Téléphone et internet')!.lien).toBe('/telephone');
  expect(groupe('Logement', 'Sujets')!.resultats.find((r) => r.nom === 'Logement, eau et énergie')).toMatchObject({ detail: 'À venir', lien: null });
});

it('une commune passe devant ses quartiers et ne les donne pas tous', () => {
  const g = groupe('cocody', 'Communes et quartiers')!;
  expect(g.resultats[0]).toMatchObject({ nom: 'Cocody', lien: '/abidjan/cocody' });
  expect(g.total).toBeLessThan(20);
});

it('trouve un quartier avec ou sans sa commune, et un lieu par sa sorte et sa commune', () => {
  for (const demande of ['angre', 'Angré Cocody']) expect(groupe(demande, 'Communes et quartiers')!.resultats.some((r) => r.nom === 'Angré' && r.lien!.startsWith('/abidjan/cocody#')), demande).toBe(true);
  expect(groupe('marchés treichville', "Lieux d'Abidjan")!.resultats.every((r) => r.commune === 'Treichville')).toBe(true);
  expect(groupe('pharmacie siporex', "Lieux d'Abidjan")!.resultats[0]!.commune).toBe('Yopougon');
});

it('trouve les chiffres et les listes du pays', () => {
  expect(groupe('Combien de pharmacies à Bouaké ?', 'Chiffres')!.total).toBeGreaterThan(0);
  expect(groupe('pharmacies de Cocody', 'Dans les listes')!.resultats.some((r) => r.lien!.includes('cherche=cocody'))).toBe(true);
  expect(groupe('folon', 'Dans les listes')!.resultats.some((r) => r.lien!.startsWith('/pharmacies?liste='))).toBe(true);
});

it('ne montre jamais une valeur inventée', () => {
  for (const g of chercherPartout(tout, 'loyer')) for (const r of g.resultats) expect(r.detail).not.toContain('Loyer');
  expect(groupe('réussite au bac', 'Chiffres')).toBeUndefined();
});

it('marche avec ce qui est chargé, et ne trouve rien pour un mot inconnu', () => {
  expect(chercherPartout({}, 'banque')[0]!.nom).toBe('Sujets');
  expect(chercherPartout(tout, 'zzzzz')).toEqual([]);
});
