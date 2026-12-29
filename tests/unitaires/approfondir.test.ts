import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { champDeCacao, prixDuKilo } from '../../src/domaines/agriculture';
import { COMPARAISONS, listeGrandesVilles, portraits } from '../../src/domaines/grandes-villes';
import { feuilleDePaie } from '../../src/domaines/travail';
import { CHARGEMENTS, chercherPartout } from '../../src/recherche/moteur';

const [soins, education, travail, logement, agriculture, culture, vie, grandes] = await Promise.all([
  charger('se-soigner'), charger('education'), charger('travail'), charger('logement'), charger('agriculture'), charger('culture'), charger('vie-publique'), charger('grandes-villes'),
]);

it('les quatorze districts ont leur chiffre du palu et des vaccins', () => {
  const noms = (l: { nom: string }[]) => l.map((d) => d.nom).sort();
  expect(soins.palu_enfants.districts).toHaveLength(14);
  expect(noms(soins.palu_enfants.districts)).toEqual(noms(soins.vaccins.districts));
  for (const d of [...soins.palu_enfants.districts, ...soins.vaccins.districts]) expect(d.part, d.nom).toBeLessThanOrEqual(50);
});

it('la paie : la retraite s’arrête au plafond', () => {
  const paie = feuilleDePaie(150_000, travail.cotisations);
  expect(paie).toMatchObject({ retraite: 9450, cmu: 500, reste: 140_050 });
  // 7,7 % du salaire, la CMU, puis 5 + 0,75 + 2 ou 5 % de 70 000 F.
  expect(paie.patron[0]).toBeCloseTo(11_550 + 500 + 5425, 5);
  expect(paie.patron[1]).toBeCloseTo(11_550 + 500 + 7525, 5);
  expect(feuilleDePaie(5_000_000, travail.cotisations).retraite).toBe(feuilleDePaie(3_375_000, travail.cotisations).retraite);
});

it('les salaires et les prix se lisent du plus bas au plus haut', () => {
  for (const s of travail.prive.secteurs) {
    expect(s.debutant[0], s.nom).toBeLessThan(s.debutant[1]);
    expect(s.debutant[1], s.nom).toBeLessThanOrEqual(s.confirme[1]);
  }
  for (const v of logement.ailleurs.villes) if (v.loyer) expect(v.loyer[0], v.nom).toBeLessThan(v.loyer[1]);
  for (const v of logement.ciment.villes) expect(v.sac, v.nom).toBeGreaterThanOrEqual(4850);
});

it('la bourse couvre l’inscription', () => {
  for (const n of education.universite.niveaux) expect(n.bourse, n.nom).toBeGreaterThan(n.inscription);
  expect(education.technique.filles / education.technique.eleves).toBeCloseTo(0.47, 2);
});

it('le champ de cacao : le métayer et le propriétaire se partagent toute la vente', () => {
  const kilo = prixDuKilo(agriculture.cultures.find((c) => c.id === 'cacao')!).prix;
  const champ = champDeCacao(3, kilo, 2 / 3, agriculture.planteur);
  expect(champ.kilos).toBe(1389);
  expect(champ.garde + champ.metayer).toBeCloseTo(champ.vente, 5);
  expect(champ.garde).toBeCloseTo(2 * champ.metayer, 5);
});

it('l’élevage compte dix années pour chaque bête', () => {
  for (const e of agriculture.elevage.especes) expect(e.tetes, e.nom).toHaveLength(10);
});

it('les votes par département restent entre 0 et 100, sans doublon', () => {
  const { liste } = vie.departements;
  expect(new Set(liste.map((d) => d.nom)).size).toBe(liste.length);
  for (const d of liste) for (const n of [d.venus, d.premier]) expect(n > 0 && n < 100, d.nom).toBe(true);
});

it('chaque nouvelle donnée a sa source, sa date et sa note', () => {
  for (const p of [soins.palu_enfants, soins.palu_pays, soins.vaccins, soins.vaccin_palu, soins.cmu, soins.garde, education.universite, education.bourse_scolaire, education.technique, travail.prive, travail.cotisations, logement.ailleurs, logement.ciment, logement.compteurs, agriculture.planteur, agriculture.elevage, agriculture.peche, culture.cinema, culture.nouchi, culture.noms, vie.departements, ...grandes.villes.map((v) => v.preuve)]) {
    expect(p.debut).toMatch(/^\d{4}/);
    expect(p.fiabilite).toMatch(/^[A-D]$/);
    expect(p.collecte_le).toBe('2026-12-29');
    for (const s of p.sources) expect(s.adresse).toMatch(/^https:\/\//);
  }
});

it('les quatre villes trouvent leurs chiffres dans tout le site', async () => {
  const [population, pharmacies, marche, transport] = await Promise.all([charger('population'), charger('pharmacies'), charger('prix-marche'), charger('transport')]);
  const villes = portraits({ grandes, population, pharmacies, marche, transport, education, logement });
  expect(villes.map((v) => v.id)).toEqual(['san-pedro', 'korhogo', 'daloa', 'man']);
  const korhogo = villes[1]!;
  expect(korhogo).toMatchObject({ habitants: 440_926, officines: 15, ciment: 5450, loyer: [40_000, 100_000] });
  expect(villes[2]!.car).toBe('n.d.');
  for (const c of COMPARAISONS) for (const v of villes) expect(c.valeur(v), `${c.nom} ${v.nom}`).toBeGreaterThan(0);
  const lignes = listeGrandesVilles(grandes);
  expect(new Set(lignes.map((l) => l.id)).size).toBe(lignes.length);
  for (const l of lignes) expect(l.id).toMatch(/^[a-z0-9-]+$/);
});

it('la recherche mène aux nouveaux blocs', async () => {
  const matiere = await CHARGEMENTS[0]!();
  const liens = (q: string) => chercherPartout(matiere, q).flatMap((g) => g.resultats.map((r) => r.lien));
  expect(liens('vaccin denguele')).toContain('/se-soigner#vaccins');
  expect(liens('bourse doctorat')).toContain('/education#universite');
  expect(liens('ciment korhogo')).toContain('/logement?ville=korhogo#ciment');
  expect(liens('moutons')).toContain('/agriculture?bete=ovins#elevage');
  expect(liens('nouchi gaou')).toContain('/culture#nouchi');
  expect(liens('port san-pedro')).toContain('/grandes-villes?ville=san-pedro#faits');
});
