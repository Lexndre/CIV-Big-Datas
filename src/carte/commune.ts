import { charger } from '../data/chargement';
import type { IndicateurCommune, Reperes, ThemeCommune, TerritoirePharmacies, TerritoireSante } from '../data/types';
import { INSECABLE } from '../contenu/format';
import { decroissant, nombre, pourcent, somme } from '../domaines/outils';
import type { Fait, Liste, Statistique } from '../domaines/types';
import { cheminCommune, FAMILLES, listeLieux, listeQuartiers, ouvrirAbidjan, ouvrirPoints, type Abidjan, type Commune, type Service } from './abidjan';

/** Le même chiffre dit deux fois : en phrase pour le catalogue, en deux mots pour la page. */
export interface FaitCommune extends Fait {
  nom: string;
  detail: string;
  /** De quoi parle la source, dans la ligne des sources. */
  sujet: string;
}

export interface Ligne {
  id: string;
  nom: string;
  valeur: string;
  /** Le rang de la commune, ou rien si la valeur est inventée. */
  detail: string | null;
  fictif: boolean;
  graphique: Statistique;
}

export interface Theme {
  id: string;
  nom: string;
  dessin: Statistique['dessin'];
  lignes: Ligne[];
}

export interface PageCommune {
  commune: Commune;
  faits: FaitCommune[];
  themes: Theme[];
  listes: Liste[];
  /** Noms d'ici, ou d'ailleurs, qui peuvent tromper. */
  pieges: { cle: string; nom: string; lien: string; texte: string }[];
}

/** « à Cocody », « au Plateau ». */
export const aCommune = (nom: string): string => (nom === 'Plateau' ? 'au Plateau' : `à ${nom}`);
export const rang = (n: number): string => (n === 1 ? '1er' : `${n}e`);

const REGISTRE = { source: 'AIRP, registre des officines privées', date: '2026-12-23' };

interface Chiffres {
  reperes: Reperes;
  pharmacies: TerritoirePharmacies[];
  sante: TerritoireSante[];
  themes: ThemeCommune[];
}

async function lireChiffres(): Promise<Chiffres> {
  const [reperes, { territoires }, { territoires: sante }, themes] = await Promise.all([charger('reperes'), charger('pharmacies'), charger('sante'), charger('stats-communes')]);
  return { reperes, pharmacies: territoires.filter((t) => t.type === 'Commune'), sante: sante.filter((t) => t.type === 'District sanitaire'), themes };
}

/** Pharmacies inscrites au registre. Brofodoumé est comptée dans Anyama, comme pour la population. */
function inscrites({ pharmacies }: Chiffres, nom: string): number | null {
  const lignes = pharmacies.filter((t) => t.pharmacies !== null && (t.nom === nom || (nom === 'Anyama' && t.nom === 'Brofodoumé')));
  return lignes.length ? somme(lignes, (t) => t.pharmacies) : null;
}

