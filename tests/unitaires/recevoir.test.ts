import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import type { NosReleves, Releve } from '../../src/data/types';
import { enFichier } from '../../src/domaines/fiche';
import { enCours, nosPrix } from '../../src/domaines/nos-prix';

const [fiche, { regles }, nos] = await Promise.all([charger('fiche'), charger('releves'), charger('nos-releves')]);
const dossier = mkdtempSync(join(tmpdir(), 'releves-'));
afterAll(() => rmSync(dossier, { recursive: true }));

const releves = [500, 500, 600, 700, 1000].map((prix, i): Releve => ({ id: `1798000000000-${i}`, produit: 'garba', prix, quantite: 1, commune: 'Abobo', endroit: i % 2 ? 'Marché Sagbé Céleste' : 'Marché de Belleville', vendeur: 'Étal ou table', date: '2026-12-28' }));
const site = join(dossier, 'nos.json');
const recu = join(dossier, 'recu.csv');
const recevoir = (...plus: string[]) => execFileSync('python3', ['outils/releves.py', recu, '--dans', site, ...plus], { encoding: 'utf8' });
const lire = (): NosReleves => JSON.parse(readFileSync(site, 'utf8'));

it('du téléphone au site : le fichier est vérifié, ajouté une seule fois, puis publié', () => {
  writeFileSync(site, JSON.stringify({ essai: { produit: 'garba', communes: ['Abobo', 'Yopougon'] }, releves: [], confirmes: [] }));
  writeFileSync(recu, enFichier(releves, fiche));
  expect(recevoir()).toContain('Garba, Abobo, 12/2026 : 5 vendeurs, 2 endroits, 600 F au milieu');
  expect(lire().releves).toEqual([]);

  recevoir('--garder');
  expect(recevoir('--garder')).toContain('0 nouveaux, 5 déjà là');
  const garde = lire();
  expect(garde.releves).toHaveLength(5);
  // L'heure du relevé ne part pas en ligne.
  expect(JSON.stringify(garde)).not.toContain('1798000000000');

  const publies = nosPrix(garde, fiche, regles, '2026-12-28');
  expect(publies).toMatchObject([{ cle: 'garba/Abobo', milieu: 600, combien: 5 }]);
  expect(enCours(garde, fiche, publies)!.communes).toMatchObject([{ commune: 'Yopougon', combien: 0 }]);
});

it('une ligne fausse est refusée, les autres passent', () => {
  writeFileSync(site, JSON.stringify({ essai: null, releves: [], confirmes: [] }));
  const [a, b, c, d, e] = releves as [Releve, Releve, Releve, Releve, Releve];
  writeFileSync(recu, enFichier([a, { ...b, endroit: 'Chez moi 07 00 00 00 00' }, { ...c, commune: 'Paris' }, { ...d, date: '2099-01-01' }, { ...e, produit: 'inconnu' }], fiche).replace('2026-12-28', '28/12/2026'));
  const dit = recevoir('--garder');
  expect(dit).toContain('1 nouveaux, 0 déjà là, 4 refusés');
  expect(dit).toContain('numéro de téléphone');
  expect(lire().releves).toMatchObject([{ prix: 500, date: '2026-12-28' }]);
});

it("l'essai en cours se fait avec un produit et des communes de la fiche", () => {
  if (!nos.essai) return;
  expect(fiche.produits.some((p) => p.id === nos.essai!.produit)).toBe(true);
  for (const c of nos.essai.communes) expect(fiche.communes.some((x) => x.nom === c) || fiche.villes.includes(c), c).toBe(true);
});
