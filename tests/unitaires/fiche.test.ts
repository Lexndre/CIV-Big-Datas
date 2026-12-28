import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { avancement, enFichier, enReleve, relire, verifier, type Releve, type Saisie } from '../../src/domaines/fiche';
import { CHEMIN_FICHE } from '../../src/domaines/registre';

const fiche = await charger('fiche');
const { regles } = await charger('releves');
const JOUR = '2026-12-28';
const bonne: Saisie = { produit: 'garba', prix: '500', quantite: '1', commune: 'Cocody', endroit: 'Marché de Cocody Saint-Jean', vendeur: 'Étal ou table', date: JOUR };
const releve = (prix: number, endroit = 'Marché A', plus: Partial<Releve> = {}): Releve => ({ ...enReleve(bonne, String(prix)), prix, endroit, ...plus });

it('une bonne saisie passe, et chaque case fausse le dit', () => {
  expect(verifier(bonne, fiche, JOUR)).toEqual({});
  expect(verifier({ ...bonne, prix: '1 500', quantite: '0,5', commune: 'Korhogo' }, fiche, JOUR)).toEqual({});
  const vide: Saisie = { produit: '', prix: '', quantite: '', commune: '', endroit: '', vendeur: '', date: '' };
  // Dans l'ordre des cases : la première erreur reçoit le clavier.
  expect(Object.keys(verifier(vide, fiche, JOUR))).toEqual(['produit', 'prix', 'quantite', 'commune', 'endroit', 'vendeur', 'date']);
  for (const prix of ['0', '-5', '12,5', 'mille', '10000000']) expect(verifier({ ...bonne, prix }, fiche, JOUR), prix).toHaveProperty('prix');
  expect(verifier({ ...bonne, date: '2026-12-29' }, fiche, JOUR)).toHaveProperty('date');
});

it('un numéro de téléphone ne passe pas pour un lieu', () => {
  expect(verifier({ ...bonne, endroit: 'Tantie 07 08 09 10 11' }, fiche, JOUR).endroit).toContain('téléphone');
  expect(verifier({ ...bonne, endroit: 'Carrefour 22e, bâtiment 14' }, fiche, JOUR)).toEqual({});
});

it("l'avancement suit les règles : cinq vendeurs, deux endroits, rien d'étonnant", () => {
  const suite = (liste: Releve[]) => avancement(liste, fiche, regles)[0]!;
  expect(suite([releve(500)]).suite).toBe('Encore 4 vendeurs, dont un ailleurs');
  expect(suite([500, 500, 600, 500, 600].map((p) => releve(p)))).toMatchObject({ suite: 'Encore un prix, dans un autre endroit', fini: false });
  const cinq = [...[500, 500, 600, 700].map((p) => releve(p)), releve(600, 'Marché B')];
  expect(suite(cinq)).toMatchObject({ suite: 'Complet\u00a0: 600\u00a0F au milieu', fini: true });
  expect(suite([...cinq.slice(1), releve(5000)]).suite).toBe('À redemander\u00a0: 5\u00a0000\u00a0F');
  // Le même endroit écrit autrement ne compte pas deux fois, et le prix se ramène à une unité.
  expect(suite([releve(500, 'Marché A'), releve(500, 'marché a')]).endroits).toBe(1);
  expect(suite([releve(1000, 'A', { quantite: 2 })]).verdict.milieu).toBe(500);
  // Une autre commune se compte à part.
  expect(avancement([releve(500), releve(500, 'A', { commune: 'Abobo' })], fiche, regles)).toHaveLength(2);
});

it('ce que le téléphone a gardé se relit, même abîmé', () => {
  const liste = [releve(500)];
  expect(relire(JSON.stringify(liste))).toEqual(liste);
  expect(relire(null)).toEqual([]);
  expect(relire('{cassé')).toEqual([]);
  expect(relire(JSON.stringify([...liste, null, 3, { id: 'x' }]))).toEqual(liste);
});

it('le fichier envoyé dit quoi, combien, où, quand', () => {
  const [entetes, ligne] = enFichier([releve(500)], fiche).split('\r\n');
  expect(entetes).toBe('\ufeffproduit;nom;prix;quantite;unite;commune;endroit;vendeur;date');
  expect(ligne).toBe('garba;Garba;500;1;portion;Cocody;Marché A;Étal ou table;2026-12-28');
});

it('les communes, les marchés et les villes sont ceux du site', async () => {
  const abidjan = await charger('abidjan');
  const connus = new Set([...abidjan.services, ...(await charger('abidjan-points')).points].map((l) => `${l.commune}/${l.nom}`));
  expect(fiche.communes.map((c) => c.nom).toSorted()).toEqual(abidjan.communes.map((c) => c.nom).toSorted());
  expect(fiche.communes.flatMap((c) => c.marches.map((m) => `${c.nom}/${m}`)).filter((m) => !connus.has(m))).toEqual([]);
  const { bulletin } = await charger('prix-marche');
  expect(bulletin.villes.map((v) => v.nom).filter((v) => v !== 'Abidjan' && !fiche.villes.includes(v))).toEqual([]);
  expect(new Set(fiche.produits.map((p) => p.id)).size).toBe(fiche.produits.length);
});

it('le fichier du téléphone vise la bonne page', () => {
  const texte = readFileSync('public/fiche.js', 'utf8');
  expect(texte).toContain(`'${CHEMIN_FICHE}'`);
  expect(texte).toContain(/RESERVE = '([^']+)'/.exec(readFileSync('src/pages/Releves/horsReseau.ts', 'utf8'))![0]);
});