function faits({ carte, communes, sourcePopulation }: Abidjan, chiffres: Chiffres, c: Commune): FaitCommune[] {
  const { population, sante_privee: privee } = chiffres.reperes;
  const osm = { source: carte.source, date: carte.date };
  const numero = (f: (x: Commune) => number) => rang([...communes].sort(decroissant(f)).indexOf(c) + 1);
  const place = (f: (x: Commune) => number) => `${numero(f)} rang sur ${communes.length}`;
  const court = (f: (x: Commune) => number) => `${numero(f)} sur ${communes.length}`;
  const ici = aCommune(c.nom);
  const total = somme(communes, (x) => x.population);
  const n = inscrites(chiffres, c.nom);
  const part = `${nombre((c.population / total) * 100, 1)}${INSECABLE}%`;
  const district = chiffres.sante.find((t) => t.nom.split(/, | et /).includes(c.nom));
  return [
    {
      id: 'population',
      valeur: nombre(c.population),
      nom: 'habitants',
      detail: `${court((x) => x.population)}, ${part} du district${c.nom === 'Anyama' ? '. Avec Brofodoumé' : ''}`,
      sujet: 'Habitants',
      texte: `habitants ${ici}, ${place((x) => x.population)}${c.nom === 'Anyama' ? ', avec Brofodoumé' : ''}. C'est ${part} du district d'Abidjan`,
      source: sourcePopulation,
      date: population.date,
    },
    {
      id: 'superficie',
      valeur: `${nombre(c.superficie, 1)}${INSECABLE}km²`,
      nom: 'de superficie',
      detail: `${court((x) => x.superficie)}, ${pourcent(c.terre / c.superficie)} de terre`,
      sujet: 'Superficie',
      texte: `de superficie ${ici}, ${place((x) => x.superficie)}. La terre en couvre ${pourcent(c.terre / c.superficie)}, l'eau fait le reste`,
      ...osm,
    },
    {
      id: 'densite',
      valeur: nombre(c.densite),
      nom: 'habitants par km² de terre',
      detail: court((x) => x.densite),
      sujet: 'Densité',
      texte: `habitants par km² de terre ${ici}, ${place((x) => x.densite)}`,
      source: `Calcul : ${sourcePopulation} ; ${carte.source}`,
      date: carte.date,
    },
    {
      id: 'pharmacies',
      valeur: n === null ? 'n.d.' : nombre(n),
      nom: 'pharmacies au registre',
      detail: n === null ? 'Certaines sont classées à Yopougon' : `Une pour ${nombre(c.population / n)} habitants`,
      sujet: 'Pharmacies',
      texte: n === null ? `Le registre officiel ne classe aucune pharmacie ${ici}. Certaines y sont rangées à Yopougon` : `pharmacies ${ici} au registre officiel, soit une pour ${nombre(c.population / n)} habitants`,
      ...REGISTRE,
    },
    ...(district
      ? [
          {
            id: 'sante-privee',
            valeur: nombre(district.etablissements_prives),
            nom: 'lieux de santé privés',
            detail: `District sanitaire ${district.nom}${c.nom === 'Anyama' ? ', un peu différent de la commune' : ''}`,
            sujet: 'Santé privée',
            texte: `établissements de santé privés dans le district sanitaire « ${district.nom} »`,
            source: privee.source,
            date: privee.date,
          },
        ]
      : []),
  ];
}

/** Les barres des 13 communes, celle de la page dans une autre couleur. */
const barres = (c: Commune, lignes: readonly { nom: string; valeur: number }[], ecrire: (n: number) => string = nombre): Statistique['forme'] => ({
  type: 'barres',
  legende: [{ nom: c.nom, serie: 2 }, { nom: 'Les autres communes', serie: 1 }],
  lignes: [...lignes].sort(decroissant((l) => l.valeur)).map((l) => ({ nom: l.nom, parts: [{ valeur: l.valeur, serie: l.nom === c.nom ? 2 : 1 }], libelle: ecrire(l.valeur) })),
});

