import { charger } from '../data/chargement';
import { SOL } from '../scene/dimensions';
import { Etal } from '../scene/batiments/Etal';
import { Supermarche } from '../scene/batiments/Supermarche';
import { Habitant } from '../scene/habitants/Habitant';
import {
  COLONNES_FICHE,
  barresFiabilite,
  centaine,
  champ,
  champNombre,
  champTelephone,
  compter,
  decroissant,
  enregistrements,
  nombre,
  pourcent,
  somme,
} from './outils';
import type { Contenu, Definition, Serie } from './types';

const GROUPES = { source: 'Sites des groupes et Le Nouvelliste Maroc (réseau CDCI)', date: '2026-12-23' };
const LISTE = { source: 'Sites des enseignes, MTN, SIVOP et annuaires', date: '2026-12-23' };
const COULEURS: Record<string, Serie> = { CDCI: 1, Prosuma: 2, Auchan: 3, 'Carrefour (CFAO)': 4 };

async function construire(): Promise<Contenu> {
  const [{ magasins, enseignes }, { population }] = await Promise.all([charger('supermarches'), charger('reperes')]);
  const calcul = { source: `Calcul : ${population.source} ; ${LISTE.source}`, date: LISTE.date };

  const total = somme(enseignes, (e) => e.magasins);
  const reseau = (groupe: string) => somme(enseignes.filter((e) => e.groupe === groupe), (e) => e.magasins);
  const enseigne = (nom: string) => enseignes.find((e) => e.enseigne === nom)!.magasins;
  const groupes = Object.keys(COULEURS).map((nom) => ({ nom, magasins: reseau(nom) })).sort(decroissant((g) => g.magasins));
  const deuxPremiers = groupes[0]!.magasins + groupes[1]!.magasins;
  const grandes = enseignes.filter((e) => e.magasins > 40).sort(decroissant((e) => e.magasins));
  const uniques = enseignes.filter((e) => e.magasins === 1);
  const gros = enseigne('CDCI Demi-Gros') + enseigne('CDCI Gros');

  const abidjan = magasins.filter((m) => m.zone === 'Abidjan');
  const interieur = magasins.filter((m) => m.zone === 'Intérieur');
  const communes = compter(abidjan, (m) => m.ville);
  const [c1, c2] = [communes[0]!, communes[1]!];
  // Le Plateau fausserait la comparaison : presque personne n'y habite.
  const acces = communes
    .filter(([nom]) => population.communes[nom] && nom !== 'Plateau' && nom !== 'Anyama')
    .map(([nom, n]) => ({ nom, habitants: population.communes[nom]! / n }))
    .sort(decroissant((c) => c.habitants));
  const marcory = acces.find((c) => c.nom === 'Marcory')!;
  const [a1, a2] = [acces[0]!, acces[1]!];
  const villes = compter(interieur, (m) => m.ville);
  const zones = ['Prosuma', 'CDCI', 'Auchan', 'Carrefour (CFAO)', 'Autres'].map((nom) => ({
    nom,
    abidjan: abidjan.filter((m) => m.groupe === nom).length,
    interieur: interieur.filter((m) => m.groupe === nom).length,
  }));
  const parFiabilite = (k: string) => magasins.filter((m) => m.fiabilite === k).length;

  return {
    chiffres: [
      { id: 'magasins', valeur: nombre(total), texte: 'magasins annoncés par les quatre grands groupes', ...GROUPES },
      { id: 'deux-groupes', valeur: pourcent(deuxPremiers / total), texte: 'appartiennent à CDCI ou à Prosuma', ...GROUPES },
      { id: 'magasins-localises', valeur: nombre(magasins.length), texte: 'magasins localisés dans notre liste', ...LISTE },
      { id: 'magasins-cocody', valeur: nombre(c1[1]), texte: `magasins localisés à ${c1[0]}`, ...LISTE },
    ],
    statistiques: [
      {
        id: 'magasins-par-groupe',
        dessin: 's-caddie',
        titre: `Deux groupes tiennent ${pourcent(deuxPremiers / total)} des magasins`,
        unite: 'Part de chaque groupe dans le total annoncé, tous formats alimentaires',
        forme: { type: 'camembert', cercles: [{ titre: 'Magasins par groupe', parts: groupes.map((g) => ({ nom: g.nom, valeur: g.magasins, serie: COULEURS[g.nom]! })) }] },
        lecture: [
          'CDCI et Prosuma sont au coude à coude en nombre de magasins. Auchan et Carrefour, arrivés plus tard, restent loin derrière.',
          "Le nombre ne dit pas tout : un hypermarché Carrefour vend bien plus qu'une petite boutique King Cash. Pour comparer les poids économiques, il faudrait les surfaces ou les chiffres d'affaires.",
        ],
        limite: 'Prosuma est compté sans ses caves, boulangeries et boutiques non alimentaires. CDCI inclut ses magasins de gros. Les dates diffèrent selon les groupes.',
        ...GROUPES,
      },
      {
        id: 'taille-des-enseignes',
        dessin: 's-etiquette',
        titre: `${enseignes.filter((e) => e.magasins <= 10).length} enseignes sur ${enseignes.length} ont dix magasins ou moins`,
        unite: "Nombre d'enseignes selon la taille de leur réseau",
        forme: { type: 'histogramme', valeurs: enseignes.map((e) => e.magasins), pas: 10, unite: 'magasins', quoi: 'enseignes', axe: "Nombre de magasins de l'enseigne" },
        lecture: [
          `Le marché compte beaucoup d'enseignes, mais peu de vrais réseaux. ${grandes.map((e) => `${e.enseigne} (${e.magasins})`).join(', ')} dépassent les quarante magasins.`,
          "Ces trois enseignes ont un point commun : elles visent les petits budgets ou les revendeurs. C'est ce modèle, plus que l'hypermarché, qui s'est déployé en Côte d'Ivoire.",
        ],
        ...GROUPES,
      },
      {
        id: 'reseau-prosuma',
        dessin: 's-panier',
        titre: `Bonprix fait ${pourcent(enseigne('Bonprix') / reseau('Prosuma'))} du réseau alimentaire de Prosuma`,
        unite: 'Magasins alimentaires de Prosuma par enseigne',
        forme: { type: 'barres', lignes: enseignes.filter((e) => e.groupe === 'Prosuma').map((e) => ({ nom: e.enseigne, parts: [{ valeur: e.magasins, serie: 2 }], libelle: nombre(e.magasins) })) },
        lecture: [
          "Prosuma couvre toute l'échelle des prix : Bonprix et Miniprix pour les petits budgets, Casino, U et Hyper Hayat pour les clientèles plus aisées.",
          'Ses hypermarchés sont les plus visibles, mais ce sont ses magasins à bas prix qui font le nombre.',
        ],
        limite: "chiffres du site du groupe, sans date. Prosuma annonce aujourd'hui 200 points de vente, tous formats confondus.",
        source: 'Site du groupe Prosuma',
        date: null,
      },
      {
        id: 'reseau-cdci',
        dessin: 's-carton',
        titre: 'Plus de la moitié des magasins CDCI vendent en gros ou en demi-gros',
        unite: 'Réseau CDCI par format',
        forme: {
          type: 'camembert',
          cercles: [{ titre: 'Magasins CDCI', parts: (['King Cash', 'CDCI Demi-Gros', 'CDCI Gros'] as const).map((nom, i) => ({ nom, valeur: enseigne(nom), serie: (i + 1) as Serie })) }],
        },
        lecture: [
          `${pourcent(gros / reseau('CDCI'))} des magasins du groupe servent d'abord les commerçants et les revendeurs.`,
          'Boutiquiers et tabliers de quartier sont donc autant des clients que des concurrents de la grande distribution.',
        ],
        source: 'Le Nouvelliste Maroc',
        date: '2025',
      },
      {
        id: 'magasins-par-commune',
        dessin: 's-magasin',
        titre: `${c1[0]} et ${c2[0]} concentrent ${pourcent((c1[1] + c2[1]) / abidjan.length)} des magasins localisés à Abidjan`,
        unite: `Répartition des ${abidjan.length} magasins localisés dans le District`,
        forme: { type: 'barres', lignes: communes.map(([nom, n]) => ({ nom, parts: [{ valeur: n, serie: 1 }], libelle: nombre(n) })) },
        lecture: [
          `${c1[0]} arrive en tête avec ${c1[1]} magasins, devant ${c2[0]} (${c2[1]}). La moitié de l'offre tient dans deux communes, comme pour les pharmacies.`,
          "Attécoubé, Songon et Brofodoumé n'apparaissent pas : aucune de nos sources n'y signale de magasin.",
        ],
        limite: 'notre liste ne couvre pas tous les magasins. Beaucoup de Bonprix et de Miniprix manquent.',
        ...LISTE,
      },
      {
        id: 'habitants-par-magasin',
        dessin: 's-sac',
        titre: `Un magasin pour ${centaine(marcory.habitants)} habitants à Marcory, un pour ${centaine(a1.habitants)} à ${a1.nom}`,
        unite: "Habitants par magasin localisé : plus la barre est longue, plus l'offre est rare",
        forme: { type: 'barres', lignes: acces.map((c) => ({ nom: c.nom, parts: [{ valeur: c.habitants, serie: 1 }], libelle: centaine(c.habitants) })) },
        lecture: [
          'Marcory et Cocody sont les communes les mieux servies. Elles réunissent des quartiers aisés et les principaux centres commerciaux.',
          `${a1.nom} et ${a2.nom} sont les plus en retrait. Pour une enseigne à petits prix, ce sont des zones à étudier en priorité.`,
        ],
        limite: "population de 2021, liste de magasins incomplète. Le Plateau est exclu, car il compte peu d'habitants, et Anyama n'a qu'un magasin relevé. L'ordre entre communes est plus fiable que les valeurs.",
        ...calcul,
      },
      {
        id: 'abidjan-et-interieur',
        dessin: 's-route',
        titre: `${interieur.length} magasins localisés à l'intérieur, dont ${zones[0]!.interieur} de Prosuma`,
        unite: 'Magasins localisés par groupe, à Abidjan et dans le reste du pays',
        forme: {
          type: 'barres',
          legende: [{ nom: 'Abidjan', serie: 1 }, { nom: 'Intérieur', serie: 2 }],
          lignes: zones.map((z) => ({
            nom: z.nom,
            parts: [{ valeur: z.abidjan, serie: 1 }, { valeur: z.interieur, serie: 2 }],
            libelle: nombre(z.abidjan + z.interieur),
            detail: `${z.nom} : ${z.abidjan} à Abidjan, ${z.interieur} à l'intérieur`,
          })),
        },
        lecture: [
          `${villes[0]![0]} est la ville de l'intérieur la mieux représentée, avec ${villes[0]![1]} magasins localisés.`,
          "Aucun Carrefour ni Supeco n'apparaît hors d'Abidjan dans nos sources. Prosuma et CDCI gardent donc une avance nette dans les villes secondaires.",
        ],
        limite: "CDCI annonce une présence dans plus de 40 villes. Nos sources n'en montrent que quelques-unes, son poids à l'intérieur est donc très sous-estimé.",
        ...LISTE,
      },
      {
        id: 'fiabilite',
        dessin: 's-ticket',
        titre: `${pourcent(parFiabilite('D') / magasins.length)} de la liste repose sur une source ancienne`,
        unite: 'Magasins par niveau de fiabilité',
        forme: barresFiabilite(magasins),
        lecture: [
          `${parFiabilite('B')} magasins sont confirmés par deux sources. ${parFiabilite('D')} viennent d'une liste antérieure à 2021 : certains ont pu fermer ou changer d'enseigne.`,
          "C'est le domaine le plus mouvant étudié jusqu'ici. Une vérification par téléphone ou sur place y est plus utile qu'ailleurs.",
        ],
        ...LISTE,
      },
    ],
    petites: [
      { id: 'deux-enseignes', valeur: pourcent((grandes[0]!.magasins + grandes[1]!.magasins) / total), texte: `des magasins portent l'une de ces deux enseignes : ${grandes[0]!.enseigne} ou ${grandes[1]!.enseigne}`, ...GROUPES },
      { id: 'enseignes-uniques', valeur: nombre(uniques.length), texte: `enseignes n'ont qu'un seul magasin : ${uniques.map((e) => e.enseigne).join(', ')}`, ...GROUPES },
      { id: 'villes-un-magasin', valeur: nombre(villes.filter(([, n]) => n === 1).length), texte: "villes de l'intérieur n'ont qu'un magasin dans notre liste", ...LISTE },
      { id: 'villes-interieur', valeur: nombre(villes.length), texte: "villes de l'intérieur ont au moins un magasin localisé", ...LISTE },
      { id: 'telephones', valeur: `${magasins.filter((m) => m.telephone).length} sur ${magasins.length}`, texte: 'magasins ont un numéro de téléphone connu. Si tu en as un, ajoute-le', ...LISTE },
    ],
    listes: [
      {
        id: 'magasins',
        nom: 'Magasins',
        exemple: 'Enseigne, quartier, ville',
        fichier: 'supermarches-cote-ivoire',
        lignes: enregistrements(magasins),
        recherche: ['enseigne', 'magasin', 'groupe', 'ville', 'adresse'],
        filtres: [{ nom: 'Groupe', champ: 'groupe' }, { nom: 'Commune ou ville', champ: 'ville' }, { nom: 'Fiabilité', champ: 'fiabilite' }],
        colonnes: [
          { nom: 'Magasin', cellule: (o) => ({ texte: `${o.enseigne} ${o.magasin}` }) },
          { nom: 'Groupe', cellule: champ('groupe') },
          { nom: 'Commune ou ville', cellule: champ('ville', undefined, 'À confirmer') },
          { nom: 'Adresse ou repère', cellule: champ('adresse', 'note', 'À collecter') },
          { nom: 'Téléphone', cellule: champTelephone },
          ...COLONNES_FICHE,
        ],
      },
      {
        id: 'enseignes',
        nom: 'Groupes et enseignes',
        exemple: 'Enseigne ou groupe',
        fichier: 'enseignes-cote-ivoire',
        lignes: enregistrements(enseignes),
        recherche: ['enseigne', 'groupe'],
        filtres: [{ nom: 'Groupe', champ: 'groupe' }],
        colonnes: [
          { nom: 'Enseigne', cellule: champ('enseigne') },
          { nom: 'Groupe', cellule: champ('groupe') },
          { nom: 'Magasins annoncés', cellule: champNombre('magasins') },
          { nom: 'Date du chiffre', cellule: champ('date') },
        ],
      },
    ],
  };
}

