import { charger } from '../data/chargement';
import { SOL } from '../scene/dimensions';
import { Banque } from '../scene/batiments/Banque';
import { Palmier } from '../scene/decor/Arbres';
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
  texteOu,
} from './outils';
import type { Contenu, Definition, Serie } from './types';

const ANNUAIRE = { source: 'BCEAO, annuaire 2024', date: '2024' };
const RELEVE = { source: 'Sites des banques et Go Africa Online', date: '2026-12-23' };

/** Regroupement des quartiers de Cocody : le nôtre, pas un découpage officiel. */
const SECTEURS: Record<string, string> = {
  'Deux Plateaux': 'Deux Plateaux',
  Vallon: 'Deux Plateaux',
  'Boulevard Latrille': 'Deux Plateaux',
  Aghien: 'Deux Plateaux',
  Angré: 'Angré',
};
const secteur = (quartier: string) => SECTEURS[quartier] ?? (/^Riviera|Abatta/.test(quartier) ? 'Riviera-Abatta' : 'Cocody Centre');
const COULEURS: Record<string, Serie> = { 'Riviera-Abatta': 1, 'Deux Plateaux': 2, 'Cocody Centre': 3, Angré: 4 };

async function construire(): Promise<Contenu> {
  const [{ agences, banques }, { population }] = await Promise.all([charger('banques'), charger('reperes')]);
  const interieurPop = population.pays - population.abidjan;
  const calcul = { source: `Calcul : ${population.source} ; ${ANNUAIRE.source}`, date: '2024' };

  const reseau = banques
    .filter((b) => b.guichets_abidjan !== null)
    .map((b) => {
      const abidjan = b.guichets_abidjan ?? 0;
      const interieur = b.guichets_interieur ?? 0;
      return { nom: b.sigle, abidjan, interieur, total: abidjan + interieur };
    })
    .sort(decroissant((b) => b.total));
  const abidjan = somme(reseau, (b) => b.abidjan);
  const interieur = somme(reseau, (b) => b.interieur);
  const total = abidjan + interieur;
  const premieres = (n: number) => somme(reseau.slice(0, n), (b) => b.total) / total;
  const petites = reseau.filter((b) => b.total <= 10);
  const mediane = reseau[Math.floor(reseau.length / 2)]!.total;
  const reste = reseau.slice(12);
  const autres = {
    nom: `${reste.length} autres`,
    abidjan: somme(reste, (b) => b.abidjan),
    interieur: somme(reste, (b) => b.interieur),
    total: somme(reste, (b) => b.total),
  };

  const parts = reseau
    .filter((b) => b.total >= 10)
    .map((b) => ({ nom: b.nom, part: b.interieur / b.total }))
    .sort(decroissant((b) => b.part));
  const majoritaires = parts.filter((b) => b.part > 0.5);

  const parBanque = new Map(compter(agences, (a) => a.banque));
  const secteurs = compter(agences, (a) => secteur(a.quartier));
  const [s1, s2] = [secteurs[0]!, secteurs[1]!];
  const cocody = reseau
    .filter((b) => parBanque.has(b.nom))
    .map((b) => ({ nom: b.nom, agences: parBanque.get(b.nom)!, abidjan: b.abidjan }))
    .sort(decroissant((b) => b.agences / b.abidjan));
  const [plusForte, plusFaible] = [cocody[0]!, cocody.at(-1)!];
  const confirmees = agences.filter((a) => a.fiabilite === 'B').length;
  const douteuses = agences.filter((a) => a.fiabilite === 'C' || a.fiabilite === 'D').length;

  const sieges = compter(banques, (b) => b.commune_siege);
  const [numero, memeNumero] = compter(agences, (a) => a.telephone)[0]!;
  const seules = reseau.filter((b) => b.total === 1);
  const adresses = agences.filter((a) => a.adresse);
  const contient = (motif: RegExp) => adresses.filter((a) => motif.test(a.adresse!)).length;

  return {
    chiffres: [
      { id: 'guichets', valeur: nombre(total), texte: 'guichets bancaires dans le pays', ...ANNUAIRE },
      { id: 'part-abidjan', valeur: pourcent(abidjan / total), texte: 'des guichets sont à Abidjan', ...ANNUAIRE },
      { id: 'habitants-par-guichet', valeur: centaine(population.pays / total), texte: 'habitants par guichet en moyenne', ...calcul },
      { id: 'agences-cocody', valeur: nombre(agences.length), texte: 'agences relevées à Cocody', ...RELEVE },
    ],
    statistiques: [
      {
        id: 'guichets-et-population',
        dessin: 'b-gab',
        titre: `Abidjan réunit ${pourcent(abidjan / total)} des guichets pour ${pourcent(population.abidjan / population.pays)} de la population`,
        unite: "Part du District d'Abidjan et de l'intérieur du pays",
        forme: {
          type: 'camembert',
          cercles: [
            { titre: 'Guichets', parts: [{ nom: 'Abidjan', valeur: abidjan, serie: 1 }, { nom: 'Intérieur', valeur: interieur, serie: 2 }] },
            { titre: 'Population', parts: [{ nom: 'Abidjan', valeur: population.abidjan, serie: 1 }, { nom: 'Intérieur', valeur: interieurPop, serie: 2 }] },
          ],
        },
        lecture: [
          `On compte environ un guichet pour ${centaine(population.abidjan / abidjan)} habitants à Abidjan, contre un pour ${centaine(interieurPop / interieur)} à l'intérieur : l'accès y est près de ${nombre(interieurPop / interieur / (population.abidjan / abidjan))} fois plus faible.`,
          "Hors d'Abidjan, l'agence bancaire est donc rare. Le mobile money et la microfinance, absents de ces données, peuvent compenser une partie de l'écart.",
        ],
        limite: "population de 2021, guichets de 2024. Le périmètre « Abidjan » de l'annuaire peut différer légèrement de celui du District.",
        ...calcul,
      },
      {
        id: 'taille-des-reseaux',
        dessin: 'b-pieces',
        titre: `${petites.length} banques sur ${reseau.length} ont dix guichets ou moins`,
        unite: 'Nombre de banques selon la taille de leur réseau',
        forme: { type: 'histogramme', valeurs: reseau.map((b) => b.total), pas: 10, unite: 'guichets', quoi: 'banques', axe: 'Taille du réseau, en guichets' },
        lecture: [
          `La moitié des banques ont ${mediane} guichets ou moins, alors que la moyenne est de ${nombre(total / reseau.length)}. Quelques très grands réseaux tirent donc la moyenne vers le haut.`,
          'Le marché se lit en deux groupes : beaucoup de petits réseaux à gauche, puis quelques enseignes de masse étalées vers la droite.',
        ],
        limite: 'AFG Bank et Zenith Bank manquent, faute de chiffre publié.',
        ...ANNUAIRE,
      },
      {
        id: 'guichets-par-banque',
        dessin: 'b-coffre',
        titre: `Cinq banques détiennent ${pourcent(premieres(5))} du réseau`,
        unite: 'Nombre de guichets par banque',
        forme: {
          type: 'barres',
          legende: [{ nom: 'Abidjan', serie: 1 }, { nom: 'Intérieur', serie: 2 }],
          lignes: [...reseau.slice(0, 12), autres].map((b) => ({
            nom: b.nom,
            parts: [{ valeur: b.abidjan, serie: 1 }, { valeur: b.interieur, serie: 2 }],
            libelle: nombre(b.total),
            detail: `${b.nom} : ${b.abidjan} à Abidjan, ${b.interieur} à l'intérieur`,
          })),
        },
        lecture: [
          `${reseau.slice(0, 4).map((b) => b.nom).join(', ')} et ${reseau[4]!.nom} forment le premier groupe. Avec les trois suivantes, on atteint ${pourcent(premieres(8))} des guichets.`,
          "Un petit réseau ne signifie pas une petite banque : certaines visent surtout les entreprises.",
        ],
        limite: 'le nombre de guichets ne mesure ni les clients, ni les dépôts.',
        ...ANNUAIRE,
      },
      {
        id: 'part-interieur',
        dessin: 'b-route',
        titre: majoritaires.length === 1 ? `${majoritaires[0]!.nom} est la seule banque majoritairement hors d'Abidjan` : "Peu de banques sont majoritairement hors d'Abidjan",
        unite: `Part des guichets situés à l'intérieur, banques de 10 guichets ou plus (moyenne nationale : ${pourcent(interieur / total)})`,
        forme: { type: 'barres', max: 1, lignes: parts.map((b) => ({ nom: b.nom, parts: [{ valeur: b.part, serie: 2 }], libelle: pourcent(b.part) })) },
        lecture: [
          `${parts.slice(0, 3).map((b) => `${b.nom} (${pourcent(b.part)})`).join(', ')} et ${parts[3]!.nom} (${pourcent(parts[3]!.part)}) sont les plus présentes à l'intérieur en proportion.`,
          `${parts.slice(-2).map((b) => b.nom).join(' et ')} restent presque uniquement abidjanaises. Une banque qui veut se développer hors de la capitale économique y trouverait moins de concurrence, mais aussi une clientèle plus dispersée.`,
        ],
        limite: 'pour les petits réseaux, une seule agence change fortement le pourcentage.',
        ...ANNUAIRE,
      },
      {
        id: 'secteurs-de-cocody',
        dessin: 'b-agence',
        titre: `À Cocody, le secteur ${s1[0]} arrive en tête avec ${s1[1]} agences`,
        unite: `Répartition des ${agences.length} agences relevées par grand secteur`,
        forme: { type: 'camembert', cercles: [{ titre: 'Agences à Cocody', parts: secteurs.map(([nom, valeur]) => ({ nom, valeur, serie: COULEURS[nom] ?? 5 })) }] },
        lecture: [
          `${s1[0]} et ${s2[0]} regroupent ${pourcent((s1[1] + s2[1]) / agences.length)} des agences relevées. Les banques s'alignent surtout sur les grands axes et les centres commerciaux : boulevard Latrille, rue des Jardins, Palmeraie, Abidjan Mall.`,
          'Ce secteur regroupe aussi le plus de quartiers. Son premier rang ne prouve donc pas une densité plus forte.',
        ],
        limite: `${parBanque.size} banques relevées sur ${banques.length}. Le regroupement des quartiers est le nôtre, pas un découpage officiel.`,
        ...RELEVE,
      },
      {
        id: 'poids-de-cocody',
        dessin: 'b-carte',
        titre: `Cocody pèse environ ${pourcent(agences.length / somme(cocody, (b) => b.abidjan))} du réseau abidjanais de ces banques`,
        unite: "Agences relevées à Cocody rapportées aux guichets d'Abidjan",
        forme: {
          type: 'barres',
          lignes: cocody.map((b) => ({
            nom: b.nom,
            parts: [{ valeur: b.agences / b.abidjan, serie: 1 }],
            libelle: pourcent(b.agences / b.abidjan),
            detail: `${b.nom} : ${b.agences} agences à Cocody pour ${b.abidjan} guichets à Abidjan`,
          })),
        },
        lecture: [
          `Pour ces ${cocody.length} banques, près de trois guichets abidjanais sur dix seraient à Cocody, une seule des 13 communes du District.`,
          `${plusForte.nom} affiche la part la plus élevée. ${plusFaible.nom} est la plus basse, sans doute parce que notre source ne liste que ${plusFaible.agences} de ses agences.`,
        ],
        limite: "les deux chiffres viennent de sources et de dates différentes. C'est un ordre de grandeur.",
        source: `${RELEVE.source} ; ${ANNUAIRE.source}`,
        date: RELEVE.date,
      },
      {
        id: 'fiabilite',
        dessin: 'b-loupe',
        titre: `${pourcent(douteuses / agences.length)} des agences restent à confirmer par une deuxième source`,
        unite: 'Agences relevées à Cocody par niveau de fiabilité',
        forme: barresFiabilite(agences),
        lecture: [
          `Seules ${confirmees} agences sur ${agences.length} apparaissent dans deux sources, et aucune n'a été vérifiée sur place.`,
          "La priorité est de confirmer les fiches C avant d'ajouter d'autres communes.",
        ],
        ...RELEVE,
      },
    ],
    petites: [
      { id: 'sieges-plateau', valeur: `${sieges[0]![1]} sur ${banques.length}`, texte: `banques ont leur siège au ${sieges[0]![0]}`, ...ANNUAIRE },
      { id: 'avenue-joseph-anoma', valeur: nombre(banques.filter((b) => /Joseph Anoma/.test(b.adresse_siege ?? '')).length), texte: "sièges de banque donnent sur la seule avenue Joseph Anoma", ...ANNUAIRE },
      { id: 'sans-interieur', valeur: nombre(reseau.filter((b) => b.interieur === 0).length), texte: "banques n'ont aucun guichet hors d'Abidjan", ...ANNUAIRE },
      { id: 'guichet-unique', valeur: nombre(seules.length), texte: `banques tiennent dans un seul guichet : ${seules.map((b) => b.nom).join(', ')}`, ...ANNUAIRE },
      { id: 'meme-numero', valeur: nombre(memeNumero), texte: `agences de Cocody partagent le même numéro, le ${numero}`, ...RELEVE },
      { id: 'adresse-en-face', valeur: `${contient(/face/i)} sur ${adresses.length}`, texte: "adresses d'agence se repèrent à ce qu'il y a en face", ...RELEVE },
      { id: 'repere-pharmacie', valeur: nombre(contient(/pharmacie/i)), texte: 'agences se repèrent grâce à une pharmacie', ...RELEVE },
    ],
    listes: [
      {
        id: 'agences',
        nom: 'Agences à Cocody',
        exemple: 'Banque, quartier, repère',
        fichier: 'agences-bancaires-cocody',
        lignes: enregistrements(agences),
        recherche: ['banque', 'agence', 'quartier', 'adresse'],
        filtres: [{ nom: 'Banque', champ: 'banque' }, { nom: 'Quartier', champ: 'quartier' }, { nom: 'Fiabilité', champ: 'fiabilite' }],
        colonnes: [
          { nom: 'Agence', cellule: (o) => ({ texte: `${o.banque} ${o.agence}` }) },
          { nom: 'Quartier', cellule: champ('quartier') },
          { nom: 'Adresse ou repère', cellule: champ('adresse', 'note', 'À collecter') },
          { nom: 'Téléphone', cellule: champTelephone },
          ...COLONNES_FICHE,
        ],
      },
      {
        id: 'banques-agreees',
        nom: 'Banques agréées',
        exemple: 'Nom ou sigle',
        fichier: 'banques-cote-ivoire',
        lignes: enregistrements(banques),
        recherche: ['sigle', 'nom', 'commune_siege', 'adresse_siege', 'enregistrement'],
        filtres: [{ nom: 'Commune du siège', champ: 'commune_siege' }],
        colonnes: [
          { nom: 'Banque', cellule: (o) => ({ texte: texteOu(o.sigle), sous: o.nom === o.sigle ? null : texteOu(o.nom) }) },
          { nom: 'Siège', cellule: (o) => ({ texte: [o.commune_siege, o.adresse_siege].filter(Boolean).join(', ') || 'À collecter', sous: o.note as string | null }) },
          { nom: 'Téléphone', cellule: champTelephone },
          { nom: 'Guichets Abidjan', cellule: champNombre('guichets_abidjan') },
          { nom: 'Guichets intérieur', cellule: champNombre('guichets_interieur') },
          { nom: 'Enregistrement', cellule: champ('enregistrement') },
        ],
      },
    ],
  };
}

