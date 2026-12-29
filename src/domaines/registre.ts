/**
 * La liste des domaines du site. Pour en ajouter un :
 * 1. dépose ses données dans donnees/ ;
 * 2. écris src/domaines/<nom>.tsx, sur le modèle des autres ;
 * 3. ajoute une entrée ici, puis son identifiant dans les pages de sa famille. Menu, page, listes et catalogue suivent tout seuls.
 */
import type { ComponentType } from 'react';
import { DOMAINES, type Chiffre } from '../contenu/accueil';
import type { Definition } from './types';

/**
 * Les arrêts de la ligne de gbaka, dans l'ordre du menu, avec leurs pages dans l'ordre où le panneau les montre.
 * Une page absente de cette liste existe et se trouve par la recherche, mais n'est pas dans le menu.
 */
export const FAMILLES = [
  { id: 'sante-ecole', nom: 'Santé et école', pages: ['sante', 'pharmacies', 'soins', 'maladies', 'avoir-un-enfant', 'rester-en-forme', 'education', 'etudes', 'concours'] },
  { id: 'argent-courses', nom: 'Argent et courses', pages: ['prix', 'cout-de-la-vie', 'smig', 'manger', 'plats', 'supermarches', 'banques'] },
  { id: 'maison-trajets', nom: 'Maison et trajets', pages: ['logement', 'terrain', 'eau-et-courant', 'quartier', 'lignes', 'transport', 'temps-de-trajet', 'voiture', 'telephone', 'medias'] },
  { id: 'travail-economie', nom: 'Travail et économie', pages: ['travail', 'fiches-metiers', 'metiers', 'entreprises', 'agriculture', 'commerce-exterieur', 'economie'] },
  { id: 'papiers-droits', nom: 'Papiers et droits', pages: ['demarches', 'partir', 'droits', 'droits-au-travail', 'justice', 'securite', 'numeros-utiles', 'qui-fait-quoi', 'elections'] },
  { id: 'culture-sorties', nom: 'Culture et sorties', pages: ['musique', 'sport'] },
  { id: 'pays-habitants', nom: 'Pays et habitants', pages: ['population', 'peuples', 'famille', 'traditions', 'nature', 'villes'] },
] as const satisfies readonly { id: string; nom: string; pages: readonly string[] }[];

export type Famille = (typeof FAMILLES)[number];
export type IdFamille = Famille['id'];

export interface EntreeDomaine {
  id: string;
  nom: string;
  chemin: string;
  /** Ce qu'on y trouve, en quelques mots, pour le menu et la recherche. */
  detail: string;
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
  { id: 'banques', nom: banques.nom, chemin: banques.chemin, detail: 'Guichets, distributeurs, réseaux', mots: 'argent guichet agence distributeur compte', nombre: banques.nombre, fond: '#f5b32a', encre: '#2b1a2e', charger: () => import('./banques') },
  { id: 'sante', nom: 'Hôpitaux et cliniques', chemin: sante.chemin, detail: 'Où ils sont, région par région', mots: 'santé hôpital clinique médecin docteur dentiste laboratoire', nombre: sante.nombre, fond: '#1f57a4', encre: '#ffffff', charger: () => import('./sante') },
  { id: 'pharmacies', nom: pharmacies.nom, chemin: pharmacies.chemin, detail: 'Toutes les officines, ville par ville', mots: 'médicament officine garde', nombre: pharmacies.nombre, fond: '#0f7a4c', encre: '#ffffff', charger: () => import('./pharmacies') },
  { id: 'supermarches', nom: supermarches.nom, chemin: supermarches.chemin, detail: 'Magasins et enseignes', mots: 'courses magasin', nombre: supermarches.nombre, fond: '#c43f18', encre: '#ffffff', charger: () => import('./supermarches') },
];

/** Un sujet qui rend service au lieu de compter des lieux : il a sa propre page. */
export interface PagePratique {
  id: string;
  nom: string;
  chemin: string;
  mots: string;
  /** Ce qu'on y trouve, en quelques mots, pour le menu et la recherche. */
  detail: string;
  charger: () => Promise<{ default: ComponentType }>;
}

