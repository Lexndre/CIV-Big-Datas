import { expect, it } from 'vitest';
import { LIMITES } from '../../src/contenu/apropos';
import { charger } from '../../src/data/chargement';
import sante from '../../src/domaines/sante';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

it('chaque numéro est court ou vert, unique, et a deux sources', async () => {
  const numeros = await charger('numeros-utiles');
  const tous = numeros.flatMap((n) => [n.numero, ...n.autres]);
  expect(new Set(tous).size).toBe(tous.length);
  expect(new Set(numeros.map((n) => n.id)).size).toBe(numeros.length);
  for (const t of tous) expect(t).toMatch(/^(1\d{2,3}|800 800 \d{2})$/);
  for (const n of numeros) {
    expect(new Set(n.sources.map((s) => new URL(s.adresse).hostname)).size, n.id).toBeGreaterThanOrEqual(2);
    expect(n.collecte_le).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  }
});

it('les numéros cités dans les textes sont ceux des données', async () => {
  const numeros = await charger('numeros-utiles');
  const numero = (id: string) => numeros.find((n) => n.id === id)!.numero;
  for (const texte of [LIMITES.map((l) => l.texte).join(), sante.methode.join()]) {
    expect(texte).toContain(`SAMU (${numero('samu')})`);
    expect(texte).toContain(`pompiers (${numero('pompiers')})`);
  }
});

it('la recherche donne le numéro en premier', async () => {
  const matiere = await CHARGEMENTS[0]!();
  const premier = (q: string) => chercherPartout(matiere, q)[0]!.resultats[0]!;
  expect(premier('pompiers')).toMatchObject({ nom: '180, Pompiers', lien: '/numeros-utiles#pompiers' });
  expect(premier('police').lien).toBe('/numeros-utiles#police');
  expect(premier('1308').lien).toBe('/numeros-utiles#violences');
  expect(premier('80080011').lien).toBe('/numeros-utiles#corruption');
  expect(premier('coupure eau').lien).toBe('/numeros-utiles#eau');
});
