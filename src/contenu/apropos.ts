/** Textes de la page « À propos ». Les nombres de fiches se calculent dans la page, depuis `donnees/`. */
import { INSECABLE } from './format';

export const A_PROPOS = {
  titre: "D'où viennent ces chiffres\u00a0?",
  accroche: "Ivory Coast Big Data rassemble des données publiques sur la Côte d'Ivoire, pour que tout le monde puisse les lire, les vérifier et les corriger.",
  independance: "C'est un projet indépendant, sans lien avec l'État, les entreprises ou les établissements cités.",
} as const;

export const REGLES = [
  { nom: 'La source à côté', texte: `Chaque chiffre montre sa source et sa date. Quand une information manque, tu lis «${INSECABLE}n.d.${INSECABLE}», pour «${INSECABLE}non disponible${INSECABLE}».` },
  { nom: 'Aucun chiffre deviné', texte: `Une valeur d'exemple porte toujours la mention «${INSECABLE}Exemple${INSECABLE}». Elle n'entre ni dans le catalogue, ni dans la recherche, ni dans les téléchargements.` },
  { nom: 'Ta vie privée', texte: "Aucun traceur et aucune mesure d'audience. Les prix et les réponses que tu notes dans nos fiches restent dans ton téléphone. Les noms de personnes présents dans les registres ne sont pas repris." },
] as const;

export const ETAPES = [
  { nom: 'Relever', texte: `Nous partons de documents publics${INSECABLE}: registres officiels, rapports, sites des enseignes, annuaires, OpenStreetMap.` },
  { nom: 'Nettoyer', texte: 'Nous retirons les doublons, nous uniformisons les noms et nous laissons de côté les données personnelles.' },
  { nom: 'Comparer', texte: 'Quand deux sources parlent du même lieu, nous les rapprochons. Si elles se contredisent, nous le disons.' },
  { nom: 'Noter', texte: 'Chaque lieu de nos listes reçoit une lettre, de A à D, et garde sa date de relevé.' },
] as const;

/** Fond et encre des caisses, contraste d'au moins 4,5:1. */
export const NIVEAUX = [
  { lettre: 'A', fond: '#0f7a4c', encre: '#ffffff' },
  { lettre: 'B', fond: '#1f57a4', encre: '#ffffff' },
  { lettre: 'C', fond: '#f5b32a', encre: '#2b1a2e' },
  { lettre: 'D', fond: '#c43f18', encre: '#ffffff' },
] as const;

/** La carte n'est pas un sujet du registre : ses sources sont ici. */
export const SOURCES_CARTE = [
  { nom: 'OpenStreetMap et ses contributeurs', adresse: 'https://www.openstreetmap.org/copyright', quoi: 'communes, quartiers, rues et lieux, extrait du 24/12/2026, licence ODbL' },
  { nom: 'Décret n° 80-1184 du 18 octobre 1980', adresse: 'https://loidici.biz/?p=6483', quoi: 'quartiers de chaque commune' },
  { nom: 'Recensement 2021 (RGPH), repris par City Population', adresse: 'https://www.citypopulation.de/en/ivorycoast/abidjancity/', quoi: 'population par commune' },
] as const;

export const LIMITES = [
  { nom: 'Rien n\'est encore vérifié sur place', texte: 'Tout vient de sources écrites. Un lieu a pu fermer, déménager ou changer de nom.' },
  { nom: 'Les listes ont des trous', texte: "Un lieu absent du site peut très bien exister. Aujourd'hui, la liste des agences bancaires se limite à Cocody, et la carte au District d'Abidjan." },
  { nom: 'La carte n\'est pas officielle', texte: 'Les limites des communes et des quartiers viennent d\'OpenStreetMap. Certaines zones sont approximatives, et la carte le signale.' },
  { nom: 'Ce site ne remplace pas un service', texte: "En cas d'urgence, appelle le SAMU (185) ou les pompiers (180). Pour une pharmacie de garde, consulte le tour de garde à jour." },
] as const;

export const REUTILISER = [
  'Le site est gratuit et le restera. Sers-toi de ces informations pour tes études, ton travail, ton projet ou ton entreprise.',
  `Les données que nous avons rassemblées sont sous licence ODbL${INSECABLE}: cite «${INSECABLE}Ivory Coast Big Data${INSECABLE}» et partage ta base sous la même licence si tu la diffuses.`,
  `Pour la carte, cite aussi «${INSECABLE}© les contributeurs d'OpenStreetMap${INSECABLE}».`,
  'Chaque source garde ses propres règles, et certaines demandent une autorisation. Vérifie leurs conditions avant de reprendre toute leur liste.',
  "Le code, les textes et les dessins du site sont sous licence GPL, version 3. Tu peux les copier, les modifier et même les vendre, si tu partages ta version sous la même licence.",
] as const;
