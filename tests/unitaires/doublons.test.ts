import { readFileSync, readdirSync } from 'node:fs';
import { expect, it } from 'vitest';
import { charger } from '../../src/data/chargement';
import { rassembler } from '../../src/domaines/catalogue';
import { normaliser } from '../../src/domaines/recherche';

/**
 * Un chiffre n'est écrit qu'une fois dans les données : les autres pages le lisent.
 * Ce contrôle refuse le même nombre, tiré de la même source, dans deux fichiers.
 * Dans un long tableau, deux nombres courts tombent souvent d'accord par hasard : là, il en faut cinq chiffres.
 */

/** Les listes de lieux, les dessins de la carte et nos relevés ne sont pas des chiffres du pays. */
const LIEUX = /^(abidjan|a-pied|decret|stats-communes|releves|fiche|questionnaires|nos-)/;
/** Les fichiers d'origine du site gardent leurs habitants : on n'y touche pas, un autre test vérifie qu'ils concordent. */
const ORIGINE = ['banques.json', 'pharmacies.json', 'sante.json', 'supermarches.json'];
/** Des nombres égaux, tirés de la même source, qui disent autre chose. Chacun est expliqué. */
const HASARDS: readonly string[] = [
  // En dessous de 75 000 F, pas d'impôt : c'est aussi le SMIG, mais l'un peut changer sans l'autre.
  '75000 : budget-du-mois.json.paie.sans_impot, prix-officiels.json.smig.montant',
  // Des questions différentes, dans la même enquête.
  '13.9 : se-soigner.json.attente.longtemps.souvent, securite.json.danger.reponses[].part',
  '52 : securite.json.danger.avant.part, vie-publique.json.confiance.institutions[].village',
  '35.5 : securite.json.recours.a_pied.ville, vie-publique.json.confiance.institutions[].ville',
  // Des trajets différents, au même prix rond.
  ...[200, 300, 500].map((n) => `${n} : taxis-cocody.json.departs[].prix[].montant, transport.json.lignes_bus.prix[].montant`),
];

interface Place {
  fichier: string;
  chemin: string;
  /** Dans une liste de plus de douze lignes. */
  tableau: boolean;
}

const chiffres = (n: number) => String(Math.abs(n)).replace('.', '').replace(/^0+|0+$/g, '').length;

function ecrits() {
  const vus = new Map<string, Place[]>();
  for (const fichier of readdirSync('donnees').filter((f) => f.endsWith('.json') && !LIEUX.test(f) && !ORIGINE.includes(f))) {
    const lire = (x: unknown, chemin: string, sources: readonly string[], tableau: boolean): void => {
      if (typeof x === 'number') {
        if ((chiffres(x) < 2 && x < 100) || (Number.isInteger(x) && x >= 1900 && x <= 2100)) return;
        for (const s of sources) {
          const cle = `${x} ${s}`;
          vus.set(cle, [...(vus.get(cle) ?? []), { fichier, chemin, tableau }]);
        }
      } else if (Array.isArray(x)) x.forEach((y) => lire(y, `${chemin}[]`, sources, tableau || x.length > 12));
      else if (x && typeof x === 'object') {
        const o = x as Record<string, unknown>;
        const ici = Array.isArray(o.sources) ? (o.sources as { adresse?: string }[]).flatMap((s) => (s.adresse ? [s.adresse] : [])) : sources;
        for (const [cle, y] of Object.entries(o)) if (cle !== 'sources' && cle !== 'personnes') lire(y, `${chemin}.${cle}`, ici, tableau);
      }
    };
    lire(JSON.parse(readFileSync(`donnees/${fichier}`, 'utf8')), '', [], false);
  }
  return vus;
}

it('aucun chiffre écrit dans deux fichiers', () => {
  const doubles = [...ecrits()].flatMap(([cle, places]) => {
    const nombre = cle.split(' ')[0]!;
    const comptees = chiffres(Number(nombre)) >= 5 ? places : places.filter((p) => !p.tableau);
    return new Set(comptees.map((p) => p.fichier)).size > 1 ? [`${nombre} : ${[...new Set(comptees.map((p) => `${p.fichier}${p.chemin}`))].join(', ')}`] : [];
  });
  expect([...new Set(doubles)].filter((d) => !HASARDS.includes(d))).toEqual([]);
});

it("les habitants ne sont écrits que dans population.json, et partout pareils", async () => {
  const { pays, regions, communes, villes } = await charger('population');
  const deux = await Promise.all((['pharmacies', 'sante'] as const).map((d) => charger(d)));
  const uniques = [pays.habitants, regions.liste.find((r) => r.id === 'abidjan')!.habitants, ...communes.liste.map((c) => c.habitants)];
  for (const fichier of readdirSync('donnees').filter((f) => f.endsWith('.json') && f !== 'population.json' && f !== 'pays.json' && !ORIGINE.includes(f))) {
    const texte = readFileSync(`donnees/${fichier}`, 'utf8');
    for (const n of uniques) expect(texte, `${n} dans ${fichier}`).not.toMatch(new RegExp(`(?<![\\d.])${n}(?![\\d.])`));
  }
  const attendus = new Map([...communes.liste, ...villes.liste.filter((v) => v.region === 'abidjan')].map((c) => [c.nom, c.habitants]));
  const dOrigine = deux.flatMap((d) => d.territoires as readonly { nom: string; type?: string; population: number | null }[]).filter((t) => t.type === 'Commune' && t.population);
  expect(dOrigine.length).toBeGreaterThan(10);
  for (const t of dOrigine) expect(t.population, t.nom).toBe(attendus.get(t.nom));
});

it('aucune ligne en double dans « Toutes les données »', async () => {
  const vus = new Map<string, string[]>();
  // Un graphique garde son point de comparaison : la part des habitants revient à côté des banques et des pharmacies.
  for (const d of (await rassembler()).filter((x) => x.sorte !== 'Point de graphique')) {
    const cle = `${d.valeur} ${normaliser(d.texte)}`;
    vus.set(cle, [...(vus.get(cle) ?? []), d.id]);
  }
  expect([...vus.values()].filter((ids) => ids.length > 1)).toEqual([]);
});
