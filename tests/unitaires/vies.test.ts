import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { mois as moisAuSmig } from '../../src/domaines/smig';
import { compte, listeVies, preuveDesVies, rentree, vies, type Vie } from '../../src/domaines/vies';

const [cout, budget, prix, marche, telephone, transport, logement, { universite }] = await Promise.all([charger('cout-de-la-vie'), charger('budget-du-mois'), charger('prix-officiels'), charger('prix-marche'), charger('telephone'), charger('transport'), charger('logement'), charger('education')]);
const bases = { cout, budget, prix, marche, telephone, transport, logement, universite };
const tous = vies(bases);
const vie = (id: Vie['id']) => tous.find((v) => v.id === id)!;

it('la rentrée et le mois d\'un élève se refont à la main', () => {
  expect(rentree(bases)).toBe(6000 + 10_000 + 18_000 + 12_000);
  // 22 plats à 500 F, la carte de bus, 22 sachets, un douzième de la rentrée, une coupe
  const { mois, jour, reste } = compte(vie('eleve'));
  expect(mois).toBeCloseTo(11_000 + 3000 + 1100 + 46_000 / 12 + 2000, 6);
  expect(jour).toBeCloseTo(mois / 30, 6);
  expect(reste).toBeNull();
});

it("la bourse de première année ne couvre pas le mois d'un étudiant", () => {
  const { mois, reste } = compte(vie('etudiant'));
  expect(mois).toBe(6000 + 12_000 + 3000 + 3000 + 1540 + 650 + 2050 + 2000 + 2500);
  expect(reste).toBe(20_000 - mois);
});

it('la famille garde les charges de la page du SMIG', () => {
  const loyer = Math.min(...logement.loyers.communes.map((c) => c.deux[0]));
  const smig = moisAuSmig(bases, { personnes: 5, salaires: 1, contrat: 'prime', trajet: 'ticket', loyer, kwh: 90, m3: 7.5, gaz: 2, quantites: {} });
  const { mois, reste } = compte(vie('famille'));
  const ecole = 2 * (11_000 + 3000 + 1100 + 46_000 / 12);
  expect(mois).toBeCloseTo(smig.total + ecole + 2 * 1540 + 4 * 650 + 2 * 2050 + 5 * 2000, 6);
  expect(reste).toBeCloseTo(Math.round(smig.net) - mois, 6);
});

it('la personne âgée ne va pas au travail, et un montant écrit remplace le nôtre', () => {
  const v = vie('age');
  expect(v.lignes.map((l) => l.id)).not.toContain('transport');
  const avant = compte(v).mois;
  const loyer = v.lignes.find((l) => l.id === 'loyer')!.cout;
  expect(compte(v, { loyer: 0 }).mois).toBeCloseTo(avant - loyer, 6);
});

it('chaque ligne a un nom à elle, un détail et un montant', () => {
  for (const v of tous) {
    expect(new Set(v.lignes.map((l) => l.id)).size, v.id).toBe(v.lignes.length);
    for (const l of v.lignes) {
      expect(l.detail, `${v.id} ${l.id}`).toBeTruthy();
      expect(l.cout, `${v.id} ${l.id}`).toBeGreaterThan(0);
    }
  }
  const liste = listeVies(bases);
  expect(new Set(liste.map((l) => l.id)).size).toBe(liste.length);
  // Le prix de la chambre date de 2013 : l'ensemble reste marqué « ancien ».
  expect(preuveDesVies(bases).fiabilite).toBe('D');
});
