/**
 * La liste des domaines du site. Pour en ajouter un :
 * 1. dépose ses données dans donnees/ ;
 * 2. écris src/domaines/<nom>.tsx, sur le modèle des autres ;
 * 3. ajoute une entrée ici, avec sa famille. Menu, page, listes et catalogue suivent tout seuls.
 */
import type { ComponentType } from 'react';
import { DOMAINES, type Chiffre } from '../contenu/accueil';
import type { Definition } from './types';

/** Les arrêts de la ligne de gbaka, dans l'ordre du menu. Un sujet mis en ligne sort de `aVenir`. */
export const FAMILLES = [
  { id: 'sante-ecole', nom: 'Santé et école', aVenir: [] },
  { id: 'argent-courses', nom: 'Argent et courses', aVenir: ['Marchés et sorties'] },
  { id: 'maison-trajets', nom: 'Maison et trajets', aVenir: [] },
  { id: 'travail-economie', nom: 'Travail et économie', aVenir: [] },
  { id: 'habitants-etat', nom: 'Habitants et État', aVenir: [] },
  { id: 'nature-culture', nom: 'Nature et culture', aVenir: ['Petites données'] },
] as const satisfies readonly { id: string; nom: string; aVenir: readonly string[] }[];

export type IdFamille = (typeof FAMILLES)[number]['id'];

export interface EntreeDomaine {
  id: string;
  /** L'arrêt du menu où se trouve ce sujet. */
  famille: IdFamille;
  nom: string;
  chemin: string;
  /** Autres mots qui mènent à ce sujet dans la recherche. */
  mots: string;
  /** Nombre de lieux : il fait grossir la caisse de la famille. null si le sujet ne compte pas de lieux. */
  nombre: Chiffre | null;
  /** Fond et encre des blocs. Contraste d'au moins 4,5:1. */
  fond: string;
  encre: string;
  charger: () => Promise<{ default: Definition }>;
}

const { banques, pharmacies, supermarches, sante } = DOMAINES;

export const REGISTRE: readonly EntreeDomaine[] = [
  { id: 'banques', famille: 'argent-courses', nom: banques.nom, chemin: banques.chemin, mots: 'argent guichet agence distributeur compte', nombre: banques.nombre, fond: '#f5b32a', encre: '#2b1a2e', charger: () => import('./banques') },
  { id: 'sante', famille: 'sante-ecole', nom: sante.nom, chemin: sante.chemin, mots: 'hôpital clinique médecin docteur dentiste laboratoire', nombre: sante.nombre, fond: '#1f57a4', encre: '#ffffff', charger: () => import('./sante') },
  { id: 'pharmacies', famille: 'sante-ecole', nom: pharmacies.nom, chemin: pharmacies.chemin, mots: 'médicament officine garde', nombre: pharmacies.nombre, fond: '#0f7a4c', encre: '#ffffff', charger: () => import('./pharmacies') },
  { id: 'supermarches', famille: 'argent-courses', nom: supermarches.nom, chemin: supermarches.chemin, mots: 'courses magasin', nombre: supermarches.nombre, fond: '#c43f18', encre: '#ffffff', charger: () => import('./supermarches') },
];

/** Un sujet qui rend service au lieu de compter des lieux : il a sa propre page. */
export interface PagePratique {
  id: string;
  famille: IdFamille;
  nom: string;
  chemin: string;
  mots: string;
  /** Ce qu'on y trouve, pour la recherche. */
  detail: string;
  /** Dans le menu et la recherche, mais pas dans les cartes de l'accueil. */
  horsAccueil?: true;
  charger: () => Promise<{ default: ComponentType }>;
}

