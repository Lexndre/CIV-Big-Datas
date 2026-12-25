import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { EXAMENS, classer, listeEducation, toutesLesSessions } from '../../src/domaines/education';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

it('une ligne par année, et chaque taux se recalcule', async () => {
  const education = await charger('education');
  const sessions = toutesLesSessions(education);
  // La page retrouve une année par sa place : il ne doit pas y avoir de trou.
  expect(sessions.map((s) => s.annee)).toEqual(sessions.map((_, i) => 1960 + i));
  let refaits = 0;
  for (const s of [...sessions, ...education.directions.liste]) {
    for (const { id } of EXAMENS) {
      const r = s[id];
      if (!r) continue;
      expect(r.taux).toBeGreaterThan(0);
      expect(r.taux).toBeLessThan(100);
      if (r.filles !== null && r.garcons !== null) {
        expect(r.taux).toBeGreaterThanOrEqual(Math.min(r.filles, r.garcons));
        expect(r.taux).toBeLessThanOrEqual(Math.max(r.filles, r.garcons));
      }
      if (r.admis === null || r.presents === null) continue;
      expect(Math.abs((100 * r.admis) / r.presents - r.taux), `${id} ${JSON.stringify(s)}`).toBeLessThan(0.016);
      refaits++;
    }
  }
  expect(refaits).toBeGreaterThan(150);
});

it('les directions régionales redonnent le pays', async () => {
  const education = await charger('education');
  const { directions, sessions } = education;
  const pays = sessions.liste.find((s) => s.annee === directions.annee)!;
  expect(directions.liste).toHaveLength(41);
  for (const { id } of EXAMENS) {
    for (const quoi of ['admis', 'presents'] as const) expect(directions.liste.reduce((t, d) => t + d[id][quoi]!, 0), `${id}, ${quoi}`).toBe(pays[id]![quoi]);
    const rangs = classer(education, id).map((d) => d[id].taux);
    expect(rangs).toEqual(rangs.toSorted((a, b) => b - a));
  }
});

it('une année sans examen ou sans chiffre reste vide, et dit pourquoi', async () => {
  const sessions = toutesLesSessions(await charger('education'));
  const de = (annee: number) => sessions.find((s) => s.annee === annee)!;
  expect(de(2020).cepe).toBeNull();
  expect(de(2020).note).toContain('Covid');
  expect([de(1991).cepe, de(1991).bepc, de(1991).bac]).toEqual([null, null, null]);
  expect(de(1991).note).toBeTruthy();
});

it('la recherche mène à la bonne année et à la bonne direction', async () => {
  const liste = listeEducation(await charger('education'));
  expect(new Set(liste.map((e) => e.id)).size).toBe(liste.length);
  const matiere = await CHARGEMENTS[0]!();
  const trouver = (q: string) => chercherPartout(matiere, q).find((g) => g.nom === 'Examens')?.resultats ?? [];
  expect(trouver('bac')[0]).toMatchObject({ nom: 'Bac 2026\u00a0: 40,6\u00a0%', lien: '/education?annee=2026#annee' });
  expect(trouver('résultats bepc 1998')[0]!.lien).toBe('/education?annee=1998#annee');
  expect(trouver('cepe korhogo')[0]!.lien).toBe('/education?direction=korhogo#direction');
});
