/** Tout ce que le site sait d'une région, et de quoi la comparer aux 32 autres. */
import { ouvrirPays, signe, type Lieu, type Pays } from '../carte/pays';
import { INSECABLE } from '../contenu/format';
import { charger } from '../data/chargement';
import type { Donnees, PreuvePrix, Resultat } from '../data/types';
import { barres, type Ligne, type Theme, type ThemeMesure } from './comparaison';
import { elevesParClasse } from './ecoles';
import { EXAMENS, taux } from './education';
import { semaine } from './marche';
import { grouper, nombre, rang, somme, texteOu } from './outils';
import { normaliser } from './recherche';
import type { Statistique } from './types';

export interface Etablissement {
  id: string;
  nom: string;
  detail: string;
  fiabilite: string;
  departement: string;
}

export interface FaitRegion {
  id: string;
  valeur: string;
  nom: string;
  detail: string;
  sujet: string;
  source: string;
  date: string | null;
}

export interface PageRegion {
  region: Lieu;
  faits: FaitRegion[];
  themes: Theme[];
  /** Par département, de la plus peuplée à la moins peuplée. */
  sousPrefectures: Map<string, { nom: string; habitants: number }[]>;
  hopitaux: Etablissement[];
  magasins: Etablissement[];
}

/** « Poro » est une région, « Abidjan » un district. */
export const enEntier = ({ nom, sorte }: Pick<Lieu, 'nom' | 'sorte'>): string => (sorte === 'Région' ? `Région ${nom}` : `District ${/^[AEIOUY]/.test(nom) && nom !== 'Yamoussoukro' ? "d'" : 'de '}${nom}`);

/** Des villes que le recensement écrit autrement, ou réunit avec une autre. */
const AUTREMENT: Record<string, string> = { agnibilekro: 'agnibilekrou', 'n zianouan': 'n douci', assinie: 'assinie mafia' };

/** Le département d'une ville, d'après sa sous-préfecture. */
export function situerVille({ decoupage }: Pays, ville: string) {
  const cherche = normaliser(ville);
  const nom = AUTREMENT[cherche] ?? cherche;
  const trouves = decoupage.departements.filter((d) => normaliser(d.nom) === nom || d.sous_prefectures.some((s) => normaliser(s) === nom));
  return trouves.length === 1 ? trouves[0]! : null;
}

export type Matiere = Pick<Donnees, 'population' | 'ecoles' | 'education' | 'travail' | 'pharmacies' | 'sante' | 'supermarches' | 'prix-marche' | 'reperes'> & { pays: Pays };

const lire = async (): Promise<Matiere> => {
  const [pays, population, ecoles, education, travail, pharmacies, sante, supermarches, marche, reperes] = await Promise.all([
    ouvrirPays(),
    charger('population'),
    charger('ecoles'),
    charger('education'),
    charger('travail'),
    charger('pharmacies'),
    charger('sante'),
    charger('supermarches'),
    charger('prix-marche'),
    charger('reperes'),
  ]);
  return { pays, population, ecoles, education, travail, pharmacies, sante, supermarches, 'prix-marche': marche, reperes };
};

interface Mesure {
  id: string;
  nom: string;
  titre: string;
  unite: string;
  valeur: (r: Lieu) => number | null;
  ecrire: (n: number) => string;
  /** Le même chiffre pour tout le pays. */
  pays: number | null;
  compte?: boolean;
  /** Le chiffre du pays est un total, pas une moyenne. */
  total?: boolean;
  limite?: string;
  source: string;
  date: string | null;
}

const noms = (p: PreuvePrix) => p.sources.map((s) => s.nom).join(' ; ');
const de = (p: PreuvePrix) => ({ source: noms(p), date: p.debut });

const PAR_DIRECTION = "les résultats sont publiés par direction régionale de l'éducation. Nous les donnons à la région où se trouve le bureau de la direction. Le Bélier n'en a pas.";
const calcule = (p: PreuvePrix) => ({ source: `Calcul : ${noms(p)}`, date: p.debut });
const REGISTRE = { source: 'AIRP, registre des officines privées', date: '2026-12-23' };
const PRODUITS = ['riz-importe', 'riz-local', 'banane-plantain', 'boeuf', 'chinchard'];

