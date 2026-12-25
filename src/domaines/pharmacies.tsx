import { charger } from '../data/chargement';
import { SOL } from '../scene/dimensions';
import { Pharmacie } from '../scene/batiments/Pharmacie';
import { Manguier } from '../scene/decor/Arbres';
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

const REGISTRE = { source: 'AIRP, registre des officines privées', date: '2026-12-23' };
const GARDE = { source: 'Mairie de Cocody, tours de garde', date: '2026-12' };
const COULEURS: Record<string, Serie> = { Riviera: 1, 'Deux Plateaux': 2, Angré: 3, 'Akouédo-Abatta': 4, 'Cocody Centre': 5 };

async function construire(): Promise<Contenu> {
  const [{ pharmacies, territoires, villes }, { population }] = await Promise.all([charger('pharmacies'), charger('reperes')]);
  const interieurPop = population.pays - population.abidjan;
  const calcul = { source: `Calcul : ${population.source} ; ${REGISTRE.source}`, date: REGISTRE.date };

  const communes = territoires.filter((t) => t.type === 'Commune' && t.pharmacies).map((t) => ({ nom: t.nom, pharmacies: t.pharmacies!, population: t.population! }));
  communes.sort(decroissant((c) => c.pharmacies));
  const regions = territoires.filter((t) => t.type === 'Région').map((t) => ({ nom: t.nom, pharmacies: t.pharmacies ?? 0 }));
  regions.sort(decroissant((r) => r.pharmacies));
  const abidjan = somme(communes, (c) => c.pharmacies);
  const interieur = somme(regions, (r) => r.pharmacies);
  const total = abidjan + interieur;
  const [premiere, deuxieme] = [communes[0]!, communes[1]!];
  const acces = communes.map((c) => ({ nom: c.nom, habitants: c.population / c.pharmacies })).sort(decroissant((c) => c.habitants));
  const habitantsPour = (nom: string) => centaine(acces.find((c) => c.nom === nom)!.habitants);
  const petitesRegions = regions.filter((r) => r.pharmacies <= 10).length;
  const grandesRegions = regions.filter((r) => r.pharmacies > 30);
  const derniereRegion = regions.at(-1)!;
  const [v1, v2, v3] = [villes[0]!, villes[1]!, villes[2]!];

  const deGarde = pharmacies.filter((p) => p.quartier);
  const secteurs = compter(deGarde, (p) => p.quartier);
  const [s1, s2] = [secteurs[0]!, secteurs[1]!];
  const confirmees = pharmacies.filter((p) => p.fiabilite === 'B').length;

  // Les doublons possibles (D) fausseraient les comptes de noms.
  const noms = pharmacies.filter((p) => p.fiabilite !== 'D').map((p) => p.nom);
  const avec = (motif: RegExp) => noms.filter((n) => motif.test(n)).length;
  const frequents = compter(noms, (n) => n);
  const homonymes = frequents.filter(([, n]) => n === frequents[0]![1]);
  const plusLong = [...noms].sort(decroissant((n) => n.length))[0]!;
  const adresses = pharmacies.filter((p) => p.adresse);
  const plateau = communes.find((c) => c.nom === 'Plateau')!;

  return {
    chiffres: [
      { id: 'pharmacies', valeur: nombre(total), texte: 'pharmacies distinctes au registre national', ...REGISTRE },
      { id: 'part-abidjan', valeur: pourcent(abidjan / total), texte: 'des pharmacies sont à Abidjan', ...REGISTRE },
      { id: 'habitants-par-pharmacie', valeur: centaine(population.pays / total), texte: 'habitants par pharmacie en moyenne', ...calcul },
      { id: 'pharmacies-confirmees', valeur: nombre(confirmees), texte: 'pharmacies de Cocody confirmées par le tour de garde', ...GARDE },
    ],
    statistiques: [
      {
        id: 'pharmacies-et-population',
        dessin: 'p-croix',
        titre: `Abidjan réunit ${pourcent(abidjan / total)} des pharmacies pour ${pourcent(population.abidjan / population.pays)} de la population`,
        unite: "Part du District d'Abidjan et de l'intérieur du pays",
        forme: {
          type: 'camembert',
          cercles: [
            { titre: 'Pharmacies', parts: [{ nom: 'Abidjan', valeur: abidjan, serie: 1 }, { nom: 'Intérieur', valeur: interieur, serie: 2 }] },
            { titre: 'Population', parts: [{ nom: 'Abidjan', valeur: population.abidjan, serie: 1 }, { nom: 'Intérieur', valeur: interieurPop, serie: 2 }] },
          ],
        },
        lecture: [
          `On compte une pharmacie pour ${centaine(population.abidjan / abidjan)} habitants à Abidjan, contre une pour ${centaine(interieurPop / interieur)} à l'intérieur : près de ${nombre(interieurPop / interieur / (population.abidjan / abidjan), 1)} fois moins d'accès.`,
          "Les pharmacies semblent s'installer d'abord là où la clientèle peut payer. À l'intérieur, une partie des besoins passe par les dépôts de médicaments et les centres de santé publics, qui ne figurent pas ici.",
        ],
        limite: "population de 2021, registre consulté en décembre 2026. Le registre n'affiche pas de date de mise à jour.",
        ...calcul,
      },
      {
        id: 'pharmacies-par-commune',
        dessin: 'p-mortier',
        titre: `${premiere.nom} et ${deuxieme.nom} concentrent près de la moitié des pharmacies d'Abidjan`,
        unite: 'Nombre de pharmacies inscrites par commune',
        forme: { type: 'barres', lignes: communes.map((c) => ({ nom: c.nom, parts: [{ valeur: c.pharmacies, serie: 1 }], libelle: nombre(c.pharmacies) })) },
        lecture: [
          `Avec ${premiere.pharmacies} et ${deuxieme.pharmacies} pharmacies, ces deux communes pèsent ${pourcent((premiere.pharmacies + deuxieme.pharmacies) / abidjan)} du total du District.`,
          `${premiere.nom} arrive en tête alors que Yopougon a plus du double de ses habitants : le nombre de pharmacies ne suit pas seulement le nombre d'habitants.`,
        ],
        limite: "Attécoubé n'a aucune ligne à son nom dans le registre. Certaines de ses pharmacies, à Locodjoro ou Abobo-Doumé, y sont classées à Yopougon.",
        ...REGISTRE,
      },
      {
        id: 'habitants-par-commune',
        dessin: 'p-gens',
        titre: "Une pharmacie dessert presque quatre fois plus d'habitants à Abobo qu'à Cocody",
        unite: "Habitants par pharmacie : plus la barre est longue, plus l'accès est faible",
        forme: { type: 'barres', lignes: acces.map((c) => ({ nom: c.nom, parts: [{ valeur: c.habitants, serie: 1 }], libelle: centaine(c.habitants) })) },
        lecture: [
          `À Cocody, une pharmacie dessert environ ${habitantsPour('Cocody')} habitants. À Abobo, c'est ${habitantsPour('Abobo')}, et à Port-Bouët ${habitantsPour('Port-Bouët')}.`,
          'Abobo, Port-Bouët, Anyama et Songon paraissent donc les moins bien servies au regard de leur population. Ce sont les premières zones à étudier pour une nouvelle installation.',
          'Le Plateau est un cas à part : peu d\'habitants, mais beaucoup de travailleurs en journée.',
        ],
        limite: "population de 2021. Brofodoumé ne compte qu'une pharmacie, son chiffre est donc fragile.",
        ...calcul,
      },
      {
        id: 'pharmacies-par-region',
        dessin: 'p-camion',
        titre: `${petitesRegions} régions sur ${regions.length} ont dix pharmacies ou moins`,
        unite: 'Nombre de régions selon leur nombre de pharmacies, hors Abidjan',
        forme: { type: 'histogramme', valeurs: regions.map((r) => r.pharmacies), pas: 10, unite: 'pharmacies', quoi: 'régions', axe: 'Nombre de pharmacies dans la région' },
        lecture: [
          `Hors d'Abidjan, une région compte en moyenne ${nombre(interieur / regions.length)} pharmacies. Seules ${grandesRegions.length} régions dépassent la trentaine : ${grandesRegions.map((r) => r.nom).join(', ')}.`,
          `À l'autre bout, le ${derniereRegion.nom} n'en a qu'une. Dans ces régions, une seule fermeture peut priver tout un département d'accès proche aux médicaments.`,
        ],
        limite: 'le District de Yamoussoukro est compté ici comme une région.',
        ...REGISTRE,
      },
      {
        id: 'villes-interieur',
        dessin: 'p-flacon',
        titre: `${v1.nom} est la première ville hors d'Abidjan, avec ${v1.pharmacies} pharmacies`,
        unite: "Les douze villes les mieux dotées à l'intérieur du pays",
        forme: { type: 'barres', lignes: villes.map((v) => ({ nom: v.nom, parts: [{ valeur: v.pharmacies, serie: 2 }], libelle: nombre(v.pharmacies) })) },
        lecture: [
          `${v1.nom}, ${v2.nom} et ${v3.nom} regroupent ${pourcent((v1.pharmacies + v2.pharmacies + v3.pharmacies) / interieur)} des pharmacies de l'intérieur.`,
          `À elle seule, Cocody en compte ${nombre(premiere.pharmacies / v1.pharmacies)} fois plus que ${v1.nom}.`,
        ],
        ...REGISTRE,
      },
      {
        id: 'gardes-de-cocody',
        dessin: 'p-lune',
        titre: `La ${s1[0]} assure la plus grande part des gardes à Cocody`,
        unite: `Répartition par secteur des ${deGarde.length} pharmacies de garde de décembre 2026`,
        forme: { type: 'camembert', cercles: [{ titre: 'Pharmacies de garde', parts: secteurs.map(([nom, valeur]) => ({ nom, valeur, serie: COULEURS[nom] ?? 5 })) }] },
        lecture: [
          `${s1[0]} et ${s2[0]} fournissent ${pourcent((s1[1] + s2[1]) / deGarde.length)} des pharmacies de garde du mois.`,
          `Cocody Centre n'en a que ${secteurs.find(([nom]) => nom === 'Cocody Centre')?.[1] ?? 0}. Ce secteur est aussi le plus petit, l'écart ne traduit donc pas forcément un manque.`,
        ],
        limite: 'pharmacies de Cocody seulement, hors Bingerville. Le regroupement en secteurs est le nôtre.',
        ...GARDE,
      },
      {
        id: 'fiabilite',
        dessin: 'p-ordonnance',
        titre: `${confirmees} pharmacies sont confirmées par deux sources`,
        unite: "Pharmacies d'Abidjan par niveau de fiabilité",
        forme: barresFiabilite(pharmacies),
        lecture: [
          `À Cocody, ${confirmees} pharmacies apparaissent à la fois au registre officiel et au tour de garde de la mairie. C'est un bon signe pour la qualité du registre.`,
          "Les autres communes n'ont qu'une source. Leurs tours de garde permettront la même vérification.",
        ],
        source: `${REGISTRE.source} ; ${GARDE.source}`,
        date: REGISTRE.date,
      },
    ],
    petites: [
      { id: 'noms-de-saints', valeur: nombre(avec(/\b(st|ste|saint|sainte|saints)\b/i)), texte: "pharmacies d'Abidjan portent le nom d'un saint ou d'une sainte", ...REGISTRE },
      { id: 'nouvelles', valeur: nombre(avec(/\bnouvelle\b/i)), texte: "pharmacies d'Abidjan s'appellent « Nouvelle » quelque chose", ...REGISTRE },
      { id: 'grandes', valeur: nombre(avec(/^grande pharmacie/i)), texte: "pharmacies d'Abidjan se disent « Grande Pharmacie »", ...REGISTRE },
      { id: 'noms-frequents', valeur: `${frequents[0]![1]} fois`, texte: `C'est le record pour un même nom à Abidjan : ${homonymes.map(([n]) => n).join(', ')}`, ...REGISTRE },
      { id: 'nom-le-plus-long', valeur: `${plusLong.length} signes`, texte: `Le nom le plus long d'Abidjan : ${plusLong}`, ...REGISTRE },
      { id: 'plateau', valeur: nombre(plateau.population / plateau.pharmacies), texte: "habitants par pharmacie au Plateau, la commune la mieux servie", ...calcul },
      { id: 'folon', valeur: nombre(derniereRegion.pharmacies), texte: `seule pharmacie dans tout le ${derniereRegion.nom}`, ...REGISTRE },
      { id: 'repere-carrefour', valeur: `${adresses.filter((p) => /carrefour|rond/i.test(p.adresse!)).length} sur ${adresses.length}`, texte: 'adresses de pharmacie se repèrent à un carrefour ou un rond-point', ...GARDE },
    ],
    listes: [
      {
        id: 'pharmacies-abidjan',
        nom: "Pharmacies d'Abidjan",
        exemple: 'Nom, commune, repère',
        fichier: 'pharmacies-abidjan',
        lignes: enregistrements(pharmacies),
        recherche: ['nom', 'commune', 'quartier', 'adresse'],
        filtres: [{ nom: 'Commune', champ: 'commune' }, { nom: 'Secteur de Cocody', champ: 'quartier' }, { nom: 'Fiabilité', champ: 'fiabilite' }],
        colonnes: [
          { nom: 'Pharmacie', cellule: champ('nom') },
          { nom: 'Commune', cellule: champ('commune', 'quartier') },
          { nom: 'Adresse ou repère', cellule: champ('adresse', 'note', 'À collecter') },
          { nom: 'Téléphone', cellule: champTelephone },
          ...COLONNES_FICHE,
        ],
      },
      {
        id: 'territoires',
        nom: 'Communes et régions',
        exemple: 'Commune ou région',
        fichier: 'pharmacies-par-territoire',
        lignes: enregistrements(territoires),
        recherche: ['nom', 'type'],
        filtres: [{ nom: 'Type', champ: 'type' }],
        colonnes: [
          { nom: 'Territoire', cellule: champ('nom', 'note') },
          { nom: 'Type', cellule: champ('type') },
          { nom: 'Pharmacies', cellule: champNombre('pharmacies') },
          { nom: 'Population 2021', cellule: champNombre('population') },
          {
            nom: 'Habitants par pharmacie',
            cellule: (o) => ({ texte: o.population && o.pharmacies ? centaine((o.population as number) / (o.pharmacies as number)) : 'n.d.', nombre: true }),
          },
        ],
      },
    ],
  };
}

