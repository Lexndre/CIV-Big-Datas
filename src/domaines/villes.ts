/** Tout ce que le site sait d'une grande ville, et de quoi la comparer aux autres. */
import { FAMILLES, listeLieux, listeQuartiers } from '../carte/abidjan';
import { FAMILLES_POINTS } from '../carte/commune';
import { signe } from '../carte/pays';
import { lireVille, type Ville } from '../carte/ville';
import { INSECABLE } from '../contenu/format';
import { charger } from '../data/chargement';
import type { PreuvePrix, Transport } from '../data/types';
import { barres, type Ligne, type Theme, type ThemeMesure } from './comparaison';
import { semaine } from './marche';
import { francs, nombre, rang } from './outils';
import { lireRegions, type FaitRegion, type Matiere } from './regions';
import { cheminVille, VILLES } from './registre';
import { prixDesCars } from './transport';
import type { Fait, Liste, Statistique } from './types';

export interface PageVille {
  ville: Ville;
  /** Le même chiffre dit deux fois : en deux mots pour la page, en phrase pour le catalogue. */
  faits: (FaitRegion & { texte: string })[];
  themes: Theme[];
  listes: Liste[];
  /** La ville sans ses villages, à chaque recensement. null : la source ne la donne pas. */
  croissance: Statistique | null;
  sources: { nom: string; adresse: string; quoi: string }[];
}

type Chiffres = Matiere & { transport: Transport };

interface Mesure {
  id: string;
  nom: string;
  titre: string;
  unite: string;
  /** Le chiffre d'une ville, d'après son nom. */
  valeur: (ville: string) => number | null;
  ecrire: (n: number) => string;
  limite?: string;
  source: string;
  date: string | null;
}

const noms = (p: PreuvePrix) => p.sources.map((s) => s.nom).join(' ; ');
const de = (p: PreuvePrix) => ({ source: noms(p), date: p.debut });
const calcule = (p: PreuvePrix) => ({ source: `Calcul : ${noms(p)}`, date: p.debut });
const REGISTRE = { source: 'AIRP, registre des officines privées', date: '2026-12-23' };
const ANNEES = [1975, 1988, 1998, 2014] as const;
const AVEC_VILLAGES = 'le recensement compte ensemble la ville et les villages de sa sous-préfecture.';

/** Les plus grandes villes hors du district d'Abidjan, qui écraserait les autres. */
const NOMBRE = 12;
const comparees = (chiffres: Chiffres, ville: string): string[] => [...new Set([...villesComparees(chiffres).map((v) => v.nom), ville])];