/** Les chiffres comparés, thème par thème. Pour en ajouter un : une entrée ici. */
function mesurer({ pays, population, ecoles, education, travail, pharmacies, sante, 'prix-marche': marche, reperes }: Matiere): (Omit<Theme, 'lignes' | 'suite'> & { mesures: Mesure[] })[] {
  const peuplee = new Map(population.regions.liste.map((r) => [r.id, r]));
  const ecole = new Map(ecoles.regions.liste.map((r) => [r.id, r]));
  const entreprise = new Map(travail.entreprises.regions.map((r) => [r.id, r]));
  const habitants = population.pays.habitants;
  const regions = population.regions.liste;
  const recensement = de(population.regions);
  const classes = de(ecoles.regions);
  const { groupes } = ecoles.regions;
  const directions = grouper(education.directions.liste, (d) => situerVille(pays, d.nom.replace(/ \d$/, ''))?.region ?? '');
  const reussite = (resultats: readonly Resultat[]) => (resultats.length ? (100 * somme(resultats, (x) => x.admis)) / somme(resultats, (x) => x.presents) : null);
  const officines = (r: Lieu) =>
    r.id === 'abidjan' ? somme(pharmacies.territoires.filter((t) => t.type === 'Commune'), (t) => t.pharmacies) : (pharmacies.territoires.find((t) => t.type === 'Région' && normaliser(t.nom).replace('district de ', '') === normaliser(r.nom))?.pharmacies ?? null);
  const prives = (r: Lieu) =>
    r.id === 'abidjan' ? somme(sante.territoires.filter((t) => t.type === 'District sanitaire'), (t) => t.etablissements_prives) : (sante.territoires.find((t) => t.type === 'Région sanitaire' && normaliser(t.nom) === normaliser(r.nom))?.etablissements_prives ?? null);
  const parPharmacie = (r: Lieu) => {
    const n = officines(r);
    return n ? r.habitants / n : null;
  };
  const toutes = somme(pharmacies.territoires, (t) => t.pharmacies);
  const ville = new Map(marche.bulletin.villes.map((v) => [situerVille(pays, v.nom)?.region, v]));
  const francs = (n: number) => `${nombre(n)}${INSECABLE}F`;
  return [
    {
      id: 'population',
      nom: 'Population',
      dessin: 'p-gens',
      mesures: [
        { id: 'habitants', nom: 'Habitants', titre: 'Combien de gens y vivent', unite: 'Habitants fin 2021', valeur: (r) => r.habitants, ecrire: nombre, pays: habitants, total: true, ...recensement },
        { id: 'densite', nom: 'Habitants au km²', titre: "Où l'on vit le plus serré", unite: 'Habitants au km² fin 2021', valeur: (r) => r.habitants / r.superficie, ecrire: nombre, pays: population.pays.densite, ...calcule(population.regions) },
        { id: 'evolution', nom: 'Depuis 2014', titre: 'Où la population grandit', unite: 'Habitants en plus de 2014 à 2021', valeur: (r) => (r.habitants / r.en_2014 - 1) * 100, ecrire: (n) => signe(Math.round(n)), pays: (habitants / somme(regions, (r) => r.en_2014) - 1) * 100, ...calcule(population.regions) },
        { id: 'jeunes', nom: 'Moins de 15 ans', titre: "Où l'on trouve le plus d'enfants", unite: 'Part des moins de 15 ans', valeur: (r) => (100 * peuplee.get(r.id)!.moins_15) / r.habitants, ecrire: taux, pays: (100 * somme(regions, (r) => r.moins_15)) / habitants, ...recensement },
        { id: 'menage', nom: 'Personnes par ménage', titre: 'Combien on est à la maison', unite: 'Personnes par ménage, en moyenne', valeur: (r) => peuplee.get(r.id)!.taille, ecrire: (n) => nombre(n, 1), pays: population.pays.taille, ...recensement },
      ],
    },
    {
      id: 'ecole',
      nom: 'École',
      dessin: 'h-dossier',
      mesures: [
        { id: 'cm2', nom: "Enfants qui vont jusqu'au CM2", titre: 'Où finit-on le primaire', unite: 'Sur 100 enfants, à la rentrée 2024', valeur: (r) => ecole.get(r.id)!.fin_primaire, ecrire: nombre, pays: groupes.fin_primaire, ...classes },
        { id: 'classe-primaire', nom: 'Élèves par classe au primaire', titre: 'Les classes du primaire', unite: 'Élèves par classe, en moyenne', valeur: (r) => elevesParClasse(ecole.get(r.id)!, 'primaire'), ecrire: nombre, pays: groupes.primaire, ...classes },
        { id: 'classe-secondaire', nom: 'Élèves par classe au collège et au lycée', titre: 'Les classes du collège et du lycée', unite: 'Élèves par classe, en moyenne', valeur: (r) => elevesParClasse(ecole.get(r.id)!, 'secondaire'), ecrire: nombre, pays: somme(ecoles.regions.liste, (r) => r.secondaire.eleves) / groupes.secondaire, ...calcule(ecoles.regions) },
        { id: 'filles', nom: 'Filles au collège et au lycée', titre: 'La place des filles', unite: 'Part des filles parmi les élèves', valeur: (r) => (100 * ecole.get(r.id)!.secondaire.filles) / ecole.get(r.id)!.secondaire.eleves, ecrire: taux, pays: (100 * somme(ecoles.regions.liste, (r) => r.secondaire.filles)) / somme(ecoles.regions.liste, (r) => r.secondaire.eleves), ...classes },
        { id: 'ecoles', nom: 'Écoles primaires', titre: "Combien d'écoles primaires", unite: 'Écoles primaires, à la rentrée 2024', valeur: (r) => ecole.get(r.id)!.primaire.ecoles, compte: true, ecrire: nombre, pays: somme(ecoles.regions.liste, (r) => r.primaire.ecoles), total: true, ...classes },
      ],
    },
    {
      id: 'examens',
      nom: 'Examens',
      dessin: 'h-certificat',
      mesures: [
        ...EXAMENS.map(({ id, nom }): Mesure => ({
        id,
        nom: `${nom} ${education.directions.annee}`,
        titre: `Qui a réussi le ${id === 'bac' ? 'bac' : nom}`,
        unite: `Admis sur 100 présents, en ${education.directions.annee}`,
        valeur: (r) => reussite((directions.get(r.id) ?? []).map((d) => d[id])),
        ecrire: taux,
        pays: reussite(education.directions.liste.map((d) => d[id])),
        limite: PAR_DIRECTION,
        ...de(education.directions),
      })),
        ...(['cepe', 'bac'] as const).map((id): Mesure => ({
          id: `presents-${id}`,
          nom: `Élèves présents au ${id === 'bac' ? 'bac' : 'CEPE'}`,
          titre: `Qui a passé le ${id === 'bac' ? 'bac' : 'CEPE'}`,
          unite: `Élèves présents à l'examen, en ${education.directions.annee}`,
          valeur: (r) => (directions.has(r.id) ? somme(directions.get(r.id)!, (d) => d[id].presents) : null),
          ecrire: nombre,
          pays: somme(education.directions.liste, (d) => d[id].presents),
          total: true,
          limite: PAR_DIRECTION,
          ...de(education.directions),
        })),
      ],
    },
    {
      id: 'sante',
      nom: 'Santé',
      dessin: 'p-croix',
      mesures: [
        { id: 'par-pharmacie', nom: 'Habitants par pharmacie', titre: 'Combien de gens pour une pharmacie', unite: 'Habitants par pharmacie inscrite au registre', valeur: parPharmacie, ecrire: nombre, pays: habitants / toutes, limite: 'plus ce nombre est petit, mieux la région est servie.', source: `Calcul : ${REGISTRE.source} ; ${recensement.source}`, date: REGISTRE.date },
        { id: 'pharmacies', nom: 'Pharmacies', titre: 'Combien de pharmacies', unite: 'Pharmacies inscrites au registre', valeur: officines, ecrire: nombre, pays: toutes, total: true, ...REGISTRE },
        { id: 'km2-pharmacie', nom: 'Territoire pour une pharmacie', titre: 'Loin ou près de la pharmacie', unite: 'Kilomètres carrés pour une pharmacie', valeur: (r) => r.superficie / (officines(r) || NaN) || null, ecrire: (n) => `${nombre(n)}${INSECABLE}km²`, pays: somme(regions, (r) => r.superficie) / toutes, limite: 'plus ce nombre est grand, plus la route peut être longue.', source: `Calcul : ${REGISTRE.source} ; ${recensement.source}`, date: REGISTRE.date },
        { id: 'sante-privee', nom: 'Lieux de santé privés', titre: 'Combien de lieux de santé privés', unite: 'Cliniques, cabinets, infirmeries et autres lieux privés', valeur: prives, ecrire: nombre, pays: somme(sante.territoires, (t) => t.etablissements_prives), total: true, limite: 'la source ne donne pas de chiffre pour Yamoussoukro.', source: reperes.sante_privee.source, date: reperes.sante_privee.date },
        { id: 'par-prive', nom: 'Habitants par lieu de santé privé', titre: 'Combien de gens pour un lieu privé', unite: 'Habitants par lieu de santé privé', valeur: (r) => r.habitants / (prives(r) ?? NaN) || null, ecrire: nombre, pays: habitants / somme(sante.territoires, (t) => t.etablissements_prives), limite: 'la source ne donne pas de chiffre pour Yamoussoukro.', source: `Calcul : ${reperes.sante_privee.source} ; ${recensement.source}`, date: reperes.sante_privee.date },
      ],
    },
    {
      id: 'travail',
      nom: 'Entreprises',
      dessin: 's-magasin',
      mesures: [
        { id: 'entreprises', nom: 'Entreprises', titre: "Combien d'entreprises", unite: 'Entreprises, petits commerces compris', valeur: (r) => entreprise.get(r.id)!.formelles + entreprise.get(r.id)!.informelles, ecrire: nombre, pays: travail.entreprises.total, total: true, ...de(travail.entreprises) },
        { id: 'pour-mille', nom: `Pour 1${INSECABLE}000 habitants`, titre: "Où l'on entreprend le plus", unite: `Entreprises pour 1${INSECABLE}000 habitants`, valeur: (r) => entreprise.get(r.id)!.pour_mille, ecrire: nombre, pays: (1000 * travail.entreprises.total) / habitants, ...de(travail.entreprises) },
        { id: 'informelles', nom: 'Entreprises informelles', titre: 'Les entreprises non déclarées', unite: 'Entreprises informelles', valeur: (r) => entreprise.get(r.id)!.informelles, compte: true, ecrire: nombre, pays: travail.entreprises.total - travail.entreprises.formelles, total: true, ...de(travail.entreprises) },
        { id: 'formelles', nom: 'Entreprises formelles', titre: 'Les entreprises déclarées', unite: 'Entreprises formelles', valeur: (r) => entreprise.get(r.id)!.formelles, compte: true, ecrire: nombre, pays: travail.entreprises.formelles, total: true, ...de(travail.entreprises) },
        { id: 'part-formelles', nom: 'Part des formelles', titre: 'Où déclare-t-on le plus', unite: 'Part des entreprises qui sont formelles', valeur: (r) => (100 * entreprise.get(r.id)!.formelles) / (entreprise.get(r.id)!.formelles + entreprise.get(r.id)!.informelles), ecrire: taux, pays: (100 * travail.entreprises.formelles) / travail.entreprises.total, ...de(travail.entreprises) },
      ],
    },
    {
      id: 'marche',
      nom: 'Marché',
      dessin: 's-panier',
      mesures: PRODUITS.map((id): Mesure => {
        const p = marche.bulletin.produits.find((x) => x.id === id)!;
        return {
          id,
          nom: `${p.nom}, le kilo`,
          titre: `Le kilo : ${p.nom.toLowerCase()}`,
          unite: `Prix moyen ${semaine(marche.bulletin.debut, marche.bulletin.fin)}`,
          valeur: (r) => p.prix[ville.get(r.id)?.id ?? '']?.[2] ?? null,
          ecrire: francs,
          pays: null,
          limite: 'une seule ville est relevée par région, et neuf régions n’en ont pas. Le premier rang est le plus cher.',
          source: noms(marche.bulletin),
          date: marche.bulletin.fin,
        };
      }),
    },
  ];
}