const definition: Definition = {
  question: 'Qui a une pharmacie près de chez soi\u00a0?',
  accroche: "Le registre officiel de tout le pays, et la liste des pharmacies d'Abidjan.",
  illustration: (
    <>
      <Manguier x={64} />
      <Pharmacie x={110} />
      <Habitant x={92} y={SOL + 24} qui={{ type: 'vieille', immobile: true }} />
      <Habitant x={330} y={SOL + 22} versLaGauche qui={{ type: 'femme', pagne: '#2563b8', motif: '#ffffff', foulard: '#e4572e', bebe: true, immobile: true }} />
      <Habitant x={376} y={SOL + 26} versLaGauche qui={{ type: 'enfant', fille: true, immobile: true }} />
      <Habitant x={418} y={SOL + 20} versLaGauche qui={{ type: 'homme', chemise: '#e4572e', pantalon: '#20384a', immobile: true }} />
    </>
  ),
  construire,
  methode: [
    'Liste établie le 23 décembre 2026 depuis des sources publiques, sans contrôle sur place. Pour savoir quelle pharmacie est de garde, consulte toujours le tour de garde à jour ou appelle avant de te déplacer.',
    "Le registre affiche 1\u00a0218 lignes. Six répètent le même nom dans la même ville, nous en gardons donc 1\u00a0212. L'union des pharmaciens privés parlait d'environ 1\u00a0400 officines en octobre 2025 : le registre en ligne est peut-être incomplet.",
    'Les noms des pharmaciens titulaires figurent au registre. Nous ne les reprenons pas, car ce sont des données personnelles.',
    "Projet indépendant, sans lien avec l'AIRP, la mairie de Cocody ou les pharmacies citées.",
  ],
  sources: [
    { nom: 'Autorité ivoirienne de régulation pharmaceutique (AIRP)', adresse: 'https://www.airp.ci/datapharma/liste-des-etablissements/officines-privees-de-pharmacie', quoi: 'registre des officines privées' },
    { nom: 'Mairie de Cocody', adresse: 'https://mairiecocody.com/pharmgard.php', quoi: 'tours de garde de décembre 2026' },
    { nom: 'Recensement 2021 (RGPH), repris par City Population', adresse: 'https://www.citypopulation.de/en/ivorycoast/abidjancity/', quoi: 'population par commune' },
    { nom: 'Agence ivoirienne de presse', adresse: 'https://www.aip.ci/cote-divoire-aip-les-pharmaciens-renforcent-leurs-capacites-sur-la-gestion-des-stocks-dans-les-officines-privees-a-abidjan/', quoi: 'estimation de 1\u00a0400 officines' },
  ],
};

export default definition;
