/**
 * Les blocs écrits en données : `donnees/sujets/<page>.json`.
 * Ils s'ajoutent à la page du même nom, ou la font tout entière. Un bloc de plus : ses données, et rien d'autre.
 */
import { INSECABLE } from '../contenu/format';
import { aUnSujet, chargerSujet, SUJETS_ECRITS } from '../data/chargement';
import type { BlocDeSujet, FichierDeSujet, PreuvePrix } from '../data/types';
import type { ChiffreDePage } from './catalogue';
import { nombre } from './outils';

export type Bloc = Omit<BlocDeSujet, 'sources' | 'fiabilite' | 'debut'> & { preuve: PreuvePrix };
export interface PartieDeSujet {
  id: string;
  titre: string;
  blocs: Bloc[];
}
export interface SujetEnDonnees {
  page: FichierDeSujet['page'];
  /** [titre, texte] */
  methode: FichierDeSujet['methode'];
  mots: NonNullable<FichierDeSujet['mots']>;
  parties: PartieDeSujet[];
}

/** Le fichier écrit chaque source une seule fois, sous un nom court. Ici, chaque bloc retrouve les siennes. */
export function lireSujet({ sources, parties, page, methode, mots = [], ...commun }: FichierDeSujet): SujetEnDonnees {
  return {
    page,
    methode,
    mots,
    parties: parties.map(({ blocs, ...p }) => ({
      ...p,
      blocs: blocs.map(({ sources: siennes, fiabilite, debut, ...b }) => ({ ...b, preuve: { ...commun, debut: debut ?? commun.debut, fiabilite: fiabilite ?? commun.fiabilite, sources: siennes.map((s) => sources[s]!) } })),
    })),
  };
}

const lus = new Map<string, Promise<SujetEnDonnees>>();
/** Les blocs écrits d'une page. null : elle n'en a pas. */
export function ouvrirSujet(page: string): Promise<SujetEnDonnees> | null {
  if (!aUnSujet(page)) return null;
  if (!lus.has(page)) {
    const lecture = chargerSujet(page).then(lireSujet);
    lus.set(page, lecture);
    // Sans réseau, on pourra réessayer.
    lecture.catch(() => lus.delete(page));
  }
  return lus.get(page)!;
}

/** « 10747 / 365 » : l'opération est faite ici, de gauche à droite, jamais à la main. */
export function calculer(operation: string): number {
  const [premier, ...suite] = operation.split(' ');
  let total = Number(premier);
  for (let i = 0; i < suite.length; i += 2) {
    const n = Number(suite[i + 1]);
    if (suite[i] === '+') total += n;
    else if (suite[i] === '-') total -= n;
    else if (suite[i] === '*') total *= n;
    else if (suite[i] === '/') total /= n;
    else return NaN;
  }
  return total;
}

/** Une phrase où « {r} » laisse sa place au résultat. « {r1} » : avec une décimale. */
export const ecrireCalcul = ({ phrase, compte }: NonNullable<BlocDeSujet['calcul']>): string => phrase.replace(/\{r(\d?)\}/, (_, d: string) => nombre(calculer(compte), Number(d || 0)));

/** « 36 % », « 1 200 F » : une part, avec l'unité de son bloc. */
export const ecrirePart = (unite: string) => (n: number): string => `${nombre(n, Number.isInteger(n) ? 0 : String(n).split('.')[1]!.length)}${unite ? `${INSECABLE}${unite}` : ''}`;

const unChiffre = /\d/;

/** Les chiffres d'un sujet, pour la recherche et le catalogue. */
export async function listeSujet(page: string): Promise<ChiffreDePage[]> {
  const { parties } = await ouvrirSujet(page)!;
  return parties.flatMap((partie) =>
    partie.blocs.flatMap((b) => {
      const ligne = (id: string, nom: string, valeur: string, detail: string): ChiffreDePage => ({ id: `${b.id}${id}`, nom, valeur, detail, mots: `${partie.titre} ${b.titre} ${b.mots ?? ''}`, lien: `#${b.id}`, sorte: 'Petite donnée', date: b.preuve.debut, preuve: b.preuve });
      return [
        ...(b.gros && unChiffre.test(b.gros.valeur) ? [ligne('', b.titre.replace(/[\s ]*\?$/, ''), b.gros.valeur, b.gros.phrase)] : []),
        ...(b.parts?.lignes.flatMap(([nom, part], i) => (part === null ? [] : [ligne(`-part-${i}`, `${b.parts!.titre}, ${nom}`, ecrirePart(b.parts!.unite)(part), partie.titre)])) ?? []),
        ...(b.courbe?.series.map(([nom, valeurs], i) => {
          const { unite, depuis } = b.courbe!;
          const premiere = valeurs.findIndex((v) => v !== null);
          const derniere = valeurs.findLastIndex((v) => v !== null);
          const ecrire = ecrirePart(unite);
          return ligne(`-courbe-${i}`, `${nom}, ${depuis + derniere}`, ecrire(valeurs[derniere]!), `${b.titre}. En ${depuis + premiere}${INSECABLE}: ${ecrire(valeurs[premiere]!)}`);
        }) ?? []),
        ...(b.lignes?.flatMap(([nom, valeur], i) => (unChiffre.test(valeur) ? [ligne(`-ligne-${i}`, `${b.titre}, ${nom}`, valeur, partie.titre)] : [])) ?? []),
      ];
    }),
  );
}

export { SUJETS_ECRITS };