function reelles({ carte, communes, sourcePopulation }: Abidjan, chiffres: Chiffres, c: Commune): Statistique[] {
  const { date } = chiffres.reperes.population;
  const population = somme(communes, (x) => x.population);
  const moyenne = population / communes.length;
  const densite = population / somme(communes, (x) => x.terre);
  const compare = (v: number, m: number) => {
    const r = v / m;
    return r >= 1.95 ? `${nombre(r, 1)} fois plus que` : r > 1.05 ? 'plus que' : r >= 0.95 ? 'presque autant que' : r > 0.5 ? 'moins que' : `${nombre(1 / r, 1)} fois moins que`;
  };
  const parPharmacie = communes.flatMap((x) => {
    const n = inscrites(chiffres, x.nom);
    return n ? [{ nom: x.nom, valeur: x.population / n }] : [];
  });
  const mienne = parPharmacie.find((x) => x.nom === c.nom)?.valeur;
  const auDistrict = somme(communes.filter((x) => parPharmacie.some((p) => p.nom === x.nom)), (x) => x.population) / somme(communes, (x) => inscrites(chiffres, x.nom));
  const ici = aCommune(c.nom);
  return [
    {
      id: 'comparer-population',
      dessin: 'p-gens',
      titre: 'Combien de gens y vivent',
      unite: 'Habitants par commune en 2021',
      forme: barres(c, communes.map((x) => ({ nom: x.nom, valeur: x.population }))),
      lecture: [`Avec ${nombre(c.population)} habitants, ${c.nom} compte ${compare(c.population, moyenne)} la moyenne des ${communes.length} communes (${nombre(moyenne)}).`],
      source: sourcePopulation,
      date,
    },
    {
      id: 'comparer-densite',
      dessin: 'h-maison',
      titre: "Où l'on vit le plus serré",
      unite: 'Habitants par km² de terre',
      forme: barres(c, communes.map((x) => ({ nom: x.nom, valeur: x.densite }))),
      lecture: [`On compte ${nombre(c.densite)} habitants par km² ${ici}, ${compare(c.densite, densite)} dans l'ensemble du district (${nombre(densite)}).`],
      limite: "la lagune n'est pas comptée dans la surface. Les limites viennent d'OpenStreetMap et ne sont pas officielles.",
      source: `Calcul : ${sourcePopulation} ; ${carte.source}`,
      date: carte.date,
    },
    {
      id: 'comparer-pharmacies',
      dessin: 'p-croix',
      titre: 'Combien de gens pour une pharmacie',
      unite: 'Habitants par pharmacie inscrite au registre',
      forme: barres(c, parPharmacie),
      lecture: [
        mienne
          ? `Une pharmacie sert en moyenne ${nombre(mienne)} habitants ${ici}, ${compare(mienne, auDistrict)} dans l'ensemble des communes comptées (${nombre(auDistrict)}). Plus ce nombre est petit, mieux la commune est servie.`
          : `Le registre ne classe aucune pharmacie ${ici}, donc la commune n'est pas dans le graphique.`,
      ],
      limite: "Attécoubé n'a aucune ligne à son nom au registre. Certaines de ses pharmacies y sont classées à Yopougon.",
      source: `Calcul : ${sourcePopulation} ; ${REGISTRE.source}`,
      date: REGISTRE.date,
    },
  ];
}

function lireIndicateur(i: IndicateurCommune, c: Commune, dessin: Statistique['dessin'], communes: readonly Commune[]): Ligne {
  const ecrire = (n: number) => `${nombre(n, i.decimales)}${i.suffixe && `${INSECABLE}${i.suffixe}`}`;
  const connues = communes.flatMap((x) => {
    const valeur = i.valeurs[x.nom] ?? null;
    return valeur === null ? [] : [{ nom: x.nom, valeur }];
  });
  const mienne = connues.find((x) => x.nom === c.nom);
  return {
    id: i.id,
    nom: i.nom,
    valeur: mienne ? ecrire(mienne.valeur) : 'n.d.',
    detail: i.fictif || !mienne ? null : `${rang(connues.filter((x) => x.valeur > mienne.valeur).length + 1)} sur ${connues.length}`,
    fictif: i.fictif,
    graphique: {
      id: `comparer-${i.id}`,
      dessin,
      titre: i.nom,
      unite: i.unite,
      forme: barres(c, connues, ecrire),
      lecture: i.fictif ? ['Exemple. Ces valeurs sont inventées, pour montrer la place de la future statistique. Ne les cite pas.'] : [],
      source: i.source,
      date: i.date,
    },
  };
}

/** Les vrais chiffres que nous avons déjà, puis ceux de `donnees/stats-communes.json`. */
function themes(donnees: Abidjan, chiffres: Chiffres, c: Commune): Theme[] {
  const [population, densite, pharmacies] = reelles(donnees, chiffres, c).map((graphique, i): Ligne => {
    if (graphique.forme.type !== 'barres') throw new Error('barres attendues');
    const { lignes } = graphique.forme;
    const place = lignes.findIndex((l) => l.nom === c.nom);
    return {
      id: ['habitants', 'densite', 'pharmacie'][i]!,
      nom: ['Habitants', 'Habitants par km² de terre', 'Habitants par pharmacie'][i]!,
      valeur: lignes[place]?.libelle ?? 'n.d.',
      detail: place < 0 ? null : `${rang(place + 1)} sur ${lignes.length}`,
      fictif: false,
      graphique,
    };
  });
  const dejaLa: Record<string, Ligne[]> = { population: [population!, densite!], sante: [pharmacies!] };
  return chiffres.themes.map((t) => {
    const dessin = t.dessin as Statistique['dessin'];
    return { id: t.id, nom: t.nom, dessin, lignes: [...(dejaLa[t.id] ?? []), ...t.indicateurs.map((i) => lireIndicateur(i, c, dessin, donnees.communes))] };
  });
}

