import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { MOTS as MOTS_CULTURE } from '../../src/domaines/culture';
import { adresse, motsDeLaPage } from '../../src/domaines/demenagements';
import { MOTS as MOTS_LOGEMENT } from '../../src/domaines/logement';
import { SUJETS } from '../../src/domaines/registre';
import { MOTS as MOTS_TRAVAIL } from '../../src/domaines/travail';

describe('les anciennes adresses', () => {
  it.each([
    ['/culture', '/musique'],
    ['/culture?can=2023#can', '/sport?can=2023#can'],
    ['/culture?annee=1960#annee', '/traditions?annee=1960#annee'],
    ['/culture#abissa', '/traditions#abissa'],
    ['/culture#mot-can', '/sport#mot-can'],
    ['/culture#mot-colonie', '/traditions#mot-colonie'],
    ['/culture?base=riz#plats', '/plats?base=riz#plats-du-pays'],
    ['/manger/garba', '/plats/garba'],
    ['/manger?base=riz#plats-du-pays', '/plats?base=riz#plats-du-pays'],
    ['/manger#mois', '/manger#mois'],
    ['/culture#jazz', '/musique#jazz'],
    ['/prix-officiels', '/prix'],
    ['/prix-officiels#smig', '/smig#montant'],
    ['/prix-officiels#eau', '/eau-et-courant#facture-eau'],
    ['/prix-du-marche#bouake', '/prix#bouake'],
    ['/calculs', '/smig'],
    ['/calculs?annee=2000#journee', '/economie?jour=2000#journee'],
    ['/calculs?etat=2020#etat', '/economie?etat=2020#etat-par-personne'],
    ['/calculs?ville=man#ici', '/smig?ville=man#ici'],
    ['/education?annee=2026#annee', '/education?annee=2026#annee'],
    ['/education#bourse-scolaire', '/etudes#bourse-scolaire'],
    ['/transport', '/transport'],
    ['/transport#attente', '/temps-de-trajet#attente'],
    ['/transport#cars', '/lignes#cars'],
    ['/transport#peages', '/voiture#peages'],
    ['/transport#taxi', '/transport#taxi'],
    ['/telephone#reseaux', '/medias#reseaux'],
    ['/travail?region=poro#region', '/entreprises?region=poro#region'],
    ['/vie-publique', '/elections'],
    ['/vie-publique#naissances', '/demarches#naissances'],
    ['/population#langues', '/peuples#langues'],
    ['/grandes-villes?ville=man', '/villes?ville=man'],
    ['/villes/bouake', '/villes/bouake'],
    ['/banques#guichets', '/banques#guichets'],
  ])('%s mène à %s', (avant, apres) => expect(adresse(avant)).toBe(apres));

  it('on arrive du premier coup, sur une page qui existe', () => {
    const source = readFileSync('src/domaines/demenagements.ts', 'utf8');
    const citees = [...source.matchAll(/(?:vers: |^\s*(?:blocs: \{ )?)'(\/[a-z-]+)'/gm)].map((m) => m[1]!);
    expect(citees.length).toBeGreaterThan(20);
    for (const c of citees) expect(SUJETS.some((s) => s.chemin === adresse(c)), c).toBe(true);
  });
});

it("aucun lien écrit dans le site ne passe par une ancienne adresse", () => {
  const fichiers = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !/(demenagements|catalogue|moteur)\.ts$/.test(f));
  const perimes = fichiers.flatMap((f) =>
    // Une page demande ses mots par l'ancienne adresse : ce n'est pas un lien.
    [...readFileSync(`src/${f}`, 'utf8').replaceAll(/motsDeLaPage\(.*?\)/g, '').matchAll(/["'`](\/[a-z-]+(?:\?[^"'`#]*)?(?:#[^"'`]*)?)["'`]/g)].map((m) => m[1]!).filter((lien) => adresse(lien) !== lien).map((lien) => `${f} : ${lien}`),
  );
  expect(perimes).toEqual([]);
});

it('chaque mot expliqué vit sur une seule page', () => {
  const compte = (mots: readonly { id: string }[], ancienne: string, pages: string[]) => pages.flatMap((p) => motsDeLaPage(p, ancienne, mots)).map((m) => m.id).toSorted();
  expect(compte(MOTS_CULTURE, '/culture', ['/sport', '/traditions'])).toEqual(MOTS_CULTURE.map((m) => m.id).toSorted());
  expect(compte(MOTS_LOGEMENT, '/logement', ['/logement', '/eau-et-courant', '/terrain'])).toEqual(MOTS_LOGEMENT.map((m) => m.id).toSorted());
  expect(compte(MOTS_TRAVAIL, '/travail', ['/travail', '/entreprises'])).toEqual(MOTS_TRAVAIL.map((m) => m.id).toSorted());
});
