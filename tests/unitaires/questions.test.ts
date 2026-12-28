import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { PASSER, choixDe, relireReponses, reponsesEnFichier, tranches, type Reponse } from '../../src/domaines/questions';

const matiere = await charger('questionnaires');
const questions = matiere.questionnaires.flatMap((q) => q.questions.map((x) => ({ ...x, de: q.nom })));

it('les tranches se suivent sans trou ni double', () => {
  expect(tranches({ bornes: [300, 500, 1000], zero: 'Rien' }).map((t) => t.replaceAll('\u00a0', ' '))).toEqual(['Rien', 'Moins de 300 F', '300 à 499 F', '500 à 999 F', '1 000 F ou plus']);
  for (const q of questions) if (q.francs) expect(q.francs.bornes, q.question).toEqual([...new Set(q.francs.bornes)].sort((a, b) => a - b));
});

it('chaque questionnaire est court et ne laisse rien écrire', () => {
  for (const q of matiere.questionnaires) {
    expect(q.questions.length, q.nom).toBeLessThanOrEqual(7);
    expect(new Set(q.questions.map((x) => x.id)).size, q.nom).toBe(q.questions.length);
  }
  for (const q of questions) {
    // Des choix écrits, ou des tranches, jamais les deux.
    expect(Boolean(q.choix) !== Boolean(q.francs), q.question).toBe(true);
    const choix = choixDe(q);
    expect(choix.length, q.question).toBeGreaterThanOrEqual(3);
    expect(new Set(choix).size, q.question).toBe(choix.length);
    expect(q.question, q.question).toMatch(/\u00a0\?$/);
  }
});

it("l'argent se demande toujours par tranches, et jamais une identité", () => {
  for (const q of questions) {
    if (/combien.*(pai|reste|fallu|coût|gagn)|(pai|reste|fallu|coût|gagn).*combien/i.test(q.question)) expect(q.francs, q.question).toBeDefined();
    expect(q.question).not.toMatch(/\b(nom|prénom|téléphone|numéro|adresse|religion|ethnie|vot)/i);
  }
});

const reponse = (id: string, plus: Partial<Reponse> = {}): Reponse => ({ id, questionnaire: 'trajet', commune: 'Abobo', age: '18 à 24 ans', mois: '2026-12', reponses: { but: 'Au travail' }, ...plus });

it('le fichier a une ligne par question, dans un ordre qui ne dit rien', () => {
  const lignes = reponsesEnFichier([reponse('z'), reponse('a', { commune: 'Man' })], matiere).trimEnd().split('\r\n');
  expect(lignes[0]).toBe('\ufeffpersonne;questionnaire;mois;commune;age;question;texte;reponse');
  expect(lignes).toHaveLength(1 + 2 * 7);
  expect(lignes[1]).toBe('1;trajet;2026-12;Man;18 à 24 ans;but;Tu vas où, le plus souvent ?;Au travail');
  expect(lignes[2]).toContain(PASSER);
});

it('ce que le téléphone a gardé se relit, même abîmé', () => {
  expect(relireReponses(JSON.stringify([reponse('a'), null, { id: 'b' }]))).toEqual([reponse('a')]);
  expect(relireReponses('non')).toEqual([]);
});