/** Les mêmes chiffres, pour deux régions côte à côte. */
export const mesuresDesRegions = (matiere: Matiere): ThemeMesure<Lieu>[] => mesurer(matiere);

function comparerRegion(m: Mesure, region: Lieu, regions: readonly Lieu[], dessin: Statistique['dessin']): Ligne {
  const connues = regions.flatMap((r) => {
    const valeur = m.valeur(r);
    return valeur === null ? [] : [{ nom: r.nom, valeur }];
  });
  const mienne = connues.find((x) => x.nom === region.nom);
  const place = mienne && rang(connues.filter((x) => x.valeur > mienne.valeur).length + 1);
  const ailleurs = m.pays === null ? '' : m.total ? ` sur ${m.ecrire(m.pays)} dans le pays` : `. Dans tout le pays${INSECABLE}: ${m.ecrire(m.pays)}`;
  return {
    id: m.id,
    nom: m.nom,
    valeur: mienne ? m.ecrire(mienne.valeur) : 'n.d.',
    detail: place ? `${place} sur ${connues.length}` : null,
    fictif: false,
    graphique: {
      id: `comparer-${m.id}`,
      dessin,
      titre: m.titre,
      unite: m.unite,
      forme: barres(region.nom, 'Les autres régions', connues, m.ecrire),
      lecture: [mienne ? `${enEntier(region)}${INSECABLE}: ${m.ecrire(mienne.valeur)}${ailleurs}.` : `Pas de chiffre publié pour ${region.sorte === 'Région' ? 'cette région' : 'ce district'}${ailleurs && `. Dans tout le pays${INSECABLE}: ${m.ecrire(m.pays!)}`}.`],
      limite: m.limite,
      source: m.source,
      date: m.date,
    },
  };
}

