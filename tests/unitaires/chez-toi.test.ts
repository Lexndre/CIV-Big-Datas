// L'accueil recopie quelques chiffres pour rester léger : on les refait tous à partir de donnees/.
import { describe, expect, it } from 'vitest';
import { AGES, AGE_MAX, AGE_MIN, PRODUIT, SITUATIONS, phraseDeLAge, plusJeunes, type BlocDuMoment } from '../../src/contenu/chez-toi';
import { QUESTIONS, rangDuJour } from '../../src/contenu/le-savais-tu';
import { charger } from '../../src/data/chargement';
import { journees } from '../../src/domaines/calculs';
import { rassembler } from '../../src/domaines/catalogue';
import { arrondir } from '../../src/domaines/economie';
import { sansMarque } from '../../src/domaines/marques';
import { facons, partDuTrajet } from '../../src/domaines/part-du-trajet';
import { SUJETS } from '../../src/domaines/registre';
import { mois, paie, personneSeule } from '../../src/domaines/smig';
import { bourseDuMois, compte, rentree, vies } from '../../src/domaines/vies';

const [population, economie, education, travail, metiers, cout, budget, prix, marche, telephone, transport, logement, catalogue] = await Promise.all([
  charger('population'),
  charger('economie'),
  charger('education'),
  charger('travail'),
  charger('metiers'),
  charger('cout-de-la-vie'),
  charger('budget-du-mois'),
  charger('prix-officiels'),
  charger('prix-marche'),
  charger('telephone'),
  charger('transport'),
  charger('logement'),
  rassembler(),
]);
const bases = { cout, budget, prix, marche, telephone, transport, logement, universite: education.universite };
const net = (t: string) => t.replace(/[\u00a0\u202f]/g, ' ');
const donnee = (id: string) => catalogue.find((d) => d.id === id)!;

describe('ton âge', () => {
  it('reprend les tranches du recensement', () => {
    expect(AGES.tranches).toEqual(population.ages.groupes.map((g) => g.total));
    expect(population.ages.groupes.map((g) => g.de)).toEqual(AGES.tranches.map((_, i) => i * 5));
  });

  it('compte les plus jeunes, sans jamais reculer', () => {
    expect(plusJeunes(0)).toBe(0);
    expect(plusJeunes(20)).toBeCloseTo(49.2, 1);
    expect(plusJeunes(15)).toBeCloseTo(38.2, 1);
    // Entre 20 et 25 ans, on avance d'un cinquième de tranche par an.
    expect(plusJeunes(21) - plusJeunes(20)).toBeCloseTo((plusJeunes(25) - plusJeunes(20)) / 5, 5);
    for (let age = AGE_MIN; age < AGE_MAX; age++) expect(plusJeunes(age + 1)).toBeGreaterThan(plusJeunes(age));
    expect(Math.round(plusJeunes(AGE_MAX))).toBeLessThanOrEqual(100);
  });

  it('dit ce que le chiffre veut dire', () => {
    expect(net(phraseDeLAge(12))).toBe('À 12 ans, tu fais partie de la moitié la plus jeune du pays.');
    expect(net(phraseDeLAge(20))).toBe('À 20 ans, tu es déjà au milieu du pays.');
    expect(net(phraseDeLAge(35))).toBe('Seulement 24 sur 100 ont ton âge ou plus.');
    expect(net(phraseDeLAge(85))).toBe('À 85 ans, tu es parmi les plus âgés du pays.');
  });
});

it('le compteur avance au rythme du PIB', () => {
  const { seconde, annee } = journees(economie).at(-1)!;
  expect(PRODUIT.annee).toBe(annee);
  expect(Math.round(seconde / 1000) * 1000).toBe(PRODUIT.parSeconde);
});