/** Les chiffres comparés, thème par thème. Pour en ajouter un : une entrée ici. */
function mesurer({ population, pharmacies, 'prix-marche': marche, transport }: Chiffres): (Omit<Theme, 'lignes'> & { mesures: Mesure[] })[] {
  const recensees = new Map(population.villes.liste.filter((v) => v.region !== 'abidjan').map((v) => [v.nom, v]));
  const seules = new Map(population.villes_seules.liste.map((v) => [v.nom, v]));
  const officines = new Map(pharmacies.villes.map((v) => [v.nom, v.pharmacies]));
  const trajets = prixDesCars(transport);
  const { bulletin } = marche;
  const releve = new Map(bulletin.villes.map((v) => [v.nom, v.id]));
  const kilo = (id: string): Mesure => {
    const p = bulletin.produits.find((x) => x.id === id)!;
    return {
      id,
      nom: `${p.nom}, le kilo`,
      titre: `Le kilo : ${p.nom.toLowerCase()}`,
      unite: `Prix moyen ${semaine(bulletin.debut, bulletin.fin)}`,
      valeur: (v) => p.prix[releve.get(v) ?? '']?.[2] ?? null,
      ecrire: francs,
      limite: 'le premier rang est le plus cher.',
      source: noms(bulletin),
      date: bulletin.fin,
    };
  };
  const cars = { ecrire: francs, limite: "billets ordinaires en vente sur internet ; pour San-Pédro et Man, prix trouvés sur des sites de voyage. Les autres villes n'en ont pas.", source: `${noms(transport.cars)} ; ${noms(transport.cars_estimes)}`, date: transport.cars.debut };
  const prix = bulletin.produits.map((p) => p.id);
  const moitie = Math.ceil(prix.length / 2);
  return [
    {
      id: 'population',
      nom: 'Population',
      dessin: 'p-gens',
      suite: { texte: 'Toutes les villes', lien: '/population#villes' },
      mesures: [
        { id: 'habitants', nom: 'Habitants, avec les villages autour', titre: 'Les plus grandes villes', unite: 'Habitants fin 2021', valeur: (v) => recensees.get(v)?.habitants ?? null, ecrire: nombre, limite: AVEC_VILLAGES, ...de(population.villes) },
        { id: 'evolution', nom: 'Depuis 2014', titre: 'Où la population grandit', unite: 'Habitants en plus de 2014 à 2021', valeur: (v) => (recensees.has(v) ? (recensees.get(v)!.habitants / recensees.get(v)!.en_2014 - 1) * 100 : null), ecrire: (n) => signe(Math.round(n)), limite: AVEC_VILLAGES, ...calcule(population.villes) },
        { id: 'ville-seule', nom: 'La ville seule en 2014', titre: 'La ville sans ses villages', unite: 'Habitants en 2014', valeur: (v) => seules.get(v)?.en_2014 ?? null, ecrire: nombre, limite: "le recensement de 2021 n'a pas encore publié ce chiffre.", ...de(population.villes_seules) },
        { id: 'fois-1975', nom: 'Grandie depuis 1975', titre: 'Combien de fois plus grande', unite: 'Habitants de la ville seule en 2014, divisés par ceux de 1975', valeur: (v) => (seules.get(v)?.en_1975 ? seules.get(v)!.en_2014 / seules.get(v)!.en_1975! : null), ecrire: (n) => `${nombre(n, 1)} fois`, ...calcule(population.villes_seules) },
      ],
    },
    {
      id: 'sante-route',
      nom: 'Pharmacies et cars',
      dessin: 'p-croix',
      suite: { texte: 'Tous les trajets', lien: '/transport#cars' },
      mesures: [
        { id: 'pharmacies', nom: 'Pharmacies au registre', titre: 'Où sont les pharmacies', unite: 'Pharmacies inscrites au registre', valeur: (v) => officines.get(v) ?? null, ecrire: nombre, ...REGISTRE },
        {
          id: 'par-pharmacie',
          nom: 'Habitants par pharmacie',
          titre: 'Combien de gens pour une pharmacie',
          unite: 'Habitants par pharmacie inscrite au registre',
          valeur: (v) => (officines.has(v) && recensees.has(v) ? recensees.get(v)!.habitants / officines.get(v)! : null),
          ecrire: nombre,
          limite: 'les habitants des villages autour sont comptés. Plus le nombre est petit, mieux la ville est servie.',
          source: `Calcul : ${noms(population.villes)} ; ${REGISTRE.source}`,
          date: REGISTRE.date,
        },
        { id: 'car-mini', nom: "Car depuis Abidjan, le moins cher", titre: 'Venir d’Abidjan au plus bas prix', unite: 'Prix le plus bas du ticket de car', valeur: (v) => trajets.get(v)?.mini ?? null, ...cars },
        { id: 'car-maxi', nom: 'Car depuis Abidjan, le plus cher', titre: "Venir d'Abidjan au prix fort", unite: 'Prix le plus haut du ticket de car', valeur: (v) => trajets.get(v)?.maxi ?? null, ...cars },
      ],
    },
    { id: 'marche', nom: 'Au marché', dessin: 's-panier', suite: { texte: 'Tous les prix du marché', lien: '/prix-du-marche' }, mesures: prix.slice(0, moitie).map(kilo) },
    { id: 'marche-suite', nom: 'Au marché, la suite', dessin: 's-sac', mesures: prix.slice(moitie).map(kilo) },
  ];
}

