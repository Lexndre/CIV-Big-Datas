import { beforeAll, expect, it } from 'vitest';
import { MOTS_DU_QUOTIDIEN } from '../../src/contenu/mots-du-quotidien';
import { motsDe } from '../../src/domaines/recherche';
import { autreEcriture, CHARGEMENTS, chercherPartout, type Matiere } from '../../src/recherche/moteur';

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

it('trouve un sujet, même avec un autre mot', () => {
  expect(groupe('dentiste', 'Sujets')!.resultats[0]!.lien).toBe('/sante');
  expect(groupe('autoroute', 'Sujets')!.resultats[0]!.lien).toBe('/transport');
  expect(groupe('Téléphone', 'Sujets')!.resultats.find((r) => r.nom === 'Téléphone et internet')!.lien).toBe('/telephone');
  expect(groupe('loyer', 'Sujets')!.resultats[0]!.lien).toBe('/logement#loyers');
  expect(groupe('enceinte', 'Sujets')!.resultats.map((r) => r.lien)).toContain('/besoins');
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
  expect(JSON.stringify(chercherPartout(tout, "loyer d'un deux-pièces"))).not.toContain("Loyer d'un deux-pièces");
  // Les vrais loyers sont dans le groupe du logement, et nulle part ailleurs.
  expect(groupe('loyer', 'Logement')!.total).toBeGreaterThan(0);
  expect(groupe('loyer', 'Chiffres')).toBeUndefined();
  expect(groupe('réussite au bac', 'Chiffres')).toBeUndefined();
});

it('marche avec ce qui est chargé, et ne trouve rien pour un mot inconnu', () => {
  expect(chercherPartout({}, 'banque')[0]!.nom).toBe('Sujets');
  expect(chercherPartout(tout, 'zzzzz')).toEqual([]);
  expect(autreEcriture('zzzzz')).toBeNull();
});

it('chaque mot de tous les jours mène en premier à sa page', () => {
  const vus = new Map<string, string>();
  // Les pages et les papiers suffisent : pas besoin de fouiller toute la carte à chaque mot.
  const { numeros, demarches } = tout;
  const trouver = (mot: string, nom: string) => chercherPartout({ numeros, demarches }, mot).find((g) => g.nom === nom)?.resultats[0]?.lien;
  for (const [lien, , mots] of MOTS_DU_QUOTIDIEN)
    for (const mot of mots.split(', ')) {
      const cle = motsDe(mot).join(' ');
      expect(vus.get(cle) ?? lien, `« ${mot} » est écrit deux fois`).toBe(lien);
      vus.set(cle, lien);
      const [page, papier] = [trouver(mot, 'Sujets'), trouver(mot, 'Papiers et démarches')];
      if (lien.startsWith('/demarches#')) expect(demarches!.some((d) => d.cas.some((c) => lien.endsWith(`#${c.id}`))), lien).toBe(true);
      if (lien.startsWith('/demarches#')) expect([page, papier], mot).toContain(lien);
      else expect(page, mot).toBe(lien);
    }
});

it('comprend une phrase, et corrige une faute de frappe', () => {
  const premier = (q: string) => chercherPartout(tout, q)[0]!.resultats[0]!.lien;
  expect(premier('faire son permis')).toBe('/demarches#permis-premier');
  expect(premier("j'ai perdu mon permis")).toBe('/demarches#permis-perdu');
  expect(premier('je suis enceinte')).toBe('/se-soigner#accoucher');
  expect(premier('combien gagne un prof ?')).toBe('/travail#salaires');
  expect(premier('trouver du boulot')).toBe('/travail');
  expect(autreEcriture('paludime')).toBe('paludisme');
  expect(autreEcriture('logemant')).toBe('logement');
  expect(autreEcriture('loyer')).toBeNull();
});