describe('tu fais quoi en ce moment ?', () => {
  const metier = (id: string) => metiers.metiers.find((m) => m.id === id)!;
  const depart = (id: string) => metier(id).departs[0]!.bas;
  const reste = (id: string) => metier(id).paroles.find((p) => p.sorte === 'reste')!;
  const bac = education.sessions.liste.at(-1)!;
  const licence = education.universite.niveaux[0]!;
  const etudiant = compte(vies(bases).find((v) => v.id === 'etudiant')!);
  const bourse = bourseDuMois(licence.bourse);
  const studio = personneSeule(logement.loyers.communes.find((c) => c.nom === 'Yopougon')!.studio[0]);
  const seul = mois(bases, studio);
  const smig = paie(bases, studio);
  const secteur = (debut: string) => travail.prive.secteurs.find((s) => s.nom.startsWith(debut))!.debutant;
  const patente = metier('garba').depenses.find((d) => d.nom === 'La patente')!;
  const trajet = (id: string) => facons(transport).find((f) => f.id === id)!.mois;
  const ages = travail.chomage.groupes.filter((g) => g.sorte === 'age').map((g) => g.taux);

  /** Le grand chiffre, puis les lignes, dans l'ordre de l'écran. */
  const ATTENDUS: Record<string, [number, ...(number | [number, number])[]][]> = {
    ecole: [
      [Number(bac.bac!.taux.toFixed(1))],
      [rentree(bases), rentree(bases), 123_000],
      [education.bourse_scolaire.montant, education.bourse_scolaire.montant, rentree(bases)],
    ],
    fac: [
      [arrondir(etudiant.mois) - bourse, arrondir(etudiant.mois), bourse],
      [licence.inscription, licence.inscription, licence.bourse],
      [travail.salaires.minimum, travail.salaires.minimum, travail.salaires.median],
    ],
    cherche: [
      [travail.emploi.salaries, travail.emploi.salaries, travail.emploi.statuts[0]!.part],
      [ages[0]!, ages[0]!, ages[1]!, ages[2]!],
      [secteur('Écoles')[0], secteur('Écoles'), secteur('Bâtiment'), secteur('Banque')],
    ],
    travaille: [
      [Math.round(smig.net), prix.smig.montant, budget.prime.abidjan, Math.round(prix.smig.montant + budget.prime.abidjan - smig.net)],
      [arrondir(seul.reste), Math.round(seul.net), arrondir(seul.total)],
      [Number(partDuTrajet({ salaire: prix.smig.montant, allerRetour: trajet('bus') / 22, minutes: 0, jours: 22 }, budget.duree).part!.toFixed(1)), trajet('bus'), trajet('gbaka')],
    ],
    lance: [
      [depart('cireur'), depart('cireur'), depart('couture'), depart('garba'), depart('livraison')],
      [reste('cireur').bas, reste('marche').bas, [reste('livraison').bas, reste('livraison').haut!]],
      [patente.haut!, [patente.bas, patente.haut!], cout.publies.find((p) => p.id === 'garba-2022')!.montant[0]],
    ],
  };

  const lire = ({ chiffre, lignes }: BlocDuMoment) => [chiffre.valeur, ...(lignes?.liste ?? []).map((l) => (l.a === undefined ? l.de : [l.de, l.a]))];

  it.each(SITUATIONS.map((s) => [s.nom, s] as const))('%s : trois blocs aux bons chiffres', (_, s) => {
    expect(s.blocs.map(lire)).toEqual(ATTENDUS[s.id]);
  });

  it('les phrases disent vrai', () => {
    expect(bac.annee).toBe(2026);
    expect(bac.bac!.filles!).toBeGreaterThan(bac.bac!.garcons!);
    expect(net(donnee('education-rentree-prive').valeur)).toBe('123 000 F');
    expect(patente.haut! / cout.publies.find((p) => p.id === 'garba-2022')!.montant[0]).toBe(16);
    expect(metiers.metiers).toHaveLength(15);
  });

  it('chaque bloc cite des sources du site et mène à une vraie page', () => {
    const connues = catalogue.map((d) => d.source ?? '').join(' ; ');
    for (const { titre, source, lien } of SITUATIONS.flatMap((s) => s.blocs)) {
      for (const s of source.split(' ; ')) expect(connues, titre).toContain(s);
      expect(SUJETS.some((d) => lien.vers.startsWith(`${d.chemin}#`) || lien.vers.startsWith(`${d.chemin}?`)), lien.vers).toBe(true);
      expect(catalogue.some((d) => d.lien?.split(/[?#]/)[0] === lien.vers.split(/[?#]/)[0]), lien.vers).toBe(true);
    }
  });
});

describe('tu le savais ?', () => {
  it.each(QUESTIONS.map((q) => [q.question, q] as const))('%s', (_, q) => {
    const d = donnee(q.donnee);
    expect(d, q.donnee).toBeDefined();
    expect(net(`${d.valeur} ${d.texte}`)).toContain(net(q.preuve));
    expect(sansMarque(d.source!)).toContain(q.source);
    expect([d.date, d.lien]).toEqual([q.date, q.lien]);
    expect(new Set(q.choix).size).toBe(4);
    // La bonne réponse est la preuve elle-même, ou le même nombre arrondi.
    const lireNombre = (t: string) => Number(net(t).replace(/(\d) (?=\d{3})/g, '$1').replace(',', '.').match(/[\d.]+/)?.[0]);
    const reponse = q.choix[q.bonne];
    const [a, b] = [lireNombre(reponse), lireNombre(q.preuve)];
    const memeNombre = a === b || a === Math.round(b) || (/millions/.test(reponse) && a === Math.round(b / 1e6));
    expect(memeNombre || net(`${d.valeur} ${d.texte}`).toLowerCase().includes(net(reponse).replace(/^(Le |La |L')/, '').toLowerCase()), reponse).toBe(true);
  });

  it('change chaque jour, et ne se répète pas avant un tour complet', () => {
    const debut = Date.parse('2026-12-29');
    const rangs = QUESTIONS.map((_, i) => rangDuJour(debut + i * 86_400_000));
    expect(new Set(rangs).size).toBe(QUESTIONS.length);
    expect(rangDuJour(debut + 86_399_999)).toBe(rangDuJour(debut));
  });

  it('les suites disent vrai', () => {
    const texte = (id: string) => net(`${donnee(id).valeur} ${donnee(id).texte}`);
    expect(texte('education-ecoles-L\'électricité')).toMatch(/18,8 % au village et 68,5 % en ville/);
    expect(texte('calculs-temps-essence')).toContain('905 F');
    expect(texte('vie-publique-vie-femmes')).toContain('27,2 %');
    expect(texte('logement-logement-coupures')).toContain('56 heures en 2010');
    expect(texte('se-soigner-maternite')).toContain('À la maison : 19 %');
    expect(texte('culture-culture-can')).toContain('1992, 2015, 2023');
    expect(texte('nature-nature-pluie-abidjan')).toMatch(/1 421 mm.*le plus sec janvier/);
    expect(texte('agriculture-monde-anacarde')).toContain('22,3 %');
    expect(population.langues.liste.slice(0, 3).map((l) => l.nom)).toEqual(['Français', 'Baoulé', 'Dioula']);
    const jours = Object.fromEntries(population.prenoms.jours.map((j) => [j.garcon, j.jour]));
    expect([jours.Konan, jours.Koffi, jours.Yao]).toEqual(['mercredi', 'samedi', 'vendredi']);
    const nouchi = (n: number) => texte(`culture-culture-nouchi-${n}`);
    expect([nouchi(2), nouchi(0), nouchi(3)].map((t) => t.match(/« (.*?) »/)![1])).toEqual(['choco', 'gaou', 'vieux père']);
    // Par habitant : volailles et argent de la diaspora.
    const { pib, par_habitant } = economie.annees.liste.at(-1)!;
    const habitants = (pib * 1e9) / par_habitant;
    expect(Math.round(149_174_871 / habitants)).toBe(5);
    expect(arrondir(938e9 / habitants)).toBe(28_700);
    const ventes = catalogue.filter((d) => /^commerce-exterieur-commerce-ventes-.*-2025$/.test(d.id)).map((d) => [d.id.split('-').at(-2), Number(net(d.valeur).replace(/ milliards.*/, '').replace(/ /g, ''))] as const);
    expect(ventes.toSorted((a, b) => b[1] - a[1]).slice(0, 2).map(([n]) => n)).toEqual(['cacao', 'or']);
  });
});