function suites(region: Lieu, { pays, education, 'prix-marche': marche }: Matiere): Record<string, Theme['suite']> {
  const siennes = education.directions.liste.filter((d) => situerVille(pays, d.nom.replace(/ \d$/, ''))?.region === region.id);
  const ville = marche.bulletin.villes.find((v) => situerVille(pays, v.nom)?.region === region.id);
  return {
    population: { texte: 'Tous les habitants, région par région', lien: `/population?region=${region.id}#region` },
    ecole: { texte: "Tout sur l'école", lien: `/education?region=${region.id}#region` },
    examens: siennes.length === 1 ? { texte: `Résultats de ${siennes[0]!.nom}`, lien: `/education?direction=${siennes[0]!.id}#direction` } : { texte: siennes.length ? `Les ${siennes.length} directions de l'éducation` : 'Tous les résultats', lien: '/education#directions' },
    sante: { texte: 'Tout sur la santé', lien: '/sante' },
    travail: { texte: 'Les entreprises, région par région', lien: `/entreprises?region=${region.id}#region` },
    marche: ville ? { texte: `Huit produits à ${ville.nom}`, lien: `/prix#${ville.id}` } : { texte: 'Les prix des autres villes', lien: '/prix' },
  };
}

function faits(region: Lieu, { population, pays }: Matiere): FaitRegion[] {
  const regions = pays.lieux.regions;
  const place = (f: (r: Lieu) => number) => `${rang(regions.filter((r) => f(r) > f(region)).length + 1)} sur ${regions.length}`;
  const recensement = de(population.regions);
  const chef = population.villes.liste.find((v) => v.nom === region.chef_lieu && v.region === region.id)!;
  return [
    { id: 'population', valeur: nombre(region.habitants), nom: 'habitants', detail: `${place((r) => r.habitants)}, ${nombre((100 * region.habitants) / population.pays.habitants, 1)}${INSECABLE}% du pays`, sujet: 'Habitants', ...recensement },
    { id: 'chef-lieu', valeur: chef.nom, nom: 'chef-lieu', detail: `${nombre(chef.habitants)} habitants avec ses villages`, sujet: 'Chef-lieu', ...de(population.villes) },
    { id: 'superficie', valeur: `${nombre(region.superficie)}${INSECABLE}km²`, nom: 'de superficie', detail: place((r) => r.superficie), sujet: 'Superficie', ...recensement },
    { id: 'au-km2', valeur: nombre(region.habitants / region.superficie), nom: 'habitants au km²', detail: place((r) => r.habitants / r.superficie), sujet: 'Densité', source: 'calculée avec les habitants et la superficie', date: null },
    { id: 'depuis-2014', valeur: signe(Math.round((region.habitants / region.en_2014 - 1) * 100)), nom: "d'habitants depuis 2014", detail: `Ils étaient ${nombre(region.en_2014)}`, sujet: 'Depuis 2014', source: 'recensements de 2014 et de 2021', date: null },
  ];
}