/** Une page faite tout entière de données : `donnees/sujets/<id>.json`. */
const enDonnees = (id: string) => async () => (await import('../pages/PageEnDonnees')).pageEnDonnees(id);

export const PRATIQUES: readonly PagePratique[] = [
  {
    id: 'prix',
    nom: 'Les prix',
    chemin: '/prix',
    mots: 'prix officiels prix du marché tarif coût carburant essence super gasoil gaz butane bouteille courses nourriture vivrier riz huile attiéké pain baguette banane plantain manioc oignon tomate viande bœuf poisson kilo',
    detail: 'Riz, huile, pain, viande, essence et gaz',
    charger: () => import('../pages/Prix/Prix'),
  },
  {
    id: 'smig',
    nom: 'Vivre avec le SMIG',
    chemin: '/smig',
    mots: 'calcul calculer nos calculs smig smic salaire minimum vivre budget du mois fin de mois reste dépenses salaire net prime de transport cnps cmu cotisation retraite temps de travail heures taux horaire 2013 ville par ville région panier marmite',
    detail: 'Ce qui reste à la fin du mois, ville par ville',
    charger: () => import('../pages/Calculs/VivreAvecLeSmig'),
  },
  {
    id: 'cout-de-la-vie',
    nom: 'Coût de la vie',
    chemin: '/cout-de-la-vie',
    mots: 'inflation hausse budget élève étudiant famille retraite pension rentrée services coiffeur coupe tresses nattes couturier couture réparation plombier savon lessive couches bébé eau sachet crédit téléphone petites dépenses vie chère',
    detail: 'Petites dépenses, services, budget de chacun',
    charger: () => import('../pages/CoutDeLaVie/CoutDeLaVie'),
  },
  {
    id: 'manger',
    nom: 'Manger et boire',
    chemin: '/manger',
    mots: 'indice manger dehors plat plats cuisine recette repas garba attiéké poisson thon alloco pain garni café kiosque maquis garbadrome cantine resto universitaire crou',
    detail: 'Garba, plats dehors, poisson et resto universitaire',
    charger: () => import('../pages/CoutDeLaVie/Manger'),
  },
  {
    id: 'plats',
    nom: 'Plats et recettes',
    chemin: '/plats',
    mots: 'recette recettes cuisiner cuisine plat plats sauce marmite ingrédients courses kédjénou foutou graine arachide gombo tô riz gras choukouya',
    detail: 'Seize recettes, et le prix de la marmite',
    charger: () => import('../pages/Plats/Plats'),
  },
  {
    id: 'releves',
    nom: 'Nos relevés',
    chemin: '/releves',
    mots: 'relevé relever relevés enquête questionnaire sondage réponses règles méthode médiane milieu moyenne marge échantillon vendeurs terrain vérifier participer donner un prix anonyme',
    detail: 'Nos règles avant de publier un prix ou une réponse',
    charger: () => import('../pages/Releves/Releves'),
  },
  {
    id: 'lignes',
    nom: 'Lignes et gares',
    chemin: '/lignes',
    mots: 'ligne lignes bus sotra numéro gare gares car cars billet voyage métro brt train sitarail pinasse bateau avion aéroport itinéraire arrêt destination',
    detail: 'Trouver sa ligne, les cars, le métro et le train',
    charger: () => import('../pages/Transport/Lignes'),
  },
  {
    id: 'voiture',
    nom: 'Voiture, moto et permis',
    chemin: '/voiture',
    mots: 'voiture moto tricycle permis auto-école péage autoroute pont route goudron carte grise plaque assurance visite technique vignette douane occasion infraction points',
    detail: 'Le permis, l’achat, les papiers et les péages',
    charger: () => import('../pages/Transport/Voiture'),
  },
  {
    id: 'medias',
    nom: 'Médias et réseaux',
    chemin: '/medias',
    mots: 'réseaux sociaux facebook instagram tiktok influenceur créateur télé télévision tnt chaîne radio journal journaux presse audience haca',
    detail: 'Réseaux sociaux, télé, radio et journaux',
    charger: () => import('../pages/Telephone/Medias'),
  },
  {
    id: 'transport',
    nom: 'Prix des trajets',
    chemin: '/transport',
    mots: 'transport ticket abonnement monpass gbaka wôrô woro taxi compteur communal moto aéroport bateau trajet tarif heure de pointe part du salaire budget',
    detail: 'Bus, gbaka, wôrô-wôrô, taxi et moto-taxi',
    charger: () => import('../pages/Transport/Transport'),
  },
  {
    id: 'temps-de-trajet',
    nom: 'Temps de trajet',
    chemin: '/temps-de-trajet',
    mots: 'transport trajet temps durée minutes attente attendre arrêt gare embouteillage bouchon heure de pointe chronomètre pont',
    detail: "En route, à l'arrêt, dans les bouchons",
    charger: () => import('../pages/Transport/TempsDeTrajet'),
  },
  {
    id: 'education',
    nom: 'École et examens',
    chemin: '/education',
    mots: 'éducation école examens résultats réussite cepe bepc bac baccalauréat brevet certificat élèves admis drena collège lycée primaire maternelle enseignants rentrée fournitures écolage scolarité prix coût cantine',
    detail: 'Prix d’une année, examens, écoles et élèves',
    charger: () => import('../pages/Education/Education'),
  },
  {
    id: 'etudes',
    nom: 'Études et formation',
    chemin: '/etudes',
    mots: 'études université fac inscription bourse étudiant chambre cité technique formation professionnelle apprendre métier bts lire écrire alphabétisation',
    detail: 'Université, bourses, technique, savoir lire',
    charger: () => import('../pages/Education/Etudes'),
  },
  {
    id: 'concours',
    nom: 'Concours',
    chemin: '/concours',
    mots: 'concours fonction publique fonctionnaire ena infas cafop police gendarmerie armée douane eaux et forêts inphb candidat épreuve corps habillé recrutement',
    detail: 'Qui peut se présenter, le prix, les places',
    charger: enDonnees('concours'),
  },
  {
    id: 'quartier',
    nom: 'Mon quartier',
    chemin: '/quartier',
    mots: 'quartier rue voisinage distance à pied marcher marche école pharmacie arrêt coupure courant eau ordures poubelles bruit nuisance éclairage lampadaire inondation pluie réseau vitesse internet débit carnet',
    detail: 'Tout à pied, coupures, bruit, ordures et réseau',
    charger: () => import('../pages/Quartier/Quartier'),
  },
  {
    id: 'telephone',
    nom: 'Téléphone et internet',
    chemin: '/telephone',
    mots: 'portable mobile cellulaire smartphone puce sim réseau 4g 5g fibre wifi connexion data giga forfait pass orange mtn moov wave starlink mobile money transfert appel sms numérique opérateur',
    detail: 'Opérateurs, forfaits, argent mobile et réseau',
    charger: () => import('../pages/Telephone/Telephone'),
  },
  {
    id: 'logement',
    nom: 'Logement',
    chemin: '/logement',
    mots: 'maison appartement studio chambre loyer louer location bail caution avance propriétaire locataire agence logement social déguerpissement',
    detail: 'Louer, le bail, comment on habite',
    charger: () => import('../pages/Logement/Logement'),
  },
  {
    id: 'terrain',
    nom: 'Terrain et construction',
    chemin: '/terrain',
    mots: 'terrain parcelle lot lotissement foncier acd adu titre foncier notaire géomètre construire maison villa ciment permis de construire architecte maçon devis',
    detail: 'Acheter un terrain, les papiers, bâtir',
    charger: () => import('../pages/Terrain/Terrain'),
  },
  {
    id: 'eau-et-courant',
    nom: 'Eau et courant',
    chemin: '/eau-et-courant',
    mots: 'eau potable robinet sodeci puits toilettes assainissement énergie électricité courant cie facture compteur prépayé coupure délestage barrage solaire bois cuisine frigo kilowattheure',
    detail: 'Ta facture, les coupures, le robinet',
    charger: () => import('../pages/Logement/EauEtCourant'),
  },
  {
    id: 'travail',
    nom: 'Emploi et salaires',
    chemin: '/travail',
    mots: 'travail emploi chômage chômeurs métiers boulot salaire salaires paie smig fonctionnaires informel',
    detail: 'Emploi, chômage, salaires du public et du privé',
    charger: () => import('../pages/Travail/Travail'),
  },
  {
    id: 'fiches-metiers',
    nom: 'Métiers',
    chemin: '/les-metiers',
    mots: 'métier métiers fiche paie salaire instituteur professeur infirmier sage-femme médecin policier gendarme douanier greffier comptable développeur informatique ingénieur électricien soudeur plombier frigoriste caissier vigile apprentissage',
    detail: 'Ce qu’on fait, les études, la paie',
    charger: enDonnees('fiches-metiers'),
  },
  {
    id: 'droits-au-travail',
    nom: 'Droits au travail',
    chemin: '/droits-au-travail',
    mots: 'droit droits travail contrat cdd cdi essai heures supplémentaires congé maternité préavis licenciement renvoi inspection salaire impayé patron employeur',
    detail: 'Contrat, heures, congés, préavis, recours',
    charger: enDonnees('droits-au-travail'),
  },
  {
    id: 'metiers',
    nom: 'La débrouille',
    chemin: '/metiers',
    mots: 'métier métiers débrouille petit boulot informel gagner par jour vendeuse garba attiéké coiffeuse tresseuse couturier couturière tailleur gérant cabine mobile money apprenti chauffeur gbaka mototaxi livreur coursier mécanicien garagiste maçon manœuvre cireur ménage nounou servante boutiquier',
    detail: 'Quinze métiers, ce qui rentre et ce qui reste',
    charger: () => import('../pages/Metiers/Metiers'),
  },
  {
    id: 'entreprises',
    nom: 'Entreprises',
    chemin: '/entreprises',
    mots: 'entreprise société informel secteur commerce patron entrepreneur créer création investir',
    detail: 'Combien, où, dans quoi, et ce qui les freine',
    charger: () => import('../pages/Travail/Entreprises'),
  },
  {
    id: 'agriculture',
    nom: 'Agriculture',
    chemin: '/agriculture',
    mots: 'champs champ planteur planteurs paysan producteur récolte cacao café anacarde cajou hévéa caoutchouc latex coton plantation bord champ prix kilo campagne',
    detail: 'Cacao, café, anacarde, hévéa et coton',
    charger: () => import('../pages/Agriculture/Agriculture'),
  },
  {
    id: 'commerce-exterieur',
    nom: 'Commerce avec le monde',
    chemin: '/commerce-exterieur',
    mots: 'commerce extérieur import export importations exportations importer exporter vendre acheter ventes achats douane port client fournisseur pays étranger chine france suisse balance commerciale excédent or pétrole riz',
    detail: 'Ce que le pays vend et achète au monde',
    charger: () => import('../pages/Commerce/Commerce'),
  },
  {
    id: 'economie',
    nom: 'Économie',
    chemin: '/economie',
    mots: 'argent pays richesse pib croissance inflation prix hausse vie chère dette budget état impôts déficit dollar dévaluation franc cfa agriculture industrie services calcul nos calculs journée du pays depuis minuit par minute seconde chrono moyenne par jour par personne par habitant partager',
    detail: 'Richesse, budget, dette, par jour et par personne',
    charger: () => import('../pages/Economie/Economie'),
  },
  {
    id: 'population',
    nom: 'Habitants',
    chemin: '/population',
    mots: 'population habitants recensement rgph démographie âge jeunes hommes femmes sexe ménages famille région ville densité naissance natalité fécondité espérance vie mortalité décès évolution croissance',
    detail: 'Combien, quel âge, où, et comment ça change',
    charger: () => import('../pages/Population/Population'),
  },
  {
    id: 'peuples',
    nom: 'Peuples et langues',
    chemin: '/peuples',
    mots: 'langues parler peuples ethnies religions nationalités étrangers prénoms cultures nouchi argot',
    detail: 'Langues, nouchi, prénoms, religions',
    charger: () => import('../pages/Population/Peuples'),
  },
  {
    id: 'famille',
    nom: 'Famille et solidarité',
    chemin: '/famille',
    mots: 'famille solidarité tontine épargne cotisation aide parents village diaspora transfert mariage dot baptême funérailles obsèques morgue',
    detail: 'Tontine, aide, mariage et funérailles',
    charger: () => import('../pages/Famille/Famille'),
  },
  {
    id: 'numeros-utiles',
    nom: 'Urgences et numéros',
    chemin: '/numeros-utiles',
    mots: 'numéros utiles urgence secours téléphone appeler police pompiers samu ambulance gendarmerie sécurité numéro vert gestes qui sauvent premiers secours étouffement brûlure violence femme battue viol',
    detail: 'Qui appeler, les gestes qui sauvent, violences',
    charger: () => import('../pages/NumerosUtiles/NumerosUtiles'),
  },
  {
    id: 'demarches',
    nom: 'Papiers',
    chemin: '/demarches',
    mots: 'démarches papiers pièces administration mairie carte identité cni passeport acte naissance extrait nationalité permis conduire mariage décès casier judiciaire carte grise légaliser',
    detail: 'Dix papiers : quoi apporter, prix et délai',
    charger: () => import('../pages/Demarches/Demarches'),
  },
  {
    id: 'droits',
    nom: 'Tes droits',
    chemin: '/droits',
    mots: 'droit droits loi problème litige plainte porter plainte garde à vue police amende héritage succession voisin propriétaire médiateur procureur dispute conflit',
    detail: 'Un problème : le premier geste, où aller',
    charger: enDonnees('droits'),
  },
  {
    id: 'justice',
    nom: 'Justice',
    chemin: '/justice',
    mots: 'justice tribunal juge procès avocat notaire huissier cour d’appel prison détenus aide judiciaire e-justice',
    detail: 'Tribunaux, avocats, aide gratuite, prisons',
    charger: enDonnees('justice'),
  },
  {
    id: 'partir',
    nom: "Partir à l'étranger",
    chemin: '/partir',
    mots: 'étranger visa schengen france voyage voyager émigrer immigration diaspora campus france étudier ailleurs travailler à l’étranger pays sans visa retour',
    detail: 'Visas, études, travail et pièges',
    charger: enDonnees('partir'),
  },
  {
    id: 'soins',
    nom: 'Se soigner',
    chemin: '/se-soigner',
    mots: 'se soigner soin santé docteur médecin consultation accouchement césarienne analyse cmu assurance maladie attente hôpital plantes',
    detail: 'Prix des soins, attente, accouchement et CMU',
    charger: () => import('../pages/Soins/Soins'),
  },
  {
    id: 'maladies',
    nom: 'Maladies et vaccins',
    chemin: '/maladies',
    mots: 'maladie maladies palu paludisme test tdr vaccin vaccins vaccination moustiquaire fièvre symptôme signe soigner éviter typhoïde diabète tension vih',
    detail: 'Vingt et une maladies, palu, tests et vaccins',
    charger: () => import('../pages/Soins/Maladies'),
  },
  {
    id: 'avoir-un-enfant',
    nom: 'Avoir un enfant',
    chemin: '/avoir-un-enfant',
    mots: 'grossesse enceinte accoucher accouchement naissance bébé nouveau-né sein allaiter contraception pilule planning familial préservatif avortement',
    detail: 'Grossesse, naissance, bébé et contraception',
    charger: enDonnees('avoir-un-enfant'),
  },
  {
    id: 'rester-en-forme',
    nom: 'Rester en forme',
    chemin: '/rester-en-forme',
    mots: 'forme santé mentale dépression stress suicide bien manger poids obésité sport bouger alcool tabac cigarette drogue kadhafi',
    detail: 'Le moral, bien manger, bouger, arrêter',
    charger: enDonnees('rester-en-forme'),
  },
  {
    id: 'securite',
    nom: 'Sécurité et secours',
    chemin: '/securite',
    mots: 'sécurité secours accident route moto danger peur police gendarmerie pompiers urgence quartier nuit',
    detail: 'Accidents de la route, danger ressenti et secours',
    charger: () => import('../pages/Securite/Securite'),
  },
  {
    id: 'villes',
    nom: 'Villes',
    chemin: '/villes',
    mots: 'grandes villes san-pédro korhogo daloa man bouaké yamoussoukro ville port montagne coton cacao région',
    detail: 'Bouaké, San-Pédro, Korhogo, Daloa, Man…',
    charger: () => import('../pages/GrandesVilles/GrandesVilles'),
  },
  {
    id: 'elections',
    nom: 'Élections',
    chemin: '/elections',
    mots: 'vie publique élections élection vote voter électeur bureau de vote bulletin président présidentielle député députés législatives assemblée nationale parti partis politique rhdp pdci fpi rdr cei commission électorale référendum constitution participation abstention',
    detail: 'Résultats, Assemblée, liste électorale, voter',
    charger: () => import('../pages/ViePublique/Elections'),
  },
  {
    id: 'qui-fait-quoi',
    nom: 'Qui fait quoi',
    chemin: '/qui-fait-quoi',
    mots: 'vie publique sénat maire mairie région conseil municipal état confiance corruption démocratie liberté presse femmes élues',
    detail: 'Mairie, région, État, et la confiance des gens',
    charger: () => import('../pages/ViePublique/QuiFaitQuoi'),
  },
  {
    id: 'musique',
    nom: 'Musique et cinéma',
    chemin: '/musique',
    mots: 'culture musique danse zouglou coupé-décalé reggae rap artiste chanteur concert festival primud burida cinéma film',
    detail: 'Genres, artistes, concerts, festivals et films',
    charger: () => import('../pages/Culture/MusiqueEtCinema'),
  },
  {
    id: 'sport',
    nom: 'Sport',
    chemin: '/sport',
    mots: "sport foot football éléphants can coupe d'afrique coupe du monde champion clubs stades médailles jeux olympiques basket handball rugby",
    detail: 'Éléphants, clubs, médailles et stades',
    charger: () => import('../pages/Culture/Sport'),
  },
  {
    id: 'traditions',
    nom: 'Fêtes et traditions',
    chemin: '/traditions',
    mots: 'culture histoire fêtes jours fériés calendrier patrimoine unesco masque pagne tradition noms des quartiers dates capitale indépendance drapeau',
    detail: 'Jours fériés, fêtes, patrimoine et histoire',
    charger: () => import('../pages/Culture/Traditions'),
  },
  {
    id: 'nature',
    nom: 'Nature et climat',
    chemin: '/nature',
    mots: 'météo temps pluie saison chaleur température harmattan réchauffement climatique air pollution poussière co2 carbone forêt déforestation arbres bois parc national réserve animaux éléphant chimpanzé fleuve rivière lac lagune mer montagne environnement inondation',
    detail: 'Pluie, chaleur, forêt, parcs, animaux et fleuves',
    charger: () => import('../pages/Nature/Nature'),
  },
];

export type Sujet = EntreeDomaine | PagePratique;

/** Tous les sujets, dans le menu ou non. */
export const SUJETS: readonly Sujet[] = [...REGISTRE, ...PRATIQUES];

/** Les pages d'une famille, dans l'ordre du menu. */
export const pagesDe = (f: Famille): Sujet[] => f.pages.map((id) => SUJETS.find((s) => s.id === id)!);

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
export const CHEMIN_BESOINS = '/besoins';
export const CHEMIN_URGENCES = '/numeros-utiles';

/** Les grandes villes qui ont leur carte. Pour en ajouter une : une entrée ici, et outils/ville.py. */
export const VILLES = [
  { id: 'bouake', nom: 'Bouaké', region: 'gbeke', departement: 'bouake' },
  { id: 'yamoussoukro', nom: 'Yamoussoukro', region: 'yamoussoukro', departement: 'yamoussoukro' },
] as const;
/** La page d'une ville : « /villes/bouake ». */
export const cheminVille = (id: string) => `/villes/${id}`;
