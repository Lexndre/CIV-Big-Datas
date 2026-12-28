import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { FOYERS, depenses, habitudes, listeSmig, marmite, mois, paie, parCommune, personneSeule, salairesQuIlFaut, type BasesDuMois } from '../../src/domaines/smig';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

const bases = async (): Promise<BasesDuMois> => ({
  budget: await charger('budget-du-mois'),
  prix: await charger('prix-officiels'),
  marche: await charger('prix-marche'),
  transport: await charger('transport'),
  logement: await charger('logement'),
});

it('la paie se refait à la main', async () => {
  const b = await bases();
  // 75 000 − 6,3 % − 500 + 30 000
  expect(paie(b, personneSeule(0))).toEqual({ brut: 75_000, retraite: 4725, cmu: 500, prime: 30_000, net: 99_775 });
  expect(paie(b, { personnes: 1, salaires: 1, contrat: 'declare' }).net).toBe(69_775);
  expect(paie(b, { personnes: 5, salaires: 1, contrat: 'aucun' }).net).toBe(75_000);
  // Au-delà de huit personnes, l'employé paie la CMU entière pour chacune.
  expect(paie(b, { personnes: 10, salaires: 1, contrat: 'declare' }).cmu).toBe(8 * 500 + 2 * 1000);
  expect(paie(b, { personnes: 10, salaires: 2, contrat: 'declare' }).cmu).toBe(10 * 500);
});

it('les quantités données par la FAO sont bien celles du mois', async () => {
  const { budget, marche } = await bases();
  for (const a of budget.aliments.liste) if (a.par_an !== null) expect(Math.abs(a.quantite - a.par_an / 12), a.nom).toBeLessThanOrEqual(0.25);
  // Chaque aliment a un prix à Abidjan.
  for (const a of marmite({ budget, marche })) expect(a.cout, a.nom).toBeGreaterThan(0);
  // 6,5 kg de riz à 595 F
  expect(marmite({ budget, marche })[0]!.cout).toBeCloseTo(6.5 * 595, 6);
  expect(marmite({ budget, marche }, { riz: 0 })[0]!.cout).toBe(0);
});

it('le total est la somme des dépenses, et zéro ne coûte rien', async () => {
  const b = await bases();
  const seul = personneSeule(30_000);
  const m = mois(b, seul);
  expect(m.lignes.reduce((t, l) => t + l.cout, 0)).toBeCloseTo(m.total, 6);
  expect(m.reste).toBeCloseTo(m.net - m.total, 6);
  // 22 jours, aller et retour, à 200 F
  expect(m.lignes.find((l) => l.id === 'transport')!.cout).toBe(8800);
  const rien = depenses(b, { ...seul, loyer: 0, kwh: 0, m3: 0, gaz: 0, trajet: 'pied', quantites: Object.fromEntries(b.budget.aliments.liste.map((a) => [a.id, 0])) });
  for (const l of rien) expect(l.cout, l.nom).toBe(0);
  // Au-dessus de 100 kWh par mois, on perd le tarif social : la facture saute.
  const courant = (kwh: number) => depenses(b, { ...seul, kwh }).find((l) => l.id === 'courant')!.cout;
  expect(courant(101) - courant(100)).toBeGreaterThan(5 * (courant(100) - courant(99)));
});

it('le nombre de SMIG qu\'il faut est le plus petit qui suffit', async () => {
  const b = await bases();
  for (const f of FOYERS) {
    const foyer = { ...personneSeule(45_000), personnes: f.personnes, ...habitudes(f.personnes) };
    const n = salairesQuIlFaut(b, foyer)!;
    expect(mois(b, { ...foyer, salaires: n }).reste).toBeGreaterThanOrEqual(0);
    if (n > 1) expect(mois(b, { ...foyer, salaires: n - 1 }).reste).toBeLessThan(0);
  }
  expect(salairesQuIlFaut(b, personneSeule(9e9))).toBeNull();
});

it('les communes vont de celle où il reste le plus à celle où il reste le moins', async () => {
  const b = await bases();
  const liste = parCommune(b, personneSeule(0), 'studio');
  expect(liste).toHaveLength(b.logement.loyers.communes.length);
  expect(liste.map((c) => c.reste)).toEqual(liste.map((c) => c.reste).toSorted((x, y) => y - x));
  expect(liste[0]!.nom).toBe('Adjamé');
});

it('la recherche et la liste donnent les mêmes chiffres, marqués « Notre calcul »', async () => {
  const b = await bases();
  const liste = listeSmig(b);
  expect(new Set(liste.map((c) => c.id)).size).toBe(liste.length);
  for (const c of liste) {
    expect(c.sorte).toBe('Notre calcul');
    expect(c.preuve.sources.length, c.nom).toBeGreaterThan(0);
  }
  // Le calcul du mois part de loyers trouvés dans des annonces : il garde leur note.
  expect(liste.find((c) => c.id === 'reste-adjame')!.preuve.fiabilite).toBe('D');
  const matiere = await CHARGEMENTS[0]!();
  const trouver = (demande: string) => chercherPartout(matiere, demande).find((g) => g.nom === 'Nos calculs')?.resultats ?? [];
  expect(trouver('reste smig cocody')[0]?.lien).toBe('/calculs#smig');
  expect(trouver('prime de transport').length).toBeGreaterThan(0);
  expect(trouver('smig net')[0]?.lien).toBe('/calculs#paie');
});