export function construireRegion(matiere: Matiere, adresse: string): PageRegion | null {
  const { pays, population, sante, supermarches } = matiere;
  const region = pays.lieux.regions.find((r) => r.id === adresse);
  if (!region) return null;
  const liens = suites(region, matiere);
  const iciSeulement = <T,>(liste: readonly T[], ville: (x: T) => string | null) =>
    liste.flatMap((x) => {
      const nom = ville(x);
      const d = nom ? situerVille(pays, nom) : null;
      return d?.region === region.id ? [{ x, departement: d.id }] : [];
    });
  return {
    region,
    faits: faits(region, matiere),
    themes: mesurer(matiere).map(({ mesures, ...t }) => ({ ...t, suite: liens[t.id], lignes: mesures.map((m) => comparerRegion(m, region, pays.lieux.regions, t.dessin)) })),
    sousPrefectures: new Map(
      region.enfants.map((d) => {
        const siennes = new Set(pays.decoupage.departements.find((x) => x.id === d.id)!.sous_prefectures);
        return [d.id, population.villes.liste.filter((v) => v.region === region.id && siennes.has(v.nom)).map(({ nom, habitants }) => ({ nom, habitants }))];
      }),
    ),
    hopitaux: iciSeulement(sante.etablissements, (e) => (e.zone === 'Abidjan' ? null : e.ville)).map(({ x, departement }) => ({ id: x.id, nom: x.nom, detail: `${x.type}, ${texteOu(x.ville)}`, fiabilite: x.fiabilite, departement })),
    magasins: iciSeulement(supermarches.magasins, (m) => (m.zone === 'Abidjan' ? null : m.ville)).map(({ x, departement }) => ({ id: x.id, nom: [x.enseigne, x.magasin].filter((n) => n && n !== x.ville).join(' '), detail: texteOu(x.ville), fiabilite: x.fiabilite, departement })),
  };
}