function pieges({ quartiers }: Abidjan, c: Commune): PageCommune['pieges'] {
  const tous = quartiers.flatMap((q) => {
    const base = { cle: q.id, nom: q.nom, lien: `${cheminCommune(q.commune)}#${q.id}` };
    if (q.commune !== c.nom) return q.trompeur === c.nom ? [{ ...base, texte: `est ${aCommune(q.commune)}, malgré son nom.` }] : [];
    const ailleurs = [...new Set(q.homonymes.map((h) => h.commune))];
    return [
      ...(q.trompeur ? [{ ...base, cle: `${q.id}-nom`, texte: `est bien ${aCommune(c.nom)}, pas ${aCommune(q.trompeur)}.` }] : []),
      ...(ailleurs.length ? [{ ...base, texte: `existe aussi ${ailleurs.map((n) => (n === c.nom ? 'ailleurs dans la commune' : aCommune(n))).join(' et ')}.` }] : []),
      ...(q.desaccord ? [{ ...base, cle: `${q.id}-decret`, texte: `est ${aCommune(c.nom)} selon OpenStreetMap, ${aCommune(q.desaccord)} selon le décret de 1980.` }] : []),
    ];
  });
  // Deux lieux du même nom dans la commune : une seule ligne suffit.
  return tous.filter((p, i) => tous.findIndex((x) => x.nom === p.nom && x.texte === p.texte) === i);
}

export const FAMILLES_POINTS: typeof FAMILLES = [
  { id: 'pharmacies', nom: 'Pharmacies', exemple: 'Pharmacie, quartier', types: ['pharmacie'] },
  { id: 'banques', nom: 'Banques', exemple: 'Banque, quartier', types: ['banque'] },
  { id: 'supermarches', nom: 'Supermarchés', exemple: 'Enseigne, quartier', types: ['magasin'] },
];

function assembler(donnees: Abidjan, chiffres: Chiffres, points: readonly Service[], commune: Commune): PageCommune {
  const lieux = [...commune.services, ...points.filter((s) => s.commune === commune.nom)];
  const familles = [...FAMILLES, ...FAMILLES_POINTS].map((f) => ({ f, choix: lieux.filter((s) => f.types.includes(s.type)) }));
  return {
    commune,
    faits: faits(donnees, chiffres, commune),
    themes: themes(donnees, chiffres, commune),
    listes: [listeQuartiers(donnees.carte, commune.quartiers, commune), ...familles.map((x) => listeLieux(donnees.carte, x.f, x.choix, commune))],
    pieges: pieges(donnees, commune),
  };
}

const fiches = new Map<string, Promise<PageCommune | null>>();
/** La page d'une commune, d'après la fin de son adresse : « port-bouet ». null : elle n'existe pas. */
export function ouvrirCommune(adresse: string): Promise<PageCommune | null> {
  let page = fiches.get(adresse);
  if (!page) {
    page = Promise.all([ouvrirAbidjan(), lireChiffres(), ouvrirPoints()]).then(([donnees, chiffres, points]) => {
      const c = donnees.communes.find((x) => x.id === `commune-${adresse}`);
      return c ? assembler(donnees, chiffres, points, c) : null;
    });
    fiches.set(adresse, page);
  }
  return page;
}

/** Les chiffres propres à chaque commune, pour le catalogue. */
export async function chiffresDesCommunes(): Promise<{ commune: Commune; faits: Fait[] }[]> {
  const [donnees, chiffres] = await Promise.all([ouvrirAbidjan(), lireChiffres()]);
  // Un district sanitaire couvre parfois plusieurs communes : il serait compté plusieurs fois.
  return donnees.communes.map((commune) => ({ commune, faits: faits(donnees, chiffres, commune).filter((f) => f.id !== 'sante-privee') }));
}