export const PRATIQUES: readonly PagePratique[] = [
  {
    id: 'prix-officiels',
    famille: 'argent-courses',
    nom: 'Prix officiels',
    chemin: '/prix-officiels',
    mots: 'tarif coût carburant essence super gasoil gaz butane bouteille smig smic salaire minimum électricité courant cie facture eau sodeci',
    detail: 'Carburant, gaz, SMIG, électricité et eau',
    charger: () => import('../pages/Prix/Prix'),
  },
  {
    id: 'prix-du-marche',
    famille: 'argent-courses',
    nom: 'Prix du marché',
    chemin: '/prix-du-marche',
    mots: 'courses nourriture manger vivrier riz huile attiéké pain baguette banane plantain manioc oignon tomate viande bœuf poisson kilo',
    detail: 'Riz, huile, pain, manioc, viande, dans 24 villes',
    charger: () => import('../pages/Marche/Marche'),
  },
  {
    id: 'calculs',
    famille: 'argent-courses',
    nom: 'Nos calculs',
    chemin: '/calculs',
    mots: 'calcul calculer smig smic vivre budget du mois fin de mois reste dépenses salaire net prime de transport cnps cmu cotisation retraite temps de travail heures taux horaire 2013 journée du pays depuis minuit par minute ville par ville région panier moyenne par jour par personne par habitant pib richesse seconde chrono budget dette impôts partager',
    detail: 'Le SMIG face aux charges, et le pays par personne et par jour',
    charger: () => import('../pages/Calculs/Calculs'),
  },
  {
    id: 'cout-de-la-vie',
    famille: 'argent-courses',
    nom: 'Coût de la vie',
    chemin: '/cout-de-la-vie',
    mots: 'indice inflation hausse budget élève étudiant bourse famille retraite pension rentrée services coiffeur coupe tresses nattes couturier couture réparation plombier savon lessive couches bébé eau sachet crédit téléphone petites dépenses manger dehors plat repas garba attiéké poisson placali alloco pain garni café kiosque maquis garbadrome cantine resto universitaire crou vie chère',
    detail: 'Manger dehors, petites dépenses, services, budget de chacun',
    // L'accueil garde ses liens tant que nos premiers prix ne sont pas là.
    horsAccueil: true,
    charger: () => import('../pages/CoutDeLaVie/CoutDeLaVie'),
  },
  {
    id: 'releves',
    famille: 'argent-courses',
    nom: 'Nos relevés',
    chemin: '/releves',
    mots: 'relevé relever relevés enquête questionnaire sondage réponses règles méthode médiane milieu moyenne marge échantillon vendeurs terrain vérifier participer donner un prix anonyme',
    detail: 'Nos règles avant de publier un prix ou une réponse',
    // À retirer avec nos premiers prix.
    horsAccueil: true,
    charger: () => import('../pages/Releves/Releves'),
  },
  {
    id: 'transport',
    famille: 'maison-trajets',
    nom: 'Transport',
    chemin: '/transport',
    mots: 'bus sotra ticket abonnement monpass gbaka wôrô woro taxi compteur communal moto aéroport car billet voyage péage autoroute pont bateau trajet tarif temps durée minutes attente attendre arrêt gare embouteillage bouchon heure de pointe chronomètre part du salaire budget',
    detail: 'Prix, temps et attente des trajets',
    charger: () => import('../pages/Transport/Transport'),
  },
  {
    id: 'education',
    famille: 'sante-ecole',
    nom: 'Éducation',
    chemin: '/education',
    mots: 'école examens résultats réussite cepe bepc bac baccalauréat brevet certificat élèves admis drena collège lycée primaire maternelle enseignants alphabétisation',
    detail: 'Examens, écoles, élèves et enseignants',
    charger: () => import('../pages/Education/Education'),
  },
  {
    id: 'quartier',
    famille: 'maison-trajets',
    nom: 'Mon quartier',
    chemin: '/quartier',
    mots: 'quartier rue voisinage distance à pied marcher marche école pharmacie arrêt coupure courant eau ordures poubelles bruit nuisance éclairage lampadaire inondation pluie réseau vitesse internet débit carnet',
    detail: 'Tout à pied, coupures, bruit, ordures et réseau',
    // À retirer avec nos premiers carnets.
    horsAccueil: true,
    charger: () => import('../pages/Quartier/Quartier'),
  },
  {
    id: 'telephone',
    famille: 'maison-trajets',
    nom: 'Téléphone et internet',
    chemin: '/telephone',
    mots: 'portable mobile cellulaire smartphone puce sim réseau 4g 5g fibre wifi connexion data giga forfait pass orange mtn moov wave starlink mobile money transfert appel sms facebook réseaux sociaux numérique opérateur',
    detail: 'Opérateurs, forfaits, argent mobile et réseau',
    charger: () => import('../pages/Telephone/Telephone'),
  },
  {
    id: 'logement',
    famille: 'maison-trajets',
    nom: 'Logement',
    chemin: '/logement',
    mots: 'maison appartement studio chambre loyer louer location bail caution avance propriétaire locataire terrain parcelle foncier acd construire eau potable robinet sodeci puits toilettes assainissement énergie électricité courant cie coupure délestage barrage solaire gaz bois cuisine frigo',
    detail: 'Loyers, terrains, courant et eau',
    charger: () => import('../pages/Logement/Logement'),
  },
  {
    id: 'travail',
    famille: 'travail-economie',
    nom: 'Travail',
    chemin: '/travail',
    mots: 'emploi chômage chômeurs métiers boulot salaire salaires smig fonctionnaires entreprises entreprise société informel secteur commerce patron entrepreneur créer',
    detail: 'Emploi, chômage, salaires et entreprises',
    charger: () => import('../pages/Travail/Travail'),
  },
  {
    id: 'metiers',
    famille: 'travail-economie',
    nom: 'La débrouille',
    chemin: '/metiers',
    mots: 'métier métiers débrouille petit boulot informel gagner par jour vendeuse garba attiéké coiffeuse tresseuse couturier couturière tailleur gérant cabine mobile money apprenti chauffeur gbaka mototaxi livreur coursier mécanicien garagiste maçon manœuvre cireur ménage nounou servante boutiquier',
    detail: 'Quinze métiers, ce qui rentre et ce qui reste',
    // À retirer avec nos premières réponses.
    horsAccueil: true,
    charger: () => import('../pages/Metiers/Metiers'),
  },
  {
    id: 'agriculture',
    famille: 'travail-economie',
    nom: 'Agriculture',
    chemin: '/agriculture',
    mots: 'champs champ planteur planteurs paysan producteur récolte cacao café anacarde cajou hévéa caoutchouc latex coton plantation bord champ prix kilo campagne',
    detail: 'Cacao, café, anacarde, hévéa et coton',
    charger: () => import('../pages/Agriculture/Agriculture'),
  },
  {
    id: 'commerce-exterieur',
    famille: 'travail-economie',
    nom: 'Commerce',
    chemin: '/commerce-exterieur',
    mots: 'commerce extérieur import export importations exportations importer exporter vendre acheter ventes achats douane port client fournisseur pays étranger chine france suisse balance commerciale excédent or pétrole riz',
    detail: 'Ce que le pays vend et achète au monde',
    charger: () => import('../pages/Commerce/Commerce'),
  },
  {
    id: 'economie',
    famille: 'travail-economie',
    nom: 'Économie',
    chemin: '/economie',
    mots: 'argent pays richesse pib croissance inflation prix hausse vie chère dette budget état impôts déficit dollar dévaluation franc cfa agriculture industrie services',
    detail: 'Richesse du pays, prix, budget et dette',
    charger: () => import('../pages/Economie/Economie'),
  },
  {
    id: 'population',
    famille: 'habitants-etat',
    nom: 'Population',
    chemin: '/population',
    mots: 'habitants recensement rgph démographie âge jeunes hommes femmes sexe ménages famille région ville densité naissance natalité fécondité espérance vie mortalité décès évolution croissance langues parler peuples ethnies religions nationalités étrangers prénoms cultures',
    detail: 'Habitants, âges, naissances, langues et religions',
    charger: () => import('../pages/Population/Population'),
  },
  {
    id: 'numeros-utiles',
    famille: 'habitants-etat',
    nom: 'Numéros utiles',
    chemin: '/numeros-utiles',
    mots: 'urgence secours téléphone appeler police pompiers samu ambulance gendarmerie sécurité numéro vert',
    detail: 'Urgences, eau, électricité, droits',
    charger: () => import('../pages/NumerosUtiles/NumerosUtiles'),
  },
  {
    id: 'demarches',
    famille: 'habitants-etat',
    nom: 'Démarches',
    chemin: '/demarches',
    mots: 'papiers pièces administration mairie carte identité cni passeport acte naissance extrait nationalité permis conduire',
    detail: 'Papiers à fournir, prix et délai',
    charger: () => import('../pages/Demarches/Demarches'),
  },
  {
    id: 'famille',
    famille: 'habitants-etat',
    nom: 'Famille et solidarité',
    chemin: '/famille',
    mots: 'famille solidarité tontine épargne cotisation aide parents village diaspora transfert mariage dot baptême funérailles obsèques morgue rentrée école fournitures',
    detail: 'Tontine, aide, mariage, funérailles et rentrée',
    horsAccueil: true,
    charger: () => import('../pages/Famille/Famille'),
  },
  {
    id: 'soins',
    famille: 'sante-ecole',
    nom: 'Se soigner',
    chemin: '/se-soigner',
    mots: 'se soigner soin santé docteur médecin consultation accouchement césarienne palu paludisme analyse test pharmacie cmu assurance maladie attente hôpital plantes',
    detail: 'Prix des soins, attente, accouchement et palu',
    horsAccueil: true,
    charger: () => import('../pages/Soins/Soins'),
  },
  {
    id: 'securite',
    famille: 'habitants-etat',
    nom: 'Sécurité et secours',
    chemin: '/securite',
    mots: 'sécurité secours accident route moto danger peur police gendarmerie pompiers urgence quartier nuit',
    detail: 'Accidents de la route, danger ressenti et secours',
    horsAccueil: true,
    charger: () => import('../pages/Securite/Securite'),
  },
  {
    id: 'metropoles',
    famille: 'habitants-etat',
    nom: 'Grandes villes',
    chemin: '/grandes-villes',
    mots: 'san-pédro korhogo daloa man ville port montagne coton cacao région',
    detail: 'San-Pédro, Korhogo, Daloa et Man',
    horsAccueil: true,
    charger: () => import('../pages/GrandesVilles/GrandesVilles'),
  },
  {
    id: 'vie-publique',
    famille: 'habitants-etat',
    nom: 'Vie publique',
    chemin: '/vie-publique',
    mots: 'élections élection vote voter électeur bureau de vote bulletin président présidentielle député députés législatives assemblée nationale sénat maire mairie région conseil municipal parti partis politique rhdp pdci fpi rdr cei commission électorale référendum constitution participation abstention corruption démocratie',
    detail: 'Élections, Assemblée, mairies et confiance',
    charger: () => import('../pages/ViePublique/ViePublique'),
  },
  {
    id: 'culture',
    famille: 'nature-culture',
    nom: 'Culture et sport',
    chemin: '/culture',
    mots: "histoire fêtes jours fériés calendrier foot football éléphants can coupe d'afrique coupe du monde champion clubs stades médailles jeux olympiques basket handball rugby patrimoine unesco musique danse masque pagne plats cuisine manger dates capitale indépendance drapeau",
    detail: 'Jours fériés, Éléphants, patrimoine, plats et histoire',
    charger: () => import('../pages/Culture/Culture'),
  },
  {
    id: 'nature',
    famille: 'nature-culture',
    nom: 'Nature et climat',
    chemin: '/nature',
    mots: 'météo temps pluie saison chaleur température harmattan réchauffement climatique air pollution poussière co2 carbone forêt déforestation arbres bois parc national réserve animaux éléphant chimpanzé fleuve rivière lac lagune mer montagne environnement inondation',
    detail: 'Pluie, chaleur, forêt, parcs, animaux et fleuves',
    charger: () => import('../pages/Nature/Nature'),
  },
];