const definition: Definition = {
  question: 'Qui remplit nos paniers\u00a0?',
  accroche: 'Les grands groupes de distribution, leurs enseignes et leurs magasins.',
  illustration: (
    <>
      <Supermarche x={30} />
      <Etal x={340} />
      <Habitant x={284} y={SOL + 24} versLaGauche qui={{ type: 'homme', chemise: '#1d7a4c', pantalon: '#3a4349', immobile: true }} />
      <Habitant x={322} y={SOL + 28} qui={{ type: 'femme', pagne: '#f5b32a', motif: '#b8350f', foulard: '#b8350f', charge: true, immobile: true }} />
      <Habitant x={452} y={SOL + 22} versLaGauche qui={{ type: 'enfant', immobile: true }} />
    </>
  ),
  construire,
  methode: [
    "Liste établie le 23 décembre 2026 depuis des sources publiques, sans contrôle sur place. Elle porte sur les magasins alimentaires de Prosuma, CDCI, Auchan, Carrefour et de quelques enseignes indépendantes. Les supérettes de quartier et les marchés n'y sont pas.",
    "Il n'existe pas, à notre connaissance, de registre officiel des supermarchés. Une partie de la liste vient d'un distributeur qui publie encore des numéros de téléphone d'avant 2021 : ces lignes sont classées D si aucune autre source ne les confirme, et leurs numéros ne sont pas repris.",
    'Projet indépendant, sans lien avec les enseignes citées.',
  ],
  sources: [
    { nom: "Carrefour Côte d'Ivoire", adresse: 'https://carrefour.ci/nos-magasins/', quoi: 'magasins' },
    { nom: 'Supeco', adresse: 'https://supeco.net/nos-implantations/', quoi: 'magasins' },
    { nom: 'Auchan Retail', adresse: 'https://www.auchan-retail.com/fr/location/auchan-retail-cote-divoire/', quoi: 'magasins' },
    { nom: 'Groupe Prosuma', adresse: 'https://groupeprosuma.com/en/presentation/an-important-feature-of-signs/', quoi: 'nombre de magasins par enseigne' },
    { nom: 'Le Nouvelliste Maroc', adresse: 'https://www.lenouvelliste.ma/cdci-la-tete-de-pont-africaine-de-retail-holding/', quoi: 'réseau CDCI à fin 2025' },
    { nom: "MTN Côte d'Ivoire", adresse: 'https://www.mtn.ci/liste-des-marchands-momo/', quoi: 'commerces acceptant MoMo, dont les magasins CDCI' },
    { nom: 'SIVOP', adresse: 'https://sivop.com/points-de-vente', quoi: 'points de vente, liste antérieure à 2021' },
    { nom: 'Go Africa Online', adresse: 'https://www.goafricaonline.com/ci/annuaire/supermarches', quoi: 'annuaire' },
    { nom: 'Abidjan.tel', adresse: 'https://abidjan.tel/listing/groupe-prosuma/', quoi: 'annuaire' },
    { nom: 'Recensement 2021 (RGPH), repris par City Population', adresse: 'https://www.citypopulation.de/en/ivorycoast/abidjancity/', quoi: 'population par commune' },
  ],
};

export default definition;