/** Les mêmes chiffres, pour deux villes côte à côte, chacune désignée par son nom. */
export const mesuresDesVilles = (chiffres: Chiffres): ThemeMesure<string>[] => mesurer(chiffres);
/** Les villes que l'on compare, de la plus peuplée à la moins peuplée. */
export const villesComparees = ({ population }: Chiffres) => population.villes.liste.filter((v) => v.region !== 'abidjan').slice(0, NOMBRE);

function comparerVille(m: Mesure, ville: string, villes: readonly string[], dessin: Statistique['dessin']): Ligne {
  const connues = villes.flatMap((nom) => {
    const valeur = m.valeur(nom);
    return valeur === null ? [] : [{ nom, valeur }];
  });
  const mienne = connues.find((v) => v.nom === ville);
  return {
    id: m.id,
    nom: m.nom,
    valeur: mienne ? m.ecrire(mienne.valeur) : 'n.d.',
    detail: mienne ? `${rang(connues.filter((v) => v.valeur > mienne.valeur).length + 1)} sur ${connues.length}` : null,
    fictif: false,
    graphique: {
      id: `comparer-${m.id}`,
      dessin,
      titre: m.titre,
      unite: m.unite,
      forme: barres(ville, "D'autres grandes villes", connues, m.ecrire),
      lecture: [mienne ? `${ville}${INSECABLE}: ${m.ecrire(mienne.valeur)}.` : `Pas de chiffre publié pour ${ville}.`],
      limite: m.limite,
      source: m.source,
      date: m.date,
    },
  };
}

function lireCroissance({ population }: Chiffres, nom: string): Statistique | null {
  const v = population.villes_seules.liste.find((x) => x.nom === nom);
  if (!v) return null;
  const points = ANNEES.map((a) => ({ nom: String(a), valeur: v[`en_${a}`] }));
  const debut = points.find((p) => p.valeur !== null)!;
  return {
    id: 'croissance',
    dessin: 'p-gens',
    titre: `${nom} depuis ${debut.nom}`,
    unite: 'Habitants de la ville seule, à chaque recensement',
    forme: { type: 'colonnes', points },
    lecture: [`La ville comptait ${nombre(debut.valeur!)} habitants en ${debut.nom}, et ${nombre(v.en_2014)} en 2014.`],
    limite: 'les villages autour ne sont pas comptés ici.',
    ...de(population.villes_seules),
  };
}

function lireFaits({ carte, commune }: Ville, { population, pharmacies }: Chiffres): PageVille['faits'] {
  const { nom } = carte;
  const osm = { source: carte.source, date: carte.date };
  const place = population.villes.liste.findIndex((v) => v.nom === nom && v.region === carte.region);
  const recensee = population.villes.liste[place]!;
  const seule = population.villes_seules.liste.find((v) => v.nom === nom);
  const officines = pharmacies.villes.find((v) => v.nom === nom)?.pharmacies ?? null;
  const releves = commune.quartiers.filter((q) => q.trace).length;
  const km2 = `${nombre(carte.communes[0]!.superficie)}${INSECABLE}km²`;
  return [
    { id: 'population', valeur: nombre(recensee.habitants), nom: 'habitants fin 2021', detail: `${rang(place + 1)} ville du pays, villages compris`, sujet: 'Habitants', texte: `habitants à ${nom} et dans ses villages, fin 2021`, ...de(population.villes) },
    { id: 'ville-2014', valeur: seule ? nombre(seule.en_2014) : 'n.d.', nom: 'dans la ville seule', detail: 'En 2014. Pas encore publié pour 2021', sujet: 'Ville seule', texte: `habitants à ${nom} sans ses villages, en 2014`, ...de(population.villes_seules) },
    { id: 'pharmacies', valeur: officines === null ? 'n.d.' : nombre(officines), nom: 'pharmacies au registre', detail: officines === null ? '' : `Une pour ${nombre(recensee.habitants / officines)} habitants`, sujet: 'Pharmacies', texte: `pharmacies à ${nom} au registre officiel`, ...REGISTRE },
    { id: 'quartiers', valeur: nombre(commune.quartiers.length), nom: 'quartiers et villages', detail: `Sur la carte, dont ${nombre(releves)} au contour relevé`, sujet: 'Quartiers', texte: `quartiers, cités et villages de ${nom} sont sur la carte`, ...osm },
    { id: 'superficie', valeur: km2, nom: 'pour la commune', detail: "La ville n'en couvre qu'une partie", sujet: 'Superficie', texte: `de superficie pour la commune de ${nom}. La ville n'en couvre qu'une partie`, ...osm },
  ];
}

