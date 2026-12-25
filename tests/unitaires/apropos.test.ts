import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { SOURCES_CARTE } from '../../src/contenu/apropos';
import { ouvrirDomaine } from '../../src/domaines/contenus';
import { jour } from '../../src/domaines/outils';
import { REGISTRE } from '../../src/domaines/registre';
import { chercherPartout } from '../../src/recherche/moteur';

const json = (nom: string) => JSON.parse(readFileSync(`donnees/${nom}.json`, 'utf8'));

it('les sources de la carte suivent les données', () => {
  const decret = json('decret-1980');
  expect(SOURCES_CARTE[0].quoi).toContain(jour(json('abidjan').date));
  expect(SOURCES_CARTE[1]).toMatchObject({ nom: decret.source, adresse: decret.lien });
});

it('chaque fiche notée compte une seule fois', async () => {
  const fiches = [json('banques').agences, json('pharmacies').pharmacies, json('supermarches').magasins, json('sante').etablissements].flat();
  const domaines = await Promise.all(REGISTRE.map(ouvrirDomaine));
  const notees = domaines.flatMap((d) => d.contenu.listes.flatMap((l) => l.lignes)).filter((l) => l.fiabilite);
  expect(notees).toHaveLength(fiches.length);
  // La page dit que rien n'est vérifié sur place : à réécrire le jour où une fiche passe en A.
  expect(fiches.filter((f) => f.fiabilite === 'A')).toHaveLength(0);
});

it('la recherche mène à la page', () => {
  expect(chercherPartout({}, 'fiabilité')[0]!.resultats[0]!.lien).toBe('/a-propos');
});