const definition: Definition = {
  question: 'Où sont les guichets bancaires\u00a0?',
  accroche: 'Les 29 banques agréées du pays, leur réseau, et le détail des agences de Cocody.',
  illustration: (
    <>
      <Palmier x={60} h={96} />
      <Banque x={110} />
      <Habitant x={96} y={SOL + 24} qui={{ type: 'femme', pagne: '#1d7a4c', motif: '#ffe08a', foulard: '#e4572e', immobile: true }} />
      <Habitant x={350} y={SOL + 26} versLaGauche qui={{ type: 'homme', chemise: '#2563b8', pantalon: '#3a4349', immobile: true }} />
      <Habitant x={400} y={SOL + 20} versLaGauche qui={{ type: 'vieux', immobile: true }} />
    </>
  ),
  construire,
  methode: [
    "Cette liste a été établie depuis le web le 23 décembre 2026. Aucune agence n'a encore été contrôlée sur place.",
    "L'absence d'une banque ne signifie pas qu'elle n'a pas d'agence à Cocody.",
    'Projet indépendant, sans lien avec les banques citées ni avec la BCEAO.',
  ],
  sources: [
    { nom: 'Recensement 2021 (RGPH), repris par City Population', adresse: 'https://citypopulation.de/en/ivorycoast/sub/admin/011__abidjan', quoi: "population du pays et du District d'Abidjan" },
    { nom: "Commission bancaire de l'UMOA", adresse: 'https://www.cb-umoa.org/fr/etablissements-assujettis-au-controle-de-la-commission-bancaire-de-lumoa', quoi: 'banques agréées au 29 juin 2026' },
    { nom: 'BCEAO, annuaire 2024', adresse: 'https://www.bceao.int/sites/default/files/2026-04/Annuaire-des-Banques-etablissements-financiers-a-caractere-bancaire-et-compagnies-financieres-de-l-UMOA-2024_mars_2026.pdf', quoi: 'sièges et nombre de guichets' },
    { nom: 'Banque Atlantique', adresse: 'https://www.banqueatlantique.net/civ/reseau-dagences/', quoi: 'agences' },
    { nom: 'Société Générale', adresse: 'https://professionnels.societegenerale.ci/fr/locations-details/agence-cocody-centre-1/', quoi: 'agences' },
    { nom: 'SIB', adresse: 'http://www.sib.ci/nos-agences/', quoi: 'agences' },
    { nom: 'BNI', adresse: 'https://www.bni.ci/reseau-bni/agences-abidjan', quoi: 'agences' },
    { nom: 'Go Africa Online', adresse: 'https://www.goafricaonline.com/ci/59860-nsia-banques-abidjan-cote-ivoire', quoi: 'agences NSIA, BICICI, Ecobank, BNI et SIB' },
  ],
};

export default definition;