/** Ce que les autres pages ne donnent pas déjà, région par région. */
const PROPRES = new Set(['cm2', 'classe-primaire', 'classe-secondaire', 'filles', 'par-pharmacie', 'pharmacies', 'km2-pharmacie', 'sante-privee', 'par-prive']);

/** Les chiffres propres à chaque région, pour le catalogue. */
export async function chiffresDesRegions(): Promise<{ region: Lieu; theme: string; ligne: Ligne }[]> {
  const matiere = await lireRegions();
  const { regions } = matiere.pays.lieux;
  const themes = mesurer(matiere);
  return regions.flatMap((region) =>
    themes.flatMap((t) => t.mesures.filter((m) => PROPRES.has(m.id) && m.valeur(region) !== null).map((m) => ({ region, theme: t.id, ligne: comparerRegion(m, region, regions, t.dessin) }))),
  );
}

let pret: Promise<Matiere> | null = null;
export const lireRegions = () => (pret ??= lire());

const fiches = new Map<string, Promise<PageRegion | null>>();
/** La fiche d'une région, d'après la fin de son adresse : « poro ». null : elle n'existe pas. */
export function ouvrirRegion(adresse: string): Promise<PageRegion | null> {
  const fiche = fiches.get(adresse) ?? lireRegions().then((m) => construireRegion(m, adresse));
  fiches.set(adresse, fiche);
  return fiche;
}