/** Tout ce que montre le menu. */
export const SUJETS: readonly (EntreeDomaine | PagePratique)[] = [...REGISTRE, ...PRATIQUES];

export const CHEMIN_PAYS = '/carte';
export const CHEMIN_ABIDJAN = '/abidjan';
/** Deux lieux côte à côte : « /comparer/regions?a=poro&b=gbeke ». */
export const CHEMIN_COMPARER = '/comparer';
export const cheminComparer = (sorte: 'villes' | 'regions' | 'communes', a?: string) => `${CHEMIN_COMPARER}/${sorte}${a ? `?a=${a}` : ''}`;
export const CHEMIN_DONNEES = '/donnees';
/** Les quatre pages qui s'ouvrent sans réseau. */
export const CHEMIN_FICHE = '/releves/fiche';
export const CHEMIN_QUESTIONS = '/releves/questions';
export const CHEMIN_TRAJET = '/releves/trajet';
export const CHEMIN_COUPURES = '/releves/coupures';
export const CHEMIN_A_PROPOS = '/a-propos';

/** Les grandes villes qui ont leur carte. Pour en ajouter une : une entrée ici, et outils/ville.py. */
export const VILLES = [
  { id: 'bouake', nom: 'Bouaké', region: 'gbeke', departement: 'bouake' },
  { id: 'yamoussoukro', nom: 'Yamoussoukro', region: 'yamoussoukro', departement: 'yamoussoukro' },
] as const;
/** La page d'une ville : « /villes/bouake ». */
export const cheminVille = (id: string) => `/villes/${id}`;
