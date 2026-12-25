import { charger } from '../data/chargement';
import { SOL } from '../scene/dimensions';
import { CentreSante } from '../scene/batiments/CentreSante';
import { Palmier } from '../scene/decor/Arbres';
import { Habitant } from '../scene/habitants/Habitant';
import { COLONNES_FICHE, barresFiabilite, centaine, champ, champNombre, compter, decroissant, enregistrements, nombre, pourcent, somme } from './outils';
import type { Contenu, Definition } from './types';

const PORTAIL = { source: "Portail de l'économie ivoirienne, santé publique", date: '2024' };
const AUTORISES = { source: 'Ministère de la Santé (DEPPS), établissements privés autorisés', date: '2026-06' };
const LISTE = { source: 'Ministère de la Santé (DEPPS) et Wikipédia', date: '2026-12-23' };

async function construire(): Promise<Contenu> {
  const [{ etablissements, territoires, annees }, { population, sante_privee: privee }] = await Promise.all([charger('sante'), charger('reperes')]);
  const PRIVE = { source: privee.source, date: privee.date };
  const [debut, fin] = [annees[0]!, annees.at(-1)!];
  const nouveaux = fin.centres! - debut.centres!;
  const duree = Number(fin.annee) - Number(debut.annee);

  const districts = territoires.filter((t) => t.type === 'District sanitaire');
  const regions = territoires.filter((t) => t.type === 'Région sanitaire').sort(decroissant((t) => t.etablissements_prives));
  const abidjan = somme(districts, (t) => t.etablissements_prives);
  const interieur = somme(regions, (t) => t.etablissements_prives);
  const [r1, r2, derniere] = [regions[0]!, regions[1]!, regions.at(-1)!];
  const acces = districts.filter((t) => t.population).map((t) => ({ nom: t.nom, habitants: t.population! / t.etablissements_prives })).sort(decroissant((t) => t.habitants));
  const [a1, a2, mieux] = [acces[0]!, acces[1]!, acces.at(-1)!];

  const cliniques = etablissements.filter((e) => e.type === 'Clinique ou hôpital privé' && e.zone === 'Abidjan');
  const communes = compter(cliniques, (e) => e.ville);
  const [c1, c2, c3] = [communes[0]!, communes[1]!, communes[2]!];
  const confirmes = etablissements.filter((e) => e.fiabilite === 'B').length;

  const { tous, medicaux } = privee.enregistrement;
  const specialistes = privee.personnel.find((p) => p.nom === 'Spécialistes')!;
  const dentistes = privee.personnel.find((p) => p.nom === 'Dentistes')!;
  const diagnostic = privee.nature.find((n) => n.nom === 'Diagnostic')!.nombre;
  const prives = somme(privee.nature, (n) => n.nombre);

  return {
    chiffres: [
      { id: 'centres-publics', valeur: nombre(fin.centres!), texte: `centres de santé publics en ${fin.annee}`, ...PORTAIL },
      { id: 'hopitaux-publics', valeur: nombre(fin.hopitaux_generaux + fin.chr + fin.chu), texte: 'hôpitaux publics : généraux, régionaux et CHU', ...PORTAIL },
      { id: 'etablissements-prives', valeur: nombre(abidjan + interieur), texte: `établissements privés cartographiés en ${privee.date}`, ...PRIVE },
      { id: 'proximite', valeur: pourcent(fin.proximite / 100), texte: "de la population à moins de 5\u00a0km d'un centre", ...PORTAIL },
    ],
    statistiques: [
      {
        id: 'centres-par-annee',
        dessin: 'h-batiment',
        titre: `Les centres de santé publics ont augmenté de ${pourcent(fin.centres! / debut.centres! - 1)} en neuf ans`,
        unite: `Établissements publics de premier contact, ${debut.annee} à ${fin.annee}`,
        forme: { type: 'colonnes', points: annees.map((a) => ({ nom: a.annee, valeur: a.centres })) },
        lecture: [
          `Le pays est passé de ${nombre(debut.centres!)} centres de premier contact en ${debut.annee} à ${nombre(fin.centres!)} en ${fin.annee}. L'essentiel de la hausse date d'après 2020.`,
          `Les hôpitaux progressent moins vite : ${debut.hopitaux_generaux} hôpitaux généraux en ${debut.annee}, ${fin.hopitaux_generaux} en ${fin.annee}. L'effort a donc surtout porté sur les soins de proximité.`,
        ],
        limite: "le chiffre de 2018 n'est pas publié. Un centre ouvert ne dit rien de son personnel ni de son équipement.",
        ...PORTAIL,
      },
      {
        id: 'proximite-par-annee',
        dessin: 'h-maison',
        titre: `${pourcent(fin.proximite / 100)} des habitants vivent à moins de 5\u00a0km d'un centre`,
        unite: "Part de la population à moins de 5\u00a0km d'un établissement de santé, en %",
        forme: { type: 'colonnes', max: 100, unite: '%', points: annees.map((a) => ({ nom: a.annee, valeur: a.proximite })) },
        lecture: [
          `La part était de ${pourcent(debut.proximite / 100)} en ${debut.annee}. Elle a peu bougé jusqu'en 2022, puis a gagné neuf points en 2023.`,
          "Il reste près d'un habitant sur cinq loin de tout centre. Ce sont probablement surtout des zones rurales.",
        ],
        limite: "un saut aussi net sur une seule année peut aussi venir d'un changement de méthode de calcul.",
        ...PORTAIL,
      },
      {
        id: 'prive-et-population',
        dessin: 'h-ambulance',
        titre: 'Plus de la moitié de la santé privée est à Abidjan',
        unite: `Établissements privés cartographiés en ${privee.date} et population`,
        forme: {
          type: 'camembert',
          cercles: [
            { titre: 'Santé privée', parts: [{ nom: 'Abidjan', valeur: abidjan, serie: 1 }, { nom: 'Intérieur', valeur: interieur, serie: 2 }] },
            { titre: 'Population', parts: [{ nom: 'Abidjan', valeur: population.abidjan, serie: 1 }, { nom: 'Intérieur', valeur: population.pays - population.abidjan, serie: 2 }] },
          ],
        },
        lecture: [
          `Abidjan réunit ${pourcent(abidjan / (abidjan + interieur))} des établissements privés pour ${pourcent(population.abidjan / population.pays)} de la population.`,
          "Le privé suit la clientèle qui peut payer. À l'intérieur du pays, le réseau public porte donc l'essentiel de l'offre de soins.",
        ],
        limite: 'ces établissements comprennent aussi les pharmacies, les infirmeries, les opticiens et les tradipraticiens.',
        source: `${PRIVE.source} ; ${population.source}`,
        date: PRIVE.date,
      },
      {
        id: 'nature-du-prive',
        dessin: 'h-soins',
        titre: 'La santé privée, ce sont surtout des soins paramédicaux',
        unite: 'Établissements privés par nature',
        forme: {
          type: 'barres',
          lignes: privee.nature.map((n) => ({ nom: n.nom, parts: [{ valeur: n.nombre, serie: 1 }], libelle: nombre(n.nombre), detail: `${n.nom} : ${nombre(n.nombre)} (${pourcent(n.nombre / prives)})` })),
        },
        lecture: [
          "Infirmeries, opticiens et autres paramédicaux forment près de quatre établissements sur dix. Les cliniques, centres et cabinets médicaux en font moins d'un sur cinq.",
          `Les centres de diagnostic sont très rares : ${diagnostic} pour tout le pays. Imagerie et analyses restent un maillon faible, ou se font à l'intérieur des cliniques.`,
        ],
        limite: '448 pharmacies seulement ont été cartographiées, alors que le registre en compte 1\u00a0212. Le recensement est donc incomplet.',
        ...PRIVE,
      },
      {
        id: 'enregistrement',
        dessin: 'h-certificat',
        titre: 'Plus de la moitié des établissements privés ne sont pas enregistrés',
        unite: 'Enregistrement auprès du ministère de la Santé',
        forme: {
          type: 'camembert',
          cercles: [
            { titre: 'Tous', parts: [{ nom: 'Enregistrés', valeur: tous.oui, serie: 1 }, { nom: 'Non enregistrés', valeur: tous.non, serie: 2 }] },
            { titre: 'Médicaux', parts: [{ nom: 'Enregistrés', valeur: medicaux.oui, serie: 1 }, { nom: 'Non enregistrés', valeur: medicaux.non, serie: 2 }] },
          ],
        },
        lecture: [
          "Les établissements médicaux font mieux que la moyenne : deux sur trois sont enregistrés. Mais un tiers ne l'est pas.",
          'Avant de te faire soigner, vérifier que la clinique figure sur la liste officielle est un premier réflexe utile.',
        ],
        limite: "situation de 2023. Le ministère a publié depuis plusieurs listes d'établissements autorisés. Ne pas être enregistré ne prouve pas que les soins sont mauvais.",
        ...PRIVE,
      },
      {
        id: 'personnel',
        dessin: 'h-medecin',
        titre: 'En clinique, près de trois spécialistes sur quatre sont à temps partiel',
        unite: 'Personnel des cliniques privées',
        forme: {
          type: 'barres',
          legende: [{ nom: 'Temps plein', serie: 1 }, { nom: 'Temps partiel', serie: 2 }],
          lignes: privee.personnel.map((p) => ({
            nom: p.nom,
            parts: [{ valeur: p.temps_plein, serie: 1 }, { valeur: p.temps_partiel, serie: 2 }],
            libelle: nombre(p.temps_plein + p.temps_partiel),
            detail: `${p.nom} : ${nombre(p.temps_plein)} à temps plein, ${nombre(p.temps_partiel)} à temps partiel`,
          })),
        },
        lecture: [
          `Sur ${nombre(specialistes.temps_plein + specialistes.temps_partiel)} spécialistes, ${specialistes.temps_plein} seulement travaillent à temps plein. Beaucoup exercent sans doute aussi à l'hôpital public ou dans plusieurs cliniques.`,
          'Une même personne peut donc être comptée plusieurs fois : le nombre réel de spécialistes est plus faible.',
        ],
        ...PRIVE,
      },
      {
        id: 'habitants-par-etablissement',
        dessin: 'h-coeur',
        titre: `${a1.nom} est le secteur d'Abidjan le moins pourvu en santé privée`,
        unite: "Habitants par établissement privé : plus la barre est longue, plus l'offre est rare",
        forme: { type: 'barres', lignes: acces.map((t) => ({ nom: t.nom, parts: [{ valeur: t.habitants, serie: 1 }], libelle: centaine(t.habitants) })) },
        lecture: [
          `${a1.nom} et ${a2.nom} ferment la marche, avec plus de 5\u00a0000 habitants par établissement. À l'autre bout, ${mieux.nom} : plus de deux fois mieux doté.`,
          'Abobo et Yopougon, mal placées pour les pharmacies et les supermarchés, le sont moins ici : les petites infirmeries y sont nombreuses.',
        ],
        limite: "Anyama n'est pas affichée, car son district sanitaire ne correspond pas exactement à la commune. Population de 2021, établissements de 2023.",
        source: `Calcul : ${population.source} ; ${PRIVE.source}`,
        date: PRIVE.date,
      },
      {
        id: 'prive-par-region',
        dessin: 'h-lit',
        titre: `${regions.filter((r) => r.etablissements_prives <= 40).length} régions sur ${regions.length} ont quarante établissements privés ou moins`,
        unite: "Nombre de régions selon leur nombre d'établissements privés, hors Abidjan",
        forme: { type: 'histogramme', valeurs: regions.map((r) => r.etablissements_prives), pas: 20, unite: 'établissements', quoi: 'régions', axe: "Nombre d'établissements privés dans la région" },
        lecture: [
          `${r1.nom} (${r1.etablissements_prives}) et ${r2.nom} (${r2.etablissements_prives}) se détachent, grâce à Bouaké et Daloa.`,
          `À l'opposé, le ${derniere.nom} n'en a que ${derniere.etablissements_prives}. Ce sont les mêmes régions qui manquent de pharmacies : les faiblesses s'additionnent.`,
        ],
        ...PRIVE,
      },
      {
        id: 'cliniques-par-commune',
        dessin: 'h-steto',
        titre: `${c1[0]} accueille ${c1[1]} des ${cliniques.length} cliniques autorisées d'Abidjan`,
        unite: 'Cliniques, polycliniques et hôpitaux privés autorisés, juin 2026',
        forme: { type: 'barres', lignes: communes.map(([nom, n]) => ({ nom, parts: [{ valeur: n, serie: 1 }], libelle: nombre(n) })) },
        lecture: [
          `${c1[0]} réunit ${pourcent(c1[1] / cliniques.length)} des cliniques autorisées du District pour ${pourcent(population.communes[c1[0]]! / population.abidjan)} de sa population. ${c2[0]} et ${c3[0]} suivent.`,
          "C'est la concentration la plus forte de tous les domaines étudiés. Plus le service est coûteux, plus il se rapproche des quartiers aisés.",
        ],
        limite: "la liste comprend seulement les établissements classés « clinique » ou « polyclinique ». Les centres médicaux, plus d'une centaine, n'y sont pas encore.",
        ...AUTORISES,
      },
      {
        id: 'fiabilite',
        dessin: 'h-dossier',
        titre: `${confirmes} établissements sont confirmés par deux sources`,
        unite: 'Hôpitaux et cliniques de notre liste, par niveau de fiabilité',
        forme: barresFiabilite(etablissements),
        lecture: [
          'Les cliniques viennent de la liste officielle du ministère : une seule source, mais la bonne.',
          "Les hôpitaux publics viennent surtout d'une liste collaborative. C'est la partie à vérifier en priorité auprès du ministère.",
        ],
        ...LISTE,
      },
    ],
    petites: [
      { id: 'un-centre-tous-les', valeur: `${nombre((duree * 365.25) / nouveaux, 1)} jours`, texte: `C'est le temps moyen entre deux ouvertures de centre public, de ${debut.annee} à ${fin.annee}`, ...PORTAIL },
      { id: 'habitants-par-chu', valeur: `${nombre(population.pays / fin.chu / 1e6, 1)} millions`, texte: "d'habitants pour un seul CHU", source: `Calcul : ${population.source} ; ${PORTAIL.source}`, date: PORTAIL.date },
      { id: 'chu-hors-abidjan', valeur: `${etablissements.filter((e) => e.type === 'CHU' && e.zone === 'Intérieur').length} sur ${etablissements.filter((e) => e.type === 'CHU').length}`, texte: `CHU se trouve hors d'Abidjan, à ${etablissements.find((e) => e.type === 'CHU' && e.zone === 'Intérieur')?.ville ?? 'n.d.'}`, ...LISTE },
      { id: 'diagnostic', valeur: nombre(diagnostic), texte: 'centres de diagnostic privés dans tout le pays', ...PRIVE },
      { id: 'dentistes', valeur: nombre(dentistes.temps_plein), texte: 'dentistes à temps plein dans les cliniques privées du pays', ...PRIVE },
      { id: 'tradipraticiens', valeur: nombre(privee.nature.find((n) => n.nom === 'Médecine traditionnelle')!.nombre), texte: 'établissements de médecine traditionnelle cartographiés', ...PRIVE },
      { id: 'noms-de-saints', valeur: nombre(etablissements.filter((e) => /\b(st|ste|saint|sainte)\b/i.test(e.nom)).length), texte: `hôpitaux et cliniques de notre liste, sur ${etablissements.length}, portent le nom d'un saint ou d'une sainte`, ...LISTE },
      { id: 'annee-manquante', valeur: annees.find((a) => a.centres === null)?.annee ?? 'n.d.', texte: 'La seule année sans nombre de centres publié depuis 2015', ...PORTAIL },
    ],
    listes: [
      {
        id: 'hopitaux-cliniques',
        nom: 'Hôpitaux et cliniques',
        exemple: 'Nom, ville, quartier',
        fichier: 'hopitaux-cliniques-cote-ivoire',
        lignes: enregistrements(etablissements),
        recherche: ['nom', 'type', 'ville', 'quartier'],
        filtres: [{ nom: 'Type', champ: 'type' }, { nom: 'Commune ou ville', champ: 'ville' }, { nom: 'Fiabilité', champ: 'fiabilite' }],
        colonnes: [
          { nom: 'Établissement', cellule: champ('nom', 'note') },
          { nom: 'Type', cellule: champ('type', 'secteur') },
          { nom: 'Commune ou ville', cellule: champ('ville') },
          { nom: 'Quartier', cellule: champ('quartier', undefined, 'À collecter') },
          ...COLONNES_FICHE,
        ],
      },
      {
        id: 'prive-par-territoire',
        nom: 'Santé privée par territoire',
        exemple: 'District ou région',
        fichier: 'sante-privee-par-territoire',
        lignes: enregistrements(territoires),
        recherche: ['nom', 'type'],
        filtres: [{ nom: 'Type', champ: 'type' }],
        colonnes: [
          { nom: 'Territoire', cellule: champ('nom') },
          { nom: 'Type', cellule: champ('type') },
          { nom: 'Établissements privés, 2023', cellule: champNombre('etablissements_prives') },
          { nom: 'Population 2021', cellule: champNombre('population') },
        ],
      },
      {
        id: 'sante-publique',
        nom: 'Santé publique, 2015-2024',
        exemple: 'Année',
        fichier: 'sante-publique-2015-2024',
        lignes: enregistrements(annees),
        recherche: ['annee'],
        filtres: [],
        colonnes: [
          { nom: 'Année', cellule: champ('annee') },
          { nom: 'Centres de premier contact', cellule: champNombre('centres') },
          { nom: 'Hôpitaux généraux', cellule: champNombre('hopitaux_generaux') },
          { nom: 'CHR', cellule: champNombre('chr') },
          { nom: 'CHU', cellule: champNombre('chu') },
          { nom: 'Population à moins de 5\u00a0km (%)', cellule: champNombre('proximite') },
        ],
      },
    ],
  };
}

