import { expect, it } from 'vitest';
import { CHIFFRES, VILLES } from '../../src/contenu/accueil';
import { CHARGEMENT, DESCRIPTION_GBAKA, etiquette } from '../../src/contenu/chargement';
import { formater } from '../../src/contenu/format';
import { charger } from '../../src/data/chargement';
import { anneeSante, totalGuichets, totalMagasins, totalPharmacies } from '../../src/data/selecteurs';
import { FAMILLES } from '../../src/domaines/registre';

it('écrit les nombres au format français', () => {
  expect(formater(2907)).toBe('2\u00a0907');
  expect(formater(1234567)).toBe('1\u00a0234\u00a0567');
  expect(formater(688)).toBe('688');
  expect(formater(null)).toBe('n.d.');
});

it('santé : centres', async () => {
  const sante = await charger('sante');
  const apres = anneeSante(sante, '2024');
  expect(apres?.centres).toBe(CHIFFRES.centresSante.valeur);
});

it('pharmacies : total et villes', async () => {
  const donnees = await charger('pharmacies');
  const { abidjan, interieur } = totalPharmacies(donnees);
  expect(abidjan + interieur).toBe(CHIFFRES.pharmacies.valeur);
  for (const { nom, pharmacies } of VILLES) {
    const attendu = nom === 'Abidjan' ? abidjan : donnees.villes.find((v) => v.nom === nom)?.pharmacies;
    expect(pharmacies.valeur, nom).toBe(attendu);
  }
});

it('banques : guichets', async () => {
  const donnees = await charger('banques');
  const { abidjan, interieur } = totalGuichets(donnees);
  expect(abidjan + interieur).toBe(CHIFFRES.guichets.valeur);
});

it('supermarchés : total', async () => {
  const donnees = await charger('supermarches');
  expect(totalMagasins(donnees)).toBe(CHIFFRES.magasins.valeur);
});

it('chaque caisse additionne les lieux de ses pages, ou les compte', () => {
  const nombre = (id: string) => CHARGEMENT.find((f) => f.id === id)!.nombre;
  expect(CHARGEMENT).toHaveLength(7);
  expect(nombre('sante-ecole')).toBe(CHIFFRES.centresSante.valeur + CHIFFRES.pharmacies.valeur);
  expect(nombre('argent-courses')).toBe(CHIFFRES.guichets.valeur + CHIFFRES.magasins.valeur);
  expect(etiquette(CHARGEMENT.find((f) => f.id === 'papiers-droits')!)).toBe(`${FAMILLES.find((f) => f.id === 'papiers-droits')!.pages.length} pages`);
  for (const f of CHARGEMENT) expect(DESCRIPTION_GBAKA.toLowerCase()).toContain(f.nom.toLowerCase());
});
