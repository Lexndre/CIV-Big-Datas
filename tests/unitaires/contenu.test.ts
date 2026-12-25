import { expect, it } from 'vitest';
import { CHIFFRES, VILLES } from '../../src/contenu/accueil';
import { CHARGEMENT, DESCRIPTION_GBAKA, etiquette } from '../../src/contenu/chargement';
import { formater } from '../../src/contenu/format';
import { charger } from '../../src/data/chargement';
import { anneeSante, totalGuichets, totalMagasins, totalPharmacies } from '../../src/data/selecteurs';

/** Recensement 2021, valeurs reprises de reference/site-actuel.html. */
const HABITANTS = { abidjan: 6_321_017, pays: 29_389_150 };
const HABITANTS_AILLEURS = HABITANTS.pays - HABITANTS.abidjan;

const centaine = (n: number) => Math.round(n / 100) * 100;

it('écrit les nombres au format français', () => {
  expect(formater(2907)).toBe('2\u00a0907');
  expect(formater(1234567)).toBe('1\u00a0234\u00a0567');
  expect(formater(688)).toBe('688');
  expect(formater(null)).toBe('n.d.');
});

it('santé : centres et proximité', async () => {
  const sante = await charger('sante');
  const apres = anneeSante(sante, '2024');
  expect(apres?.centres).toBe(CHIFFRES.centresSante.valeur);
  expect(apres?.proximite).toBe(CHIFFRES.proximiteSante.valeur);
});

it('pharmacies : total, villes et habitants par pharmacie', async () => {
  const donnees = await charger('pharmacies');
  const { abidjan, interieur } = totalPharmacies(donnees);
  expect(abidjan + interieur).toBe(CHIFFRES.pharmacies.valeur);
  expect(centaine(HABITANTS.abidjan / abidjan)).toBe(CHIFFRES.habitantsParPharmacieAbidjan.valeur);
  expect(centaine(HABITANTS_AILLEURS / interieur)).toBe(CHIFFRES.habitantsParPharmacieAilleurs.valeur);
  for (const { nom, pharmacies } of VILLES) {
    const attendu = nom === 'Abidjan' ? abidjan : donnees.villes.find((v) => v.nom === nom)?.pharmacies;
    expect(pharmacies.valeur, nom).toBe(attendu);
  }
});

it('banques : guichets, banques et habitants par guichet', async () => {
  const donnees = await charger('banques');
  const { abidjan, interieur } = totalGuichets(donnees);
  expect(abidjan + interieur).toBe(CHIFFRES.guichets.valeur);
  expect(centaine(HABITANTS.abidjan / abidjan)).toBe(CHIFFRES.habitantsParGuichetAbidjan.valeur);
  expect(centaine(HABITANTS_AILLEURS / interieur)).toBe(CHIFFRES.habitantsParGuichetAilleurs.valeur);
});

it('supermarchés : total et part de CDCI et Prosuma', async () => {
  const donnees = await charger('supermarches');
  const total = totalMagasins(donnees);
  expect(total).toBe(CHIFFRES.magasins.valeur);
  expect(Math.round((totalMagasins(donnees, ['CDCI', 'Prosuma']) / total) * 10)).toBe(CHIFFRES.magasinsDeuxGroupes.valeur);
});

it('chaque caisse additionne les lieux de ses sujets, et une famille vide n’a pas de chiffre', () => {
  const nombre = (id: string) => CHARGEMENT.find((f) => f.id === id)!.nombre;
  expect(CHARGEMENT).toHaveLength(6);
  expect(nombre('sante-ecole')).toBe(CHIFFRES.centresSante.valeur + CHIFFRES.pharmacies.valeur);
  expect(nombre('argent-courses')).toBe(CHIFFRES.guichets.valeur + CHIFFRES.magasins.valeur);
  for (const f of CHARGEMENT) expect(etiquette(f) === 'bientôt', f.nom).toBe(f.sujets.length === 0);
  expect(etiquette(CHARGEMENT.find((f) => f.id === 'habitants-etat')!)).toBe('2 sujets');
  for (const f of CHARGEMENT) expect(DESCRIPTION_GBAKA.toLowerCase()).toContain(f.nom.toLowerCase());
});