const definition: Definition = {
  question: 'Où se faire soigner\u00a0?',
  accroche: "Hôpitaux publics, cliniques autorisées et dix ans d'évolution du système de santé.",
  illustration: (
    <>
      <CentreSante x={90} />
      <Palmier x={400} h={104} />
      <Habitant x={70} y={SOL + 24} qui={{ type: 'femme', pagne: '#e4572e', motif: '#ffe08a', bebe: true, foulard: '#1c4d92', immobile: true }} />
      <Habitant x={330} y={SOL + 26} versLaGauche qui={{ type: 'vieux', immobile: true }} />
      <Habitant x={372} y={SOL + 22} versLaGauche qui={{ type: 'homme', chemise: '#ffffff', pantalon: '#7a4a00', immobile: true }} />
    </>
  ),
  construire,
  methode: [
    "Données relevées le 23 décembre 2026 depuis des sources publiques, sans contrôle sur place. En cas d'urgence, appelle le SAMU (185) ou les pompiers (180) : cette liste ne remplace pas un service d'urgence.",
    'La liste détaillée comprend les CHU, les hôpitaux régionaux et généraux, et les cliniques ou polycliniques autorisées. Les doublons de la liste officielle ont été fusionnés. Les centres médicaux, cabinets et infirmeries restent à ajouter.',
    'Les noms des responsables, présents dans la liste officielle, ne sont pas repris.',
    "Notre liste d'hôpitaux publics est incomplète : le ministère en annonce 102 généraux et 21 régionaux. Certains hôpitaux généraux ont pu devenir régionaux depuis.",
    'Projet indépendant, sans lien avec le ministère de la Santé ni avec les établissements cités.',
  ],
  sources: [
    { nom: 'Ministère de la Santé, DEPPS', adresse: 'https://www.depps.sante.gouv.ci/DocPDF/DOCUMENTS%20DE%20R%C3%89F%C3%89RENCE/Liste%20des%20ESPr%20autoris%C3%A9s%20E-DEPPS%20Juin%202026.pdf', quoi: 'établissements privés autorisés, juin 2026' },
    { nom: 'DEPPS et IQVIA', adresse: 'https://www.depps.sante.gouv.ci/DocPDF/DOCUMENTS%20DE%20R%C3%89F%C3%89RENCE/RAPPORT%20CARTOGRAPHIE%20ESPr%20IQVIA%20-%20BM_DEPPS.pdf', quoi: 'cartographie des établissements privés, 2023' },
    { nom: "Portail de l'économie ivoirienne", adresse: 'https://www.economie-ivoirienne.ci/activites-sectorielles/sante-publique.html', quoi: 'santé publique, 2015 à 2024' },
    { nom: 'Wikipédia (licence CC BY-SA)', adresse: 'https://en.wikipedia.org/wiki/List_of_hospitals_in_Ivory_Coast', quoi: 'hôpitaux publics et confessionnels' },
    { nom: 'Recensement 2021 (RGPH), repris par City Population', adresse: 'https://www.citypopulation.de/en/ivorycoast/abidjancity/', quoi: 'population' },
  ],
};

export default definition;
