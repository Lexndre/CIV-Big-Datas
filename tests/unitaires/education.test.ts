import { surLesPages } from './trouver';
import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { ECOLES, EXAMENS, classer, listeEducation, rentree, toutesLesSessions, uneAnnee } from '../../src/domaines/education';
import { CHARGEMENTS } from '../../src/recherche/moteur';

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

it("une année d'école : la rentrée, puis ce qui revient chaque jour et chaque mois", async () => {
  const [education, { ecole }] = await Promise.all([charger('education'), charger('cout-de-la-vie')]);
  const totaux = Object.fromEntries(ECOLES.map((e) => [e.id, rentree(ecole, education, e.id, false).total]));
  expect(totaux).toEqual({ 'primaire-public': 50_000, 'primaire-prive': 237_000, public: 46_000, prive: 123_000, 'prive-parents': 500_000 });
  expect(rentree(ecole, education, 'public', true).total - totaux.public!).toBe(ecole.achat - ecole.pret);
  // 200 F à midi, 5 jours sur 7 pendant 36 semaines, et 5 000 F de transport pendant 9 mois.
  expect(uneAnnee(46_000, { midi: 200, transport: 5000, cours: 0 }).total).toBe(46_000 + 36_000 + 45_000);
});

it('la recherche mène à la bonne année et à la bonne direction', async () => {
  const liste = listeEducation(await charger('education'), (await charger('cout-de-la-vie')).ecole);
  expect(new Set(liste.map((e) => e.id)).size).toBe(liste.length);
  const matiere = await CHARGEMENTS[0]!();
  const trouver = (q: string) => surLesPages(matiere, q, 'École et examens');
  expect(trouver('bac')[0]).toMatchObject({ nom: 'Bac 2026\u00a0: 40,6\u00a0%', lien: '/education?annee=2026#annee' });
  expect(trouver('résultats bepc 1998')[0]!.lien).toBe('/education?annee=1998#annee');
  expect(trouver('cepe korhogo')[0]!.lien).toBe('/education?direction=korhogo#direction');
});