export function construirePageVille(ville: Ville, chiffres: Chiffres): PageVille {
  const { carte, commune } = ville;
  const { population, transport, 'prix-marche': marche } = chiffres;
  const seule = { chemin: cheminVille(carte.id), fichier: carte.id };
  const villes = comparees(chiffres, carte.nom);
  const appuis: { quoi: string; de: readonly { nom: string; adresse: string }[] }[] = [
    { quoi: 'la carte et les lieux', de: [{ nom: 'OpenStreetMap', adresse: 'https://www.openstreetmap.org/copyright' }] },
    { quoi: 'les quartiers cités', de: [carte.cites.source] },
    { quoi: 'les habitants', de: population.villes.sources },
    { quoi: 'la ville sans ses villages', de: population.villes_seules.sources },
    { quoi: 'les prix du marché', de: marche.bulletin.sources },
    { quoi: 'les cars', de: [...transport.cars.sources, ...transport.cars_estimes.sources] },
  ];
  return {
    ville,
    faits: lireFaits(ville, chiffres),
    themes: mesurer(chiffres).map(({ mesures, ...t }) => ({ ...t, lignes: mesures.map((m) => comparerVille(m, carte.nom, villes, t.dessin)) })),
    listes: [listeQuartiers(carte, commune.quartiers, seule), ...[...FAMILLES, ...FAMILLES_POINTS].map((f) => listeLieux(carte, f, commune.services.filter((s) => f.types.includes(s.type)), seule))],
    croissance: lireCroissance(chiffres, carte.nom),
    sources: appuis.flatMap(({ quoi, de: siennes }) => siennes.map(({ nom, adresse }) => ({ nom, adresse, quoi }))),
  };
}

export const lireChiffres = async (): Promise<Chiffres> => ({ ...(await lireRegions()), transport: await charger('transport') });

const pages = new Map<string, Promise<PageVille | null>>();
/** La page d'une ville, d'après la fin de son adresse : « bouake ». null : elle n'existe pas. */
export function ouvrirVille(id: string): Promise<PageVille | null> {
  const page = pages.get(id) ?? Promise.all([lireVille(id), lireChiffres()]).then(([ville, chiffres]) => ville && construirePageVille(ville, chiffres));
  pages.set(id, page);
  return page;
}

export const ouvrirVilles = async (): Promise<PageVille[]> => (await Promise.all(VILLES.map((v) => ouvrirVille(v.id)))).filter((v) => v !== null);

/** Ce que les autres pages ne donnent pas déjà, ville par ville, pour le catalogue. */
export async function chiffresDesVilles(): Promise<{ id: string; nom: string; faits: Fait[] }[]> {
  return (await ouvrirVilles()).map(({ ville: { carte }, faits }) => ({ id: carte.id, nom: carte.nom, faits: faits.filter((f) => ['pharmacies', 'quartiers', 'superficie'].includes(f.id)) }));
}
