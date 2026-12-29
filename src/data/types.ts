/** A terrain, B deux sources, C une source, D ancien ou douteux. */
export type Fiabilite = 'A' | 'B' | 'C' | 'D';

/** Ce que porte toute fiche, quel que soit le domaine. */
export interface Fiche {
  id: string;
  statut: string;
  fiabilite: Fiabilite;
  source: string;
  collecte_le: string;
  verifie_le: string | null;
  telephone: string | null;
}

export interface Agence extends Fiche {
  banque: string;
  agence: string;
  quartier: string;
  adresse: string | null;
}

export interface Banque {
  sigle: string;
  nom: string;
  guichets_abidjan: number | null;
  guichets_interieur: number | null;
  commune_siege: string | null;
  adresse_siege: string | null;
}

export interface Pharmacie extends Fiche {
  nom: string;
  commune: string;
  quartier: string | null;
  adresse: string | null;
}

export interface TerritoirePharmacies {
  nom: string;
  type: 'Commune' | 'Région';
  pharmacies: number | null;
  population: number | null;
}

export interface Magasin extends Fiche {
  enseigne: string;
  magasin: string;
  groupe: string;
  ville: string | null;
  zone: 'Abidjan' | 'Intérieur' | null;
}

export interface Enseigne {
  groupe: string;
  enseigne: string;
  magasins: number;
  date: string;
}

export interface Etablissement extends Fiche {
  nom: string;
  type: string;
  ville: string;
  zone: 'Abidjan' | 'Intérieur';
}

export interface AnneeSante {
  annee: string;
  centres: number | null;
  hopitaux_generaux: number;
  chr: number;
  chu: number;
  /** Part de la population à moins de 5 km d'un centre, en %. */
  proximite: number;
}

export interface TerritoireSante {
  nom: string;
  type: 'District sanitaire' | 'Région sanitaire';
  etablissements_prives: number;
  population: number | null;
}

/** Nombres partagés par plusieurs domaines, ou qui ne viennent pas d'une liste. */
export interface Reperes {
  population: { source: string; date: string; pays: number; abidjan: number; communes: Record<string, number> };
  sante_privee: {
    source: string;
    date: string;
    nature: { nom: string; nombre: number }[];
    enregistrement: Record<'tous' | 'medicaux', { oui: number; non: number }>;
    personnel: { nom: string; temps_plein: number; temps_partiel: number }[];
  };
}

/** Une statistique donnée pour chaque commune. */
export interface IndicateurCommune {
  id: string;
  nom: string;
  unite: string;
  /** Écrit après le nombre : « % », « F ». */
  suffixe: string;
  decimales: number;
  /** Vrai : valeurs inventées, en attendant les vraies. Le site écrit « Exemple » à côté. */
  fictif: boolean;
  /** Obligatoires dès que `fictif` est faux. */
  source: string | null;
  date: string | null;
  /** Ce qu'il faut savoir avant de comparer. */
  limite?: string;
  /** null ou absente : « n.d. ». */
  valeurs: Record<string, number | null>;
}

export interface ThemeCommune {
  id: string;
  nom: string;
  dessin: string;
  indicateurs: IndicateurCommune[];
}

export type Point = [lon: number, lat: number];
/** Premier point puis écarts (est, nord, est, nord…), en cent-millièmes de degré. */
export type Rue = number[];

/** Les petites rues d'une commune, chargées seulement quand on s'en approche. */
export interface RuesCommune {
  source: string;
  licence: string;
  date: string;
  rues: Rue[];
}

/** Un quartier appartient à une seule commune. */
export interface QuartierCarte {
  /** n, w ou r, suivi du numéro OpenStreetMap. */
  id: string;
  nom: string;
  commune: string;
  genre: 'quartier' | 'village' | 'cite' | 'hameau';
  /** Où poser le nom. */
  lon: number;
  lat: number;
  /** Autres orthographes du même nom. */
  autres?: string[];
  /** Le grand quartier qui le contient. */
  dans?: string;
  /** Contour relevé sur OpenStreetMap. */
  trace?: Point[][];
  /** Sans contour : les pâtés de maisons proches de son point, à 800 m au plus. */
  zone?: Point[][];
  /** Sans point à lui : placé au milieu de ces lieux, qui portent son nom. */
  appuis?: string[];
}

/** Lieu public : police, secours, santé, marché, gare, école, mairie. */
export interface ServiceCarte {
  id: string;
  type: 'commissariat' | 'gendarmerie' | 'pompiers' | 'chu' | 'hopital' | 'centre' | 'clinique' | 'grandmarche' | 'marche' | 'gare' | 'lagunaire' | 'arret' | 'mairie' | 'universite' | 'ecole' | 'pharmacie' | 'banque' | 'magasin';
  nom: string;
  /** Numéro d'arrondissement de police. */
  numero?: number;
  commune: string;
  lon: number;
  lat: number;
  /** Mètres entre deux positions données par la même source : la place est à vérifier. */
  doute?: number;
  /** Une deuxième source confirme que ce lieu existe. */
  deux?: boolean;
  /** Ce que la presse dit de son état. */
  note?: { texte: string; source: string; lien: string };
}

/** La carte d'Abidjan ou d'une grande ville. Écrite par outils/abidjan.py et outils/ville.py. */
export interface CarteAbidjan {
  source: string;
  licence: string;
  date: string;
  /** Surfaces en km², calculées sur le tracé. `terre` exclut la lagune et la mer. */
  communes: { nom: string; superficie: number; terre: number; trace: Point[] }[];
  eau: Point[][][];
  parc: Point[][];
  aeroport: Point[];
  routes: Record<'rapide' | 'principale' | 'rue' | 'rail', Rue[]>;
  ponts: { nom: string; lon: number; lat: number }[];
  quartiers: QuartierCarte[];
  /** Bâtiments connus, dessinés à leur place. */
  reperes: { dessin: string; nom: string; lon: number; lat: number }[];
  services: ServiceCarte[];
}

export interface CarteVille extends CarteAbidjan {
  id: string;
  nom: string;
  region: string;
  departement: string;
  cours: Record<'river' | 'stream', Rue[]>;
  noms_eau: { nom: string; lon: number; lat: number }[];
  /** Les quartiers que cite une autre source. `carte` : leur nom sur la carte, null s'ils n'y sont pas. */
  cites: { source: { nom: string; adresse: string; date: string }; noms: { nom: string; carte: string | null }[] };
}

/** Lieux nombreux, chargés seulement quand on les demande. */
export interface PointsAbidjan {
  source: string;
  licence: string;
  date: string;
  points: ServiceCarte[];
}

/** Les quartiers que le décret de 1980 donne à chaque commune. */
export interface Decret {
  source: string;
  lien: string;
  note: string;
  /** `carte` : nom sur la carte, « commune » ou « parc ». null : pas placé. */
  communes: Record<string, { nom: string; carte: string | null }[]>;
}

/** Une donnée isolée, qui n'a pas encore de domaine à elle. */
export interface PetiteDonnee {
  id: string;
  theme: string;
  valeur: number;
  unite: string | null;
  texte: string;
  source: string | null;
  date: string | null;
  fiabilite: Fiabilite;
}

/** Un numéro de téléphone que tout le monde peut appeler. */
export interface NumeroUtile {
  id: string;
  groupe: string;
  nom: string;
  numero: string;
  /** Autres numéros du même service. */
  autres: string[];
  quand: string;
  /** null : aucune source ne le dit. */
  cout: string | null;
  horaires: string | null;
  remarque: string | null;
  sources: { nom: string; adresse: string; date: string | null }[];
  fiabilite: Fiabilite;
  collecte_le: string;
  verifie_le: string | null;
}

/** Une situation précise : première demande, renouvellement, perte… */
export interface CasDemarche {
  id: string;
  nom: string;
  /** `si` : seulement dans ce cas. `vers` : le cas qui explique comment obtenir cette pièce. */
  pieces: { texte: string; si: string | null; vers: string | null }[];
  /** En francs CFA. 0 : gratuit. null : aucune source ne le dit. */
  montant: number | null;
  detail_montant: string | null;
  delai: string | null;
  lieu: string;
  etapes: string[];
  /** Le site où commencer, s'il existe. */
  service: { nom: string; adresse: string } | null;
  remarque: string | null;
  sources: { nom: string; adresse: string; date: string | null }[];
  fiabilite: Fiabilite;
  collecte_le: string;
  verifie_le: string | null;
}

export interface Demarche {
  id: string;
  nom: string;
  /** Autres mots pour la recherche. */
  mots: string;
  cas: CasDemarche[];
}

/** D'où vient un prix, et pour quand il vaut. */
export interface PreuvePrix {
  debut: string;
  /** null : jusqu'au prochain texte. */
  fin: string | null;
  sources: { nom: string; adresse: string; date: string | null }[];
  fiabilite: Fiabilite;
  collecte_le: string;
  verifie_le: string | null;
}

/** `donnees/fiches/<série>.json`. Une fiche de plus : un objet de plus dans `fiches`. */
export interface FichierDeFiches extends Omit<PreuvePrix, 'sources'> {
  /** Chaque source une seule fois, sous un nom court. */
  sources: Record<string, PreuvePrix['sources'][number]>;
  fiches: {
    id: string;
    nom: string;
    phrase: string;
    groupe: string;
    mots: string;
    /** Les trois faits de la série, dans l'ordre. null : on ne sait pas. */
    faits: ({ valeur: string; detail?: string; sources?: string[] } | null)[];
    /** Deux ou trois petits blocs. */
    blocs: { titre: string; texte?: string; lignes?: [string, string][]; etapes?: string[]; sources?: string[] }[];
    /** Les noms courts des sources. Un fait ou un bloc peut en nommer d'autres. */
    sources: string[];
    /** Quand la fiche ne suit pas le reste du fichier. */
    fiabilite?: Fiabilite;
    debut?: string;
  }[];
}

/** Un bloc d'une page, écrit en données. Un de ses contenus au moins : `gros`, `texte`, `parts`, `lignes` ou `etapes`. */
export interface BlocDeSujet {
  /** Son ancre dans la page. */
  id: string;
  titre: string;
  /** Le chiffre qu'on retient. */
  gros?: { valeur: string; phrase: string };
  texte?: string | string[];
  /** Des barres : [nom, valeur, détail]. */
  parts?: { titre: string; unite: string; max?: number; lignes: [nom: string, part: number | null, detail?: string][] };
  lignes?: [nom: string, valeur: string][];
  /** Des valeurs année par année, à partir de `depuis`. null : n.d. cette année-là. */
  courbe?: { unite: string; depuis: number; series: [nom: string, valeurs: (number | null)[]][] };
  etapes?: string[];
  /** « {r} » dans la phrase laisse sa place au résultat de `compte`, « 10747 / 365 ». */
  calcul?: { phrase: string; compte: string };
  /** [texte, adresse] */
  lien?: [string, string];
  /** Toute la largeur. */
  large?: boolean;
  /** Les mots de tous les jours, pour la recherche. */
  mots?: string;
  sources: string[];
  fiabilite?: Fiabilite;
  debut?: string;
}

/** Les recettes des plats du pays, et les prix que le bulletin du marché ne donne pas. */
export interface Recettes extends Omit<PreuvePrix, 'sources'> {
  sources: Record<string, PreuvePrix['sources'][number]>;
  /** Le prix d'un kilo ou d'un litre, à Abidjan. */
  prix: { id: string; nom: string; prix: number; unite: 'kg' | 'L'; source: string }[];
  recettes: {
    /** L'identifiant de sa fiche. */
    plat: string;
    source: string;
    /** Pour combien de personnes. null : la recette ne le dit pas, nous comptons six. */
    pour: number | null;
    /** [produit, kilos ou litres] */
    ingredients: [produit: string, quantite: number][];
    etapes: string[];
    note: string;
  }[];
}

/** `donnees/sujets/<page>.json`. */
export interface FichierDeSujet extends Omit<PreuvePrix, 'sources'> {
  /** Chaque source une seule fois, sous un nom court. */
  sources: Record<string, PreuvePrix['sources'][number]>;
  /** Pour une page faite tout entière de ces blocs. */
  page?: { titre: string; phrase: string; voisines: [string, string, string] };
  /** Les paragraphes de la méthode : [titre, texte]. */
  methode: [string, string][];
  /** Les mots compliqués. */
  mots?: { id: string; nom: string; texte: string }[];
  parties: { id: string; titre: string; blocs: BlocDeSujet[] }[];
}

export interface CompteurElectrique {
  id: string;
  nom: string;
  kva: number;
  /** Par période de 2 mois, taxes comprises. */
  prime: number;
  prime_par_kva: boolean;
  /** Kilowattheures au premier prix, par période de 2 mois. */
  seuil: number;
  seuil_par_kva: boolean;
  premiere: number;
  ensuite: number;
  /** Au-delà, l'abonné change de tarif. */
  plafond: number | null;
  /** Électrification rurale et redevance RTI. */
  taxes: { fixe: number; par_kwh: number };
}

/** En mètres cubes par trimestre. `jusqua` null : sans limite. */
export interface TrancheEau {
  id: string;
  jusqua: number | null;
  montant: number;
  avec_assainissement: number | null;
}

/** Tous les montants sont en francs CFA. */
export interface PrixOfficiels {
  carburant: PreuvePrix & { produits: { id: string; nom: string; mots: string; montant: number; historique: { depuis: string; montant: number }[] }[] };
  gaz: PreuvePrix & { bouteilles: { id: string; kilos: number; montant: number }[] };
  smig: PreuvePrix & { montant: number; avant: number; texte: string };
  electricite: PreuvePrix & { compteurs: CompteurElectrique[]; ordures: { abidjan: number; ailleurs: number } };
  eau: PreuvePrix & { /** Facturés même si on consomme moins. */ minimum: number; tranches: TrancheEau[] };
}

/** Jusqu'où une équipe est allée. Les trois derniers : elle n'a pas joué. */
export type Parcours = 'champions' | 'finalistes' | 'troisiemes' | 'quatriemes' | 'quarts' | 'huitiemes' | 'seiziemes' | 'groupes' | 'non-qualifies' | 'exclus' | 'non-inscrits';

export interface EditionCan {
  annee: number;
  /** L'année de la finale : la CAN 2023 s'est jouée en 2024. */
  finie: number;
  /** « au Sénégal ». */
  ou: string;
  resultat: Parcours;
  /** null : l'équipe n'a pas joué. Un match gagné ou perdu aux tirs au but compte comme nul. */
  bilan: { gagnes: number; nuls: number; perdus: number; pour: number; contre: number } | null;
  finale: { contre: string; score: string; /** null : gagnée ou perdue sans tirs au but. */ tirs: string | null } | null;
}

export interface JourFerie {
  id: string;
  nom: string;
  /** Une date par année connue. */
  dates: string[];
  /** Le jour dépend de la lune : il est annoncé peu avant. */
  lune: boolean;
  /** Le lundi est chômé aussi si la fête tombe un dimanche. */
  lendemain: boolean;
  mots: string;
}

export interface Bien {
  id: string;
  nom: string;
  genre: 'lieu' | 'savoir';
  /** L'année où l'UNESCO l'a inscrit. */
  annee: number;
  ou: string;
  texte: string;
  mots: string;
}

export interface Medaille {
  id: string;
  jeux: 'olympiques' | 'paralympiques';
  annee: number;
  ville: string;
  metal: 'or' | 'argent' | 'bronze';
  sport: string;
  epreuve: string;
}

export type FamilleDeMusique = 'pionniers' | 'reggae' | 'zouglou' | 'coupe-decale' | 'rap' | 'varietes';

/** `source` : l'adresse de la page qui parle de l'artiste, présente dans `artistes.sources`. `depuis` : null si on ne sait pas. */
export interface Artiste {
  id: string;
  nom: string;
  famille: FamilleDeMusique;
  sorte: 'artiste' | 'groupe';
  depuis: number | null;
  texte: string;
  source: string;
}

/** La musique. Les seuls noms de personnes du site : des noms de scène, et rien de leur vie privée. */
export interface Musique {
  musiques: PreuvePrix & { liste: { id: string; nom: string; famille: FamilleDeMusique; quand: string; ou: string; texte: string }[] };
  artistes: PreuvePrix & { liste: Artiste[] };
  frise: PreuvePrix & { dates: { annee: number; nom: string; texte: string }[] };
  /** `jauge` : les places du stade d'Ébimpé. `personnes` : ce qui est dit, jamais un comptage officiel. */
  concerts: PreuvePrix & { jauge: number; liste: { id: string; nom: string; ou: string; quand: string; personnes: number; note: string }[]; agenda: { nom: string; quand: string; ou: string }[] };
  festivals: PreuvePrix & { liste: { id: string; nom: string; ou: string; quand: string; qui: string; texte: string; mots: string }[] };
  /** `ancien` : la dernière année sous l'ancien nom, les Awards du coupé-décalé. */
  primud: PreuvePrix & { ancien: number; ors: { annee: number; nom: string }[]; palmares: { prix: string; nom: string }[] };
  maisons: PreuvePrix & { liste: { id: string; nom: string; sorte: 'monde' | 'pays' | 'avant'; depuis: number | null; texte: string }[] };
  promoteurs: PreuvePrix & { liste: { id: string; nom: string; role: 'organise' | 'vend'; texte: string }[] };
  /** En milliards de francs par an. `avant` : les créateurs payés un an plus tôt. */
  droits: SerieAnnuelle & { decembre: { montant: number; createurs: number; avant: number; femmes: number } };
  /** Des auditeurs par mois. `smig` : les écoutes par mois qu'il faut pour toucher un SMIG. */
  ecoutes: PreuvePrix & { smig: number; liste: { nom: string; auditeurs: number }[] };
}

/** Fêtes, patrimoine, sport, histoire et musique. Aucun nom de personne, sauf celui que porte un lieu et ceux de la musique. */
export interface VieCulturelle extends Musique {
  feries: PreuvePrix & { jours: JourFerie[] };
  histoire: PreuvePrix & { capitales: { nom: string; depuis: number }[]; dates: { id: string; annee: number; quand: string; nom: string; texte: string }[] };
  can: PreuvePrix & { editions: EditionCan[] };
  mondial: PreuvePrix & { editions: { annee: number; ou: string; resultat: Parcours; matchs: { contre: string; /** Nos buts d'abord. */ score: string }[] }[] };
  /** `champions` : l'identifiant du club, une année après l'autre depuis `debut_serie`. */
  championnat: PreuvePrix & { debut_serie: number; champions: string[]; clubs: { id: string; nom: string; ville: string }[] };
  coupes: PreuvePrix & { liste: { club: string; annee: number; coupe: string }[] };
  medailles: PreuvePrix & { liste: Medaille[] };
  autres: PreuvePrix & { liste: { id: string; nom: string; titre: string; quand: string }[] };
  stades: PreuvePrix & { liste: { id: string; nom: string; ville: string; places: number; mots: string }[] };
  patrimoine: PreuvePrix & { biens: Bien[] };
  fetes: PreuvePrix & { liste: { id: string; nom: string; ou: string; quand: string; texte: string; mots: string }[] };
  /** `recettes` : en milliards de francs. Les parts : des entrées, sur 100. */
  cinema: PreuvePrix & { salles: number; places: number; entrees: number; entrees_avant: number; recettes: number; billet: number; billet_avant: number; films: number; ivoiriens: number; genres: Part[]; origines: Part[] };
  nouchi: PreuvePrix & { trace: number; mots: { nom: string; sens: string }[] };
  noms: PreuvePrix & { lieux: { id: string; nom: string; texte: string }[] };
}

/** Une valeur par année, à la suite. */
export type SerieAnnuelle = PreuvePrix & { debut_serie: number; valeurs: number[] };

export interface AireProtegee {
  id: string;
  nom: string;
  genre: 'parc' | 'reserve';
  annee: number;
  hectares: number;
  ou: string;
  texte: string;
  mots: string;
}

/** Les surfaces sont en km², sauf celles des parcs, en hectares. */
export interface Nature {
  /** Douze mois, de janvier à décembre : la pluie en mm, la chaleur en °C. */
  climat: PreuvePrix & { annees: [number, number]; villes: { id: string; nom: string; pluie: number[]; chaleur: number[] }[] };
  chaleur: SerieAnnuelle;
  pluie: SerieAnnuelle;
  air: SerieAnnuelle & { repere_oms: number; monde: number };
  co2: SerieAnnuelle & { monde: number };
  foret: SerieAnnuelle & { pays: number; inventaire: { annee: number; surface: number; part: number } };
  sol: PreuvePrix & { couvertures: { id: string; nom: string; pays: number; parcs: number; classees: number; campagne: number }[] };
  parcs: PreuvePrix & { liste: AireProtegee[] };
  animaux: PreuvePrix & { observations: number; vus: { id: string; nom: string; nombre: number; mots: string }[]; especes: { id: string; nom: string; nombre: number }[] };
  /** `part` : sur 100 parcelles visitées dans le pays, combien ont cet arbre. */
  arbres: PreuvePrix & { mesures: number; especes: number; liste: { id: string; nom: string; part: number; texte: string; mots: string }[] };
  fleuves: PreuvePrix & { liste: { id: string; nom: string; km: number; texte: string }[] };
  reliefs: PreuvePrix & { liste: { id: string; nom: string; valeur: string; detail: string; mots: string }[] };
  /** Pluie tombée en 24 heures. `seuil` : au-delà, la météo parle de fortes pluies. */
  orages: PreuvePrix & { seuil: number; liste: { id: string; nom: string; mm: number }[] };
}

/** Un service et ses opérateurs. `avant` : le même jour, un an plus tôt. */
export interface ServiceTelecom {
  id: string;
  nom: string;
  unite: string;
  total: number;
  avant: number;
  operateurs: { id: string; nom: string; nombre: number; avant: number }[];
}

/** `go` : le volume en gigaoctets. `note` : comment l'acheter, si ce n'est pas par la voie habituelle. */
export interface Forfait {
  prix: number;
  go: number;
  jours: number;
  note: string | null;
}

/** `monde` : la moyenne du monde, année par année. null : inconnue. */
export type SerieEtMonde = SerieAnnuelle & { monde: (number | null)[] };

export interface Telephone {
  operateurs: PreuvePrix & { services: ServiceTelecom[] };
  wave: PreuvePrix & { comptes: number };
  lignes: SerieEtMonde;
  en_ligne: SerieEtMonde;
  maison: SerieEtMonde;
  fixe: SerieEtMonde;
  /** Sur 100 : d'abord les femmes, puis les hommes. */
  gens: PreuvePrix & { lieux: ({ id: string; nom: string } & Record<'telephone' | 'smartphone' | 'internet' | 'argent', [number, number]>)[] };
  forfaits: (PreuvePrix & { id: string; nom: string; liste: Forfait[] })[];
  /** Les frais en % du montant. null : les sources se contredisent. `maximum` : au-delà, des plafonds jouent. */
  transferts: PreuvePrix & { maximum: number; liste: { id: string; nom: string; envoi: number | null; retrait: number | null }[] };
  comptes: PreuvePrix & { annees: { annee: number; part: number; femmes: number; hommes: number }[] };
  /** `en_ligne` : sur 100 habitants, ceux qui utilisent internet. */
  couverture: PreuvePrix & { liste: { id: string; nom: string; part: number }[]; en_ligne: { ville: number; campagne: number } };
  cinq_g: PreuvePrix & { operateur: string; lieux: string[] };
  /** `mer_utilise` et `fibre_part` en %. `satellite` : des abonnements. */
  cables: PreuvePrix & { fibre_km: number; fibre_avant: number; mer_gbps: number; mer_utilise: number; fibre_part: number; satellite: number };
  debit: PreuvePrix & { mbps: number };
  /** Trois mois, pour tout le pays. L'argent est en F CFA, hors taxes. */
  usages: PreuvePrix & { minutes: number; sms: number; go_mobile: number; go_maison: number; recettes_mobile: number; secteur: number; emplois: number };
  reseaux: PreuvePrix & { liste: { id: string; nom: string; comptes: number }[] };
  numeros: PreuvePrix & { liste: { debut: string; operateur: string; mobile: boolean }[] };
}

/** Sur 100 foyers d'un lieu, combien ont chaque chose. */
export type FoyersDunLieu = { id: string; nom: string } & Record<'courant' | 'eau' | 'toilettes' | 'gaz' | 'bois' | 'frigo' | 'tele' | 'carrelage' | 'terre', number>;

/** Des loyers par mois : le bas et le haut de la fourchette. */
export type CommuneALouer = { id: string; nom: string } & Record<'studio' | 'deux' | 'trois', [number, number]>;

/** En F le mètre carré. `min` null : le bas n'est pas connu. `impots` : la valeur retenue par l'administration. */
export interface TerrainsDunLieu {
  id: string;
  nom: string;
  min: number | null;
  max: number;
  impots: number | null;
}

/** `ville` et `village` : tout à null quand la mesure ne les sépare pas. */
export type SerieDeVie = SerieEtMonde & { ville: (number | null)[]; village: (number | null)[] };

export interface Logement {
  foyers: PreuvePrix & { lieux: FoyersDunLieu[] };
  /** Sur 100 foyers. */
  statut: PreuvePrix & { proprietaires: number; liste: { nom: string; ville: number; village: number }[] };
  manque: PreuvePrix & { deficit: number; realises: number; urgence: number; objectif: number; horizon: number };
  loyers: PreuvePrix & { communes: CommuneALouer[] };
  /** `avance` et `caution` en mois, `amende` en F, `revision` en années, `restitution` en jours. */
  bail: PreuvePrix & { avance: number; caution: number; amende: number; revision: number; restitution: number };
  terrains: PreuvePrix & { lieux: TerrainsDunLieu[] };
  /** Énergie en GWh, puissance en MW, coupures en heures par an, consommation par habitant en kWh. */
  courant: PreuvePrix & {
    production: { nom: string; gwh: number }[];
    total: number;
    exporte: number;
    abonnes: number;
    abonnes_2011: number;
    localites: number;
    part_localites: number;
    part_localites_2011: number;
    puissance: number;
    puissance_2011: number;
    coupures: number;
    coupures_2010: number;
    /** Ce que l'État veut atteindre. */
    coupures_but: { annee: number; heures: number };
    par_habitant: number;
    par_habitant_monde: number;
  };
  barrages: PreuvePrix & { liste: { nom: string; fleuve: string; annee: number; mw: number }[] };
  /** `heures` : un usage courant par jour, que l'on peut changer. */
  appareils: PreuvePrix & { liste: { id: string; nom: string; watts: number; heures: number }[] };
  /** Clients fin 2025, `avant` fin 2024. Eau de l'année, en m³. */
  robinet: PreuvePrix & { zones: { id: string; nom: string; clients: number; avant: number; produit: number; facture: number }[] };
  branchement: PreuvePrix & { normal: number; social: number; delai: number };
  /** `loin` : foyers sur 100 à plus de 30 minutes aller-retour. */
  corvee: PreuvePrix & { qui: { nom: string; part: number }[]; loin: number; loin_village: number; chez_soi: number };
  evolution: Record<'courant' | 'eau' | 'toilettes' | 'cuisine' | 'barrages', SerieDeVie>;
  /** Un deux-pièces hors d'Abidjan, par mois. */
  ailleurs: PreuvePrix & { villes: { id: string; nom: string; loyer: Intervalle | null }[] };
  /** Le plus haut prix permis pour un sac. */
  ciment: PreuvePrix & { kilos: number; villes: { id: string; nom: string; sac: number }[] };
  compteurs: PreuvePrix & { a_distance: number; prepayes: number };
}

/** Une présidentielle, ou un de ses tours. `part` : % des suffrages exprimés. Jamais de nom de personne, seulement le parti. */
export interface VotePresidentiel {
  id: string;
  annee: number;
  nom: string;
  inscrits: number;
  votants: number;
  resultats: { nom: string; part: number }[];
  note: string | null;
}

export type Parti = 'RHDP' | 'indep' | 'PDCI' | 'autres' | 'FPI' | 'RDR' | 'vide';

export interface Assemblee {
  annee: number;
  total: number;
  sieges: { parti: Parti; sieges: number }[];
  note: string | null;
}

/** Qui dirige : le nombre de communes, de régions ou de sièges. `avant` null : pas de chiffre. */
export interface NiveauLocal {
  id: string;
  nom: string;
  total: number;
  avant: number;
  lignes: { nom: string; part: number; avant: number | null }[];
  note: string;
}

export interface ViePublique {
  presidentielles: PreuvePrix & { votes: VotePresidentiel[] };
  assemblee: PreuvePrix & { annees: Assemblee[] };
  /** Votants sur 100 inscrits. `oui` : % des suffrages exprimés aux référendums. */
  participation: PreuvePrix & { votes: Record<'legislatives' | 'locales' | 'referendums', { nom: string; part: number | null }[]>; oui: { annee: number; oui: number }[] };
  electeurs: PreuvePrix & { inscrits: number; hommes: number; femmes: number; lieux: number; bureaux: number; nouveaux: number };
  /** `residence` en mois. */
  inscription: PreuvePrix & { age: number; residence: number; pieces: string[] };
  organisation: PreuvePrix & { dissolution: string; projet: string };
  /** La présidentielle de 2025, dans les départements dont l'annonce donne les deux chiffres. `premier` : le score du candidat arrivé en tête. */
  departements: PreuvePrix & { liste: { nom: string; region: string; venus: number; premier: number }[] };
  /** L'année attendue, tant qu'aucune date officielle n'est donnée. */
  prochains: PreuvePrix & { votes: { nom: string; annee: number }[] };
  locaux: PreuvePrix & { niveaux: NiveauLocal[] };
  qui: PreuvePrix & { sujets: { id: string; nom: string; qui: string; detail: string }[]; conseil_min: number; conseil_max: number };
  /** Sur 100 adultes. */
  confiance: PreuvePrix & { personnes: number; institutions: { nom: string; pays: number; ville: number; village: number }[]; libre_parler: number; libre_voter: number; satisfaits: number; ecoute: number };
  /** `candidates` : la part de femmes demandée par la loi sur les listes, en %. */
  femmes: SerieEtMonde & { elues: number; sieges: number; candidates: number };
  corruption: PreuvePrix & Classement;
  presse: PreuvePrix & Classement;
  naissances: PreuvePrix & { annees: { annee: number; part: number }[]; ville: number; village: number };
}

/** Une note sur 100 et un rang dans le monde, avec ceux de l'année d'avant. */
export interface Classement {
  note: number;
  rang: number;
  pays: number;
  avant_note: number;
  avant_rang: number;
}

/** Un prix relevé dans une ville ou un marché. */
export interface ReleveMarche {
  lieu: string;
  unite: string;
  montant: number;
  date: string;
}

export interface ProduitMarche {
  id: string;
  nom: string;
  precision: string | null;
  mots: string;
  /** Par ville, en francs le kilo : le plus bas, le plus haut, le moyen. null : pas relevé. */
  prix: Record<string, [mini: number, maxi: number, moyen: number] | null>;
}

export interface PrixMarche {
  bulletin: PreuvePrix & { fin: string; villes: { id: string; nom: string; region: string }[]; produits: ProduitMarche[] };
  pain: PreuvePrix & { baguettes: { grammes: number; montant: number }[] };
  huile_raffinee: PreuvePrix & { bouteilles: { litres: number; montant: number }[] };
  huile_rouge: PreuvePrix & { releves: ReleveMarche[] };
  /** null : pas encore relevé. Même forme que l'huile rouge ensuite. */
  attieke: (PreuvePrix & { releves: ReleveMarche[] }) | null;
}

/** Des trajets au départ d'un même lieu. */
export interface TrajetsFixes {
  depart: string;
  trajets: { arrivee: string; montant: number }[];
}

/** Tous les montants sont en francs CFA. */
export interface GroupeAge {
  de: number;
  /** null : et plus. */
  a: number | null;
  hommes: number;
  femmes: number;
  total: number;
}

export interface RegionPeuplee {
  id: string;
  nom: string;
  chef_lieu: string;
  /** Abidjan et Yamoussoukro : des districts, sans région. */
  autonome: boolean;
  hommes: number;
  femmes: number;
  habitants: number;
  menages: number;
  /** Personnes par ménage. */
  taille: number;
  moins_15: number;
  /** En km². */
  superficie: number;
  /** Habitants aux recensements d'avant, dans les limites d'aujourd'hui. */
  en_1998: number;
  en_2014: number;
}

/** Une année d'estimations des Nations unies. */
export interface AnneePopulation {
  annee: number;
  habitants: number;
  /** Naissances pour 1 000 habitants. */
  natalite: number;
  /** Enfants par femme. */
  enfants: number;
  /** Décès pour 1 000 habitants. */
  deces: number;
  /** Espérance de vie, en années. */
  vie: number;
  /** Enfants morts avant 5 ans, pour 1 000 naissances. */
  avant_5_ans: number;
}

/** Le recensement. `debut` est sa date. */
/** Le découpage du pays. Les habitants des départements : l'addition de leurs sous-préfectures. */
export interface Pays extends PreuvePrix {
  districts: { id: string; nom: string; chef_lieu: string; /** null : toujours district autonome. */ supprime_le: string | null; regions: string[] }[];
  /** Par région. */
  chefs_lieux: Record<string, Point>;
  departements: { id: string; nom: string; region: string; habitants: number; en_2014: number; superficie: number; sous_prefectures: string[] }[];
  /**
   * Chaque limite une seule fois : les numéros des départements de part et d'autre (-1 : hors du pays),
   * puis le premier point et les écarts suivants, en millièmes de degré.
   */
  limites: number[][];
}

export interface Population {
  pays: PreuvePrix & { hommes: number; femmes: number; habitants: number; menages: number; taille: number; en_ville: number; densite: number };
  ages: PreuvePrix & { groupes: GroupeAge[]; non_declare: number };
  /** De la plus peuplée à la moins peuplée. */
  regions: PreuvePrix & { liste: RegionPeuplee[] };
  /** Par sous-préfecture : la ville et ses villages, de la plus peuplée à la moins peuplée. */
  villes: PreuvePrix & { liste: { nom: string; region: string; habitants: number; en_2014: number }[] };
  /** Les communes d'Abidjan qui ne sont pas dans `villes`. */
  communes: PreuvePrix & { liste: { nom: string; habitants: number }[] };
  croissance: PreuvePrix & { recensements: { annee: number; habitants: number }[]; /** Scénario moyen. */ projections: { annee: number; habitants: number }[] };
  /** Mesurés aux recensements : une valeur par année de `annees`. */
  reperes: PreuvePrix & { annees: number[]; indicateurs: { id: string; nom: string; unite: string; valeurs: number[] }[] };
  /** Sans trou, de la plus ancienne à la plus récente. */
  annees: PreuvePrix & { liste: AnneePopulation[] };
  /** Les villes sans leurs villages. Le recensement de 2021 ne les donne pas encore. */
  villes_seules: PreuvePrix & { liste: { nom: string; en_1975: number | null; en_1988: number | null; en_1998: number | null; en_2014: number }[] };
  /** Une enquête auprès de quelques personnes, pas un recensement. En % des réponses. */
  langues: PreuvePrix & { personnes: number; /** En points. */ marge: number; francais_2021: number; liste: { nom: string; mots: string; ensemble: number; ville: number; village: number | null }[] };
  /** Les prénoms baoulé selon le jour de naissance. De dimanche à samedi, comme `Date.getUTCDay()`. */
  prenoms: PreuvePrix & { jours: { jour: string; garcon: string; fille: string }[] };
  /** Les Ivoiriens par grand groupe, selon leur réponse au recensement. */
  peuples: PreuvePrix & { ivoiriens: number; liste: { id: string; nom: string; exemples: string[]; en_1998: number; en_2021: number }[]; naturalises: number; sans_precision: number };
  religions: PreuvePrix & { annees: number[]; liste: { id: string; nom: string; mots: string; valeurs: (number | null)[] }[]; catholiques: number };
  nationalites: PreuvePrix & { total: number; total_1998: number; liste: { nom: string; en_1998: number; en_2021: number }[] };
}

/** Les résultats d'un examen, en % des présents. null : pas publié. */
export interface Resultat {
  taux: number;
  filles: number | null;
  garcons: number | null;
  presents: number | null;
  admis: number | null;
}

export interface SessionExamens {
  annee: number;
  cepe: Resultat | null;
  bepc: Resultat | null;
  bac: Resultat | null;
  /** Ce qu'il faut savoir de cette année-là. */
  note?: string;
}

export interface Education {
  /** Une liste de presse : avant les brochures du ministère. */
  anciennes: PreuvePrix & { liste: SessionExamens[] };
  /** Reprend l'année qui suit `anciennes`, sans trou. */
  sessions: PreuvePrix & { liste: SessionExamens[] };
  directions: PreuvePrix & { annee: number; liste: { id: string; nom: string; cepe: Resultat; bepc: Resultat; bac: Resultat }[] };
  /** Par an, en francs. `faculte` : ce que la faculté ajoute. `boursiers` : des étudiants sur 100. `secours` : pour ceux qui n'ont pas la bourse. */
  universite: PreuvePrix & { secours: number; niveaux: { id: string; nom: string; inscription: number; bourse: number }[]; faculte: { nom: string; prix: Intervalle }[]; prive: Intervalle; boursiers: number };
  bourse_scolaire: PreuvePrix & { montant: number };
  technique: PreuvePrix & { etablissements: number; eleves: number; filles: number };
  /** Un élève placé par l'État dans un collège privé. */
  ecolage: PreuvePrix & { prix: Intervalle; souvent: number; avant: number; inscription: number };
  /** Ce que des parents disent payer pour l'année. `primaire_prive` : inscription et scolarité. `college_prive` : tout, au moins. `transport` : le car, par mois. */
  annee_ecole: PreuvePrix & { primaire_public: number; primaire_prive: number; fournitures_primaire: number; college_prive: number; transport: number };
}

export interface EcolesNiveau {
  ecoles: number | null;
  eleves: number;
  filles: number | null;
  enseignants: number;
}

/** `annee` est celle de la rentrée : 2024 pour 2024-2025. */
export interface EcolesAnnee {
  annee: number;
  maternelle: EcolesNiveau;
  primaire: EcolesNiveau;
  secondaire: EcolesNiveau;
}

interface EcolesLieu {
  ecoles: number;
  eleves: number;
  filles: number;
}

export interface EcolesRegion {
  id: string;
  nom: string;
  maternelle: EcolesLieu & { enseignants: number };
  /** `par_classe` : élèves par classe, arrondi par le ministère. */
  primaire: EcolesLieu & { enseignants: number; par_classe: number };
  secondaire: EcolesLieu & { classes: number };
  /** Nouveaux élèves de CM2 pour 100 enfants de 11 ans. */
  fin_primaire: number;
}

export interface Ecoles {
  /** Une ligne par rentrée, sans trou. */
  annees: PreuvePrix & { liste: EcolesAnnee[] };
  classes: PreuvePrix & { liste: { nom: string; niveau: 'maternelle' | 'primaire' | 'secondaire'; eleves: number }[] };
  /** `groupes` : les mêmes mesures pour tout le pays. */
  regions: PreuvePrix & { groupes: { primaire: number; secondaire: number; fin_primaire: number }; liste: EcolesRegion[] };
  /** En % des écoles primaires. */
  batiments: PreuvePrix & { liste: { nom: string; village: number; ville: number; ensemble: number }[] };
  lire: PreuvePrix & { liste: { annee: number; ensemble: number; hommes: number; femmes: number; jeunes: number }[]; centres: number; apprenants: number; femmes: number };
}

/** Les montants du pays et de l'État sont en milliards de francs CFA, les parts et les taux en %. */
export interface EconomieAnnee {
  annee: number;
  pib: number;
  par_habitant: number;
  /** Sans la hausse des prix : en francs de l'année `base`. */
  par_habitant_constant: number;
  croissance: number | null;
  inflation: number | null;
  /** Indice des prix : seul le rapport entre deux années a un sens. */
  prix: number;
  dollar: number;
  /** Absents de 1996 à 2014 : un tiers du PIB n'y est classé nulle part. */
  agriculture?: number;
  industrie?: number;
  services?: number;
  note?: string;
}

export interface EtatAnnee {
  annee: number;
  budget: number;
  /** En % du PIB, comme le déficit. */
  dette: number | null;
  dette_exterieure: number | null;
  dette_interieure: number | null;
  deficit: number;
  recettes: number | null;
  impots: number | null;
  depenses: number | null;
  investissements: number | null;
}

export interface Economie {
  annees: PreuvePrix & { base: number; prevision: { annee: number; croissance: number; inflation: number }; liste: EconomieAnnee[] };
  etat: PreuvePrix & { /** À partir de cette année, des prévisions. */ previsions_des: number; liste: EtatAnnee[] };
  /** Chaque liste fait 100. `domaines` ne compte pas la dette. */
  budget: PreuvePrix & { annee: number; total: number; vote_le: string } & Record<'ressources' | 'depenses' | 'domaines', { nom: string; part: number }[]>;
}

interface Part {
  nom: string;
  /** En %. */
  part: number;
}

/** Formelle : enregistrée, avec une vraie comptabilité. Informelle : toutes les autres. */
type ParStatut<T> = Record<'formelles' | 'informelles', T>;

export interface RegionEntreprises extends ParStatut<number> {
  id: string;
  nom: string;
  /** Entreprises pour 1 000 habitants. */
  pour_mille: number;
}

export type UniteDePaie = 'jour' | 'semaine' | 'mois' | 'chemise' | 'plein';

/** Ce qui sort. `calcul` : comment nous l'avons trouvé, si la source ne donne pas le total. */
export interface Depense extends PreuvePrix {
  nom: string;
  bas: number;
  haut: number | null;
  sens: string | null;
  par: UniteDePaie;
  ou: string;
  calcul: string | null;
}

/** Ce qu'il faut payer une fois, avant de commencer. */
export type Depart = Omit<Depense, 'par' | 'calcul'>;

export type Apprentissage = Omit<Horaire, 'heures'>;

/** Ce qui vaut pour plusieurs métiers. */
export interface SeLancer {
  /** Des années pour devenir patron ou patronne. */
  maitre: PreuvePrix & { bas: number; haut: number };
  /** Des années avant de passer l'examen de l'État. */
  examen: PreuvePrix & { ans: number };
  /** Sur 100 petites entreprises d'Abidjan, combien ont moins de `montant`. */
  capital: PreuvePrix & { part: number; montant: number };
}

/** `heures` : null quand la source ne donne pas le début ou la fin. */
export interface Horaire extends PreuvePrix {
  texte: string;
  heures: number | null;
  qui: string;
  ou: string;
}

/** Ce qu'une personne ou une étude a dit d'un métier. `debut` : la date de l'article. Jamais de nom. */
export interface Parole extends PreuvePrix {
  sorte: 'rentre' | 'reste' | 'paie';
  bas: number;
  /** null : un seul montant. */
  haut: number | null;
  sens: string | null;
  par: UniteDePaie;
  qui: string;
  ou: string;
  a_savoir: string | null;
  /** Si la somme se partage. */
  personnes?: number;
}

export interface Metier {
  id: string;
  /** Aussi le choix proposé par le questionnaire « Ton métier ». */
  nom: string;
  detail: string;
  mots: string;
  /** La famille du métier dans la liste des fiches. */
  groupe: string;
  /** Le nom de l'activité dans `travail.entreprises.activites`. */
  activite: string | null;
  /** La plus parlante d'abord. */
  paroles: Parole[];
  depenses: Depense[];
  horaires: Horaire[];
  departs: Depart[];
  apprentissages: Apprentissage[];
}

export interface Travail {
  /** `part`, `sexes` et `ages` : sur 100 personnes de 16 ans ou plus. Le reste : sur 100 personnes qui travaillent. */
  emploi: PreuvePrix & {
    periode: string;
    /** En millions. */
    personnes: number;
    part: number;
    participation: number;
    informel: number;
    salaries: number;
    deux_emplois: number;
  } & Record<'sexes' | 'ages' | 'branches' | 'statuts', Part[]>;
  chomage: PreuvePrix & { taux: number; marge: number; elargi: Record<'ensemble' | 'hommes' | 'femmes', number>; groupes: { nom: string; sorte: 'sexe' | 'age' | 'lieu'; taux: number }[] };
  periodes: PreuvePrix & { liste: { nom: string; date: string; emploi: number; chomage: number }[] };
  /** Une valeur par an depuis `debut_serie`, sur 100 personnes qui travaillent. */
  metiers: PreuvePrix & { debut_serie: number; /** Le chômage de la dernière année, calculé pour comparer les pays. */ chomage_bit: number } & Record<'agriculture' | 'industrie' | 'services', number[]>;
  /** Fonctionnaires, en francs par mois. */
  salaires: PreuvePrix & { moyen: number; median: number; minimum: number; dix_ans: number; quinze_ans: number; categories: { nom: string; montant: number }[] };
  entreprises: PreuvePrix & {
    total: number;
    formelles: number;
    emplois: ParStatut<number>;
    /** En milliards de francs par an. */
    ventes: ParStatut<number>;
    /** Dirigeantes, et dirigeants de 40 ans ou moins, en %. */
    femmes: number;
    jeunes: number;
    regions: RegionEntreprises[];
    /** `formelles` : en % du secteur. */
    secteurs: { nom: string; entreprises: number; formelles: number }[];
    /** Les dix plus courantes, sans les entreprises formelles. */
    activites: { nom: string; entreprises: number; emplois: number; ventes_mois: number }[];
    obstacles: ParStatut<Part[]>;
  };
  /** Des fourchettes de presse, en francs par mois. */
  prive: PreuvePrix & { secteurs: { nom: string; debutant: Intervalle; confirme: Intervalle }[] };
  /** En % du salaire brut. `plafond` : au-delà, la retraite ne prend plus rien. `petit_plafond` : pour le reste de ce que paie le patron. */
  cotisations: PreuvePrix & { salarie: number; patron: number; plafond: number; famille: number; maternite: number; accidents: Intervalle; petit_plafond: number; cmu: number; independant: number };
  creations: PreuvePrix & { liste: { annee: number; nombre: number }[]; /** Ce que d'autres journaux écrivent pour la dernière année. */ autres_bilans: number[] };
}

export type IdCulture = 'cacao' | 'cafe' | 'anacarde' | 'hevea' | 'coton';

export interface PrixPlanteur {
  /** « 2026-2027 », « 2026 » ou « Décembre 2026 ». */
  nom: string;
  date: string;
  /** En francs, pour un kilo. */
  prix: number;
  /** Cacao seulement : le prix de la petite récolte, d'avril à septembre. */
  suite?: number | null;
}

export interface Culture {
  id: IdCulture;
  nom: string;
  /** Une valeur par an depuis `debut_serie`, en tonnes. */
  production: PreuvePrix & { debut_serie: number; tonnes: number[] };
  prix: PreuvePrix & { liste: PrixPlanteur[] };
  /** La part de la récolte du monde, en %. */
  monde: { annee: number; part: number; rang: number };
  planteurs: { nombre: number; date: string; note: string | null };
  /** Ce qui est transformé dans le pays, en %. */
  transforme: { part: number; date: string } | null;
}

export interface Agriculture {
  cultures: Culture[];
  /** D'où viennent `monde`, `planteurs` et `transforme`. */
  filieres: PreuvePrix;
  /** Le cacao, vu dans des plantations. `rendement` : kilos par hectare et par an. `jours` : de travail par hectare et par an. `kilo` : ce qu'un kilo coûte, travail compris. */
  planteur: PreuvePrix & { plantations: number; departements: number; rendement: number; jours: number; jours_famille: number; metayers: number; couts: { nom: string; kilo: number }[] };
  /** `importe` : de la viande mangée, sur 100. `volaille` : ce que le pays produit de la volaille qu'il mange. */
  elevage: PreuvePrix & { debut_serie: number; especes: { id: string; nom: string; tetes: number[] }[]; importe: number; volaille: Intervalle };
  peche: PreuvePrix & { origines: { nom: string; tonnes: number }[]; elevage_2019: number; elevage_2024: number; couvert: number };
}

export type Sens = 'ventes' | 'achats';

export interface ProduitEchange {
  id: string;
  nom: string;
  /** En milliards de francs, une valeur par an depuis `debut_serie`. */
  montants: number[];
  /** Les premiers clients ou fournisseurs de la dernière année, en %. */
  pays: { nom: string; part: number }[];
}

export interface PaysEchange {
  id: string;
  nom: string;
  /** En milliards de francs. */
  ventes: number;
  achats: number;
  rang_client: number;
  rang_fournisseur: number;
  /** Ce qu'on lui vend, puis ce qu'on lui achète. `id` est celui du produit. */
  vendus: { id: string; montant: number }[];
  achetes: { id: string; montant: number }[];
}

export interface CommerceExterieur {
  /** En milliards de francs, une valeur par an depuis `debut_serie`. */
  annees: PreuvePrix & { debut_serie: number } & Record<Sens, number[]>;
  produits: PreuvePrix & { debut_serie: number } & Record<Sens, ProduitEchange[]>;
  /** `zones` et `voisins` : des parts, en %. */
  pays: PreuvePrix & { annee: number; liste: PaysEchange[]; zones: ({ nom: string } & Record<Sens, number>)[]; voisins: Record<Sens, number> };
}

export interface LigneWoro {
  id: string;
  nom: string;
  depart: string;
  arrets: { nom: string; montant: number | null }[];
}

export interface TrajetEnCar {
  arrivee: string;
  minutes: number;
  departs: number;
  billets: { compagnie: string; vip: boolean; montant: number }[];
}

/** Une ligne d'Abidjan, aller et retour réunis : sorte, numéro, un bout, l'autre bout, réseau ou commune, minutes. */
export type LigneNotee = [sorte: 'bus' | 'bateau' | 'gbaka' | 'woro' | 'banalise', numero: string | null, de: string, a: string, zone: string | null, minutes: number | null];

export type Lignes = PreuvePrix & { lignes: LigneNotee[] };

/** Le dessin des bus et des bateaux, dans l'ordre de `lignes` : ils y sont en tête. */
export type Traces = PreuvePrix & { traces: Point[][][] };

export interface Transport {
  tickets: PreuvePrix & { lignes: { id: string; nom: string; detail: string | null; mots: string; montant: number }[] };
  /** Le prix du ticket, numéro par numéro. `anciens` : le nom d'avant. */
  lignes_bus: PreuvePrix & { prix: { montant: number; lignes: string[] }[]; anciens: Record<string, string> };
  /** Par mois. */
  abonnements: PreuvePrix & { formules: { id: string; nom: string; montant: number }[] };
  gbaka: PreuvePrix & TrajetsFixes;
  /** Les lignes d'une commune et le prix à chaque arrêt, dans l'ordre publié. null : prix non publié. */
  woro_woro: PreuvePrix & { commune: string; lignes: LigneWoro[] };
  /** Les prix payés, dans le sens où ils nous ont été donnés. Rempli par `outils/taxis.py`. */
  taxis_cocody: PreuvePrix & { commune: string; departs: { nom: string; prix: { montant: number; vers: string[] }[] }[] };
  /** La course dans sa commune, prix national. */
  communal: PreuvePrix & { montant: number };
  /** Le même trajet, un moment ordinaire puis un moment chargé. */
  pointe: PreuvePrix & { trajets: { id: string; moyen: string; nom: string; normal: number; plus: number; quand: string }[] };
  taxi: PreuvePrix & { course: { mini: number; maxi: number }; aeroport: { nom: string; mini: number; maxi: number }[] };
  moto_taxi: PreuvePrix & { lieux: { nom: string; mini: number; maxi: number; detail: string }[] };
  /** Des billets en vente. `minutes` : la durée annoncée ; `departs` : par jour. */
  cars: PreuvePrix & { depart: string; trajets: TrajetEnCar[] };
  cars_bouake: PreuvePrix & TrajetsFixes;
  /** Les villes sans billet en vente sur internet. */
  cars_estimes: PreuvePrix & { depart: string; trajets: { arrivee: string; mini: number; maxi: number }[] };
  /** Pour une voiture, à chaque poste. */
  peages: PreuvePrix & { routes: { id: string; nom: string; postes: string[]; montant: number }[] };
}

/** Un aliment du mois, pour une personne. */
export interface Aliment {
  id: string;
  nom: string;
  unite: string;
  /** En kg par habitant et par an, d'après la FAO. null : la quantité du mois est notre exemple. */
  par_an: number | null;
  /** La quantité du mois, arrondie. */
  quantite: number;
  /** L'aliment dont on prend le prix : un produit du bulletin du marché, « pain » ou « huile ». */
  prix: string;
}

/** Nos propres relevés. Pour l'instant, seulement leurs règles. */
export interface Releves {
  regles: PreuvePrix & {
    /** `ecart` : au-delà de tant de fois le prix du milieu, ou en dessous de l'inverse, on redemande. */
    prix: { vendeurs: number; endroits: number; communes: number; ecart: number };
    /** Pour un temps de trajet : combien de fois le chronométrer, et sur combien de jours différents. */
    trajets: { nombre: number; jours: number };
    /** Pour les coupures d'une commune : combien de carnets, tenus combien de jours. `vitesses` : combien de mesures d'internet. */
    coupures: { carnets: number; jours: number; vitesses: number };
    /** À partir de combien de réponses on écrit des mots, puis un pourcentage. `groupe` : la taille du plus petit groupe détaillé. */
    reponses: { mots: number; pourcentage: number; groupe: number };
    /** En mois : jusqu'où un chiffre est à jour, puis quand il sort des calculs. */
    age: { id: string; nom: string; frais: number; retrait: number }[];
  };
}

/** Ce que propose la fiche de relevé. Les communes et les villes viennent de outils/fiche.py. */
export interface FicheDeReleve {
  produits: { id: string; nom: string; /** Exactement quoi, pour que deux personnes relèvent la même chose. */ precision: string; unite: string; famille: string }[];
  vendeurs: string[];
  communes: { nom: string; marches: string[] }[];
  villes: string[];
}

/** Un prix demandé sur place. Jamais le nom du vendeur. */
export interface Releve {
  id: string;
  produit: string;
  /** En francs, pour toute la quantité. */
  prix: number;
  quantite: number;
  /** Ou la ville, hors du District d'Abidjan. */
  commune: string;
  endroit: string;
  vendeur: string;
  /** AAAA-MM-JJ */
  date: string;
}

export interface NosReleves {
  /** Ce que nous cherchons à relever en ce moment. null : rien. */
  essai: { produit: string; communes: string[] } | null;
  releves: Releve[];
  /** « produit/commune » : les prix étonnants ont été redemandés sur place. */
  confirmes: string[];
}

/** Des temps de trajet publiés par d'autres, en minutes. */
export interface TempsDeTrajet {
  /** Un trajet en moyenne, un trajet depuis les quartiers éloignés, et les trajets d'un ménage par jour. */
  menages: PreuvePrix & { trajet: number; loin: number; par_jour: number };
  /** Chronométrés en voiture jusqu'à la sortie vers Adjamé. `libre` : calculé à la vitesse autorisée. */
  yopougon: PreuvePrix & { axes: { id: string; nom: string; metres: number; libre: number; pointe: number }[] };
  /** Cent travailleurs par ville. `vers` : combien par durée, dans l'ordre de `durees`. */
  autour: PreuvePrix & { durees: string[]; villes: { id: string; nom: string; vers: Record<string, number[]> }[] };
  /** Le 4e pont : ce qui est annoncé, et ce que racontent des usagers. */
  pont: PreuvePrix & { annonce: { plateau: number; adjame: number }; taxi: number; habitant: { avant: number; apres: number } };
  /** Le transport dans les dépenses d'une famille d'Abidjan, en %, et par jour en francs. `seuil` : au-dessus, c'est jugé trop cher. */
  part_du_budget: PreuvePrix & { moyenne: number; modestes: number; seuil: number; par_jour: number };
  /** L'attente d'un bus de la SOTRA, en moyenne. */
  attente_bus: PreuvePrix & { minutes: number };
  /** Des attentes racontées par la presse, pas des moyennes. `source` : la place dans `sources`. */
  attentes_vues: PreuvePrix & { cas: AttenteVue[]; pinasse: { minutes: number; source: number } };
}

/** « plus de », 60, « ou plus ». */
export interface AttenteVue {
  id: string;
  nom: string;
  lieu: string;
  avant: string | null;
  minutes: number;
  apres: string | null;
  /** AAAA-MM */
  quand: string;
  source: number;
}

/** Un trajet chronométré par nous. L'heure exacte reste dans le téléphone : on ne publie que le moment de la journée. */
export interface TrajetReleve {
  id: string;
  de: string;
  /** L'arrêt ou la gare, jamais une adresse. */
  depart: string;
  vers: string;
  arrivee: string;
  moyen: string;
  vehicules: number;
  /** En minutes. */
  attente: number;
  /** En minutes, changements compris. */
  route: number;
  /** En francs, pour tout le trajet. */
  prix: number;
  /** AAAA-MM-JJ */
  date: string;
  moment: string;
}

export interface NosTrajets {
  moyens: string[];
  heures: { id: string; nom: string; detail: string; debut: number; fin: number }[];
  /** Les moyens qu'on attend à un arrêt ou dans une gare. */
  attendre: string[];
  /** Les trajets à chronométrer en premier. */
  cherches: { de: string; vers: string }[];
  trajets: TrajetReleve[];
}

/** Une question fermée. Soit `choix`, soit `francs` : les tranches se calculent. */
export interface Question {
  id: string;
  question: string;
  aide?: string;
  choix?: string[];
  /** Le début de chaque tranche après la première. `zero` : la réponse « Rien ». */
  francs?: { bornes: number[]; zero?: string; autre?: string };
}

export interface Questionnaires {
  ages: string[];
  questionnaires: { id: string; nom: string; detail: string; mots: string; questions: Question[] }[];
}

export interface BudgetDuMois {
  /** `retraite` en % du salaire, `cmu` en F par personne couverte ; au-delà de `couverts` personnes, le salarié paie `cmu_entiere`. */
  paie: PreuvePrix & { retraite: number; cmu: number; cmu_entiere: number; couverts: number; /** Pas d'impôt jusqu'à ce salaire. */ sans_impot: number };
  /** Prime de transport d'un salarié du privé, en F par mois. */
  prime: PreuvePrix & { abidjan: number; /** Selon la ville. */ ailleurs: [mini: number, maxi: number] };
  aliments: PreuvePrix & { annee: number; liste: Aliment[] };
  /** La semaine légale en heures, celle des gardiens et des employés de maison, et la journée. */
  duree: PreuvePrix & { semaine: number; garde: number; jour: number };
  /** Fin 2013, juste après la hausse du SMIG ; le super est de juillet 2014. Au kilo ou au litre, le gaz à la bouteille de 6 kg. */
  en_2013: PreuvePrix & { smig: number; smig_avant: number; prix: { id: string; montant: number }[] };
}

/** Un prix lu dans la presse ou sur un site officiel. Jamais le nom du client ni du vendeur. */
export interface PrixPublie extends PreuvePrix {
  id: string;
  /** L'`id` d'un produit de `fiche.json`. */
  produit: string;
  lieu: string;
  /** En F, du plus bas au plus haut. */
  montant: [bas: number, haut: number];
  /** La source dit « environ ». */
  environ: boolean;
  quoi: string;
}

/** Un savon ou une lessive au supermarché : le prix normal, puis celui de la promotion. */
export interface ArticleAuPoids {
  id: string;
  nom: string;
  grammes: number;
  prix: number;
  promo: number;
  date: string;
}

export interface PaquetDeCouches {
  id: string;
  nom: string;
  nombre: number;
  prix: number;
  promo: number;
  vendeur: string;
}

/** Le prix affiché par un salon. Son nom n'est pas gardé. */
export interface PrixDeSalon {
  commune: string;
  prix: number;
}

/** Le vrai coût de la vie : ce qu'on paie tous les jours. */
export interface CoutDeLaVie {
  /** Le garba dans la presse, du plus récent au plus ancien. */
  publies: PrixPublie[];
  /** Le thon du garba, au kilo : le plafond à Abidjan et à plus de 300 km, le prix vraiment payé, puis le rachat au port. */
  poisson: PreuvePrix & { plafond: number; plafond_loin: number; vendu: number; vendu_le: string; rachat: number; rachat_le: string };
  /** Un repas au restaurant universitaire. */
  universite: PreuvePrix & { repas: number; lieu: string; avant: { annee: number; lieu: string; repas: number } };
  /** Le sachet vendu dans la rue, et le paquet payé par le vendeur. */
  eau: PreuvePrix & { lieu: string; sachet: number; litres: number; pack: { sachets: number; prix: number }; avant: { annee: number; sachet: number } };
  menage: PreuvePrix & { lieu: string; savons: ArticleAuPoids[]; lessive: ArticleAuPoids };
  couches: PreuvePrix & { liste: PaquetDeCouches[] };
  /** La coupe homme la moins chère de chaque salon. */
  coupes: PreuvePrix & { salons: PrixDeSalon[] };
  /** Les nattes simples, puis les tresses avec mèches (« braids »). */
  tresses: PreuvePrix & { nattes: PrixDeSalon[]; meches: PrixDeSalon[] };
  couturier: PreuvePrix & { lieu: string; chemise: [number, number]; tunique: number; tissu: [number, number] };
  /** Le prix de départ de la pièce seule, puis l'aller-retour à domicile. */
  reparation: PreuvePrix & { lieu: string; pieces: { id: string; nom: string; prix: number }[]; domicile: number };
  plombier: PreuvePrix & { lieu: string; travaux: { id: string; nom: string; montant: [number, number] }[] };
  /** Au collège public. `pret` et `achat` : les huit livres de 6e et de 5e, loués ou achetés. */
  ecole: PreuvePrix & { inscription: number; pret: number; achat: number; fournitures: number; tenue: number };
  /** `inscription` par an, en licence dans le public. */
  chambre: PreuvePrix & { double: number; seule: number };
  /** La pension de la CNPS, par mois. `proportionnelle` : pour une carrière incomplète. */
  retraite: PreuvePrix & { minimum: number; avant: number; proportionnelle: number };
  /** Part des 60 ans et plus qui touchent une retraite, en %. */
  retraites: PreuvePrix & { annee: number; part: number };
}

export type CibleAPied = 'ecole' | 'college' | 'pharmacie' | 'marche' | 'sante' | 'arret';

/** Calculé par outils/a_pied.py, en suivant les rues de la carte. */
export interface APied {
  date: string;
  metres_par_minute: number;
  /** Combien de lieux de chaque sorte la carte connaît. */
  lieux: Record<CibleAPied, number>;
  /** `milieu` : en minutes, pour la moitié des rues. `loin` : la part des rues à plus d'un quart d'heure, en %. */
  communes: { nom: string; milieu: Record<CibleAPied, number>; loin: Record<CibleAPied, number> }[];
  /** Les minutes depuis le centre du quartier. null : aucune rue de la carte n'y mène. */
  quartiers: { id: string; nom: string; commune: string; minutes: Record<CibleAPied, number | null> }[];
}

export interface Quartier {
  pluie: PreuvePrix & { communes: { nom: string; sites: number }[] };
  bruit: PreuvePrix & { depuis: string; plaintes: number; reclamations: number; contraventions: number; zones: { nom: string; plaintes: number }[]; amende: Record<'jour' | 'nuit', [number, number]> };
  ordures: PreuvePrix & { tonnes: [number, number] };
  lumiere: PreuvePrix & { connectes: number; a_changer: number };
  /** `debit` en kb/s. Le reste en % : connexions trop lentes, appels ratés, appels coupés, mauvaise voix, appels établis en moins de 6 secondes. */
  reseau: PreuvePrix & { operateurs: { id: string; nom: string; debit: number; lents: number; echecs: number; coupes: number; mauvais: number; rapides: number }[] };
}

/** Au plus bas, au plus haut. */
export type Intervalle = [number, number];

/** Les parts sont en % des adultes, sauf mention contraire. */
export interface Famille {
  /** `compte` : ont épargné en banque ou par mobile money. `tous` : ont épargné, peu importe comment. */
  tontine: PreuvePrix & { personnes: number; annees: { annee: number; part: number }[]; groupes: { nom: string; part: number }[]; emprunt: number; compte: number; tous: number };
  /** Des tontines en ligne qui ont mal fini, racontées par des victimes. */
  pertes: PreuvePrix & { personnes: number; mises: Intervalle; perdu: number[] };
  aide: PreuvePrix & { envoye: number; recu: number; etranger: number; avant: { annee: number; envoye: number; recu: number } };
  diaspora: PreuvePrix & { annees: { annee: number; milliards: number }[] };
  /** D'où viendrait l'argent d'un coup dur, en trente jours. */
  urgence: PreuvePrix & { famille: number; epargne: number; impossible: number };
  mairies: PreuvePrix & { communes: { nom: string; prix: Intervalle }[] };
  /** `repas` et `boissons` : par personne. */
  fete: PreuvePrix & { boissons: Intervalle; formules: { id: string; nom: string; salle: Intervalle; repas: Intervalle }[]; autres: { nom: string; prix: Intervalle }[] };
  /** Les droits d'auteur sur la musique : le seul prix publié pour un baptême. */
  bapteme: PreuvePrix & { bapteme: number; mariage: number };
  /** `morgue` : par jour. `familles` : deux familles, « plus de ». */
  funerailles: PreuvePrix & { morgue: number; familles: [number, number] };
  village: PreuvePrix & { lieu: string; minimum: number; cercueil: Intervalle; plus_tard: number };
  /** Le souci d'argent numéro un. */
  inquietude: PreuvePrix & { ecole: number; sante: number; mois: number; commerce: number; vieillesse: number };
}

/** Un soin et son prix, du plus bas au plus haut. */
export interface PrixDuSoin {
  id: string;
  nom: string;
  prix: Intervalle;
}

export interface NiveauDeSoin {
  id: string;
  nom: string;
  /** Le tarif d'une consultation. null : ce niveau n'en a pas. */
  generaliste: number | null;
  specialiste: number | null;
  urgences: number | null;
  /** Un lit : le prix couvre ce nombre de jours. */
  lit: { prix: Intervalle; jours: number } | null;
}

export interface SeSoigner {
  /** Les tarifs négociés pour la CMU. `part` : ce que l'assuré paie, sur 100. `accouchement` : 0, c'est gratuit. */
  public: PreuvePrix & { part: number; cotisation: number; radio: number; accouchement: number; niveaux: NiveauDeSoin[] };
  /** Le seul établissement qui publie ses tarifs. */
  prive: PreuvePrix & { commune: string; soins: PrixDuSoin[] };
  cliniques: PreuvePrix & { soins: { id: string; nom: string; jour: number; nuit: number }[]; accouchement: number; cesarienne: number; chambre: number };
  tests: PreuvePrix & { liste: (PrixDuSoin & { minutes: number })[] };
  palu: PreuvePrix & { episode: Intervalle; jours: { femmes: number; enfants: number }; transport: { femmes: number; enfants: number }; revenu: number; regions: number };
  /** Des adultes sur 100. `alles` : sont allés dans un hôpital public dans l'année. Le reste est compté parmi tous. */
  attente: PreuvePrix & { personnes: number; alles: number; longtemps: { jamais: number; une_deux: number; quelques: number; souvent: number }; difficile: number; cher: number; medicaments: number; absent: number };
  manque: PreuvePrix & { jamais: number; parfois: number; souvent: number; inquiets: number };
  trajet: PreuvePrix & { femmes: number; parts: { nom: string; part: number }[]; argent: number; distance: number };
  maternite: PreuvePrix & { pays: number; maison: number; respect: number; cesarienne: number; districts: { nom: string; part: number }[] };
  antibiotiques: PreuvePrix & { achats: number; sans: number; personnes: number; annee: number };
  /** En milliards de francs par an. */
  rue: PreuvePrix & { perte: number };
  plantes: PreuvePrix & { praticiens: number; especes: number; decrites: number };
  /** Des enfants de 6 mois à 4 ans sur 100, au microscope. */
  palu_enfants: PreuvePrix & { pays: number; ville: number; village: number; districts: Part[] };
  /** `cas` : pour 1 000 habitants. `autre_bilan` : les morts de la même année, selon une autre annonce. */
  palu_pays: PreuvePrix & { cas: number; consultations: number; morts: { avant: number; apres: number }; autre_bilan: number; moustiquaires: { avant: number; apres: number } };
  /** Des enfants de 1 an sur 100. `annees` : les vaccins de base, enquête après enquête. */
  vaccins: PreuvePrix & { base: number; aucun: number; complet: number; annees: { annee: number; part: number }[]; districts: Part[] };
  vaccin_palu: PreuvePrix & { mois: number[]; districts: number };
  cmu: PreuvePrix & { inscrits: number; part: number; soignes: number; depuis: number };
  garde: PreuvePrix & { debut_semaine: string; fin_semaine: string };
}

export interface Securite {
  route: PreuvePrix & { morts: number; blesses: number; annees: { annee: number; accidents: number; motos: number | null; morts_motos: number }[]; victimes: { nom: string; part: number }[] };
  recents: PreuvePrix & { periodes: { nom: string; accidents: number; morts: number; blesses: number; jours: number }[] };
  /** S'être senti en danger chez soi ou dans son quartier, en un an. */
  danger: PreuvePrix & { personnes: number; reponses: { nom: string; part: number }[]; groupes: { nom: string; part: number }[]; avant: { annee: number; part: number } };
  pays: PreuvePrix & { sur: number; pas_sur: number; mieux: number; moins_bien: number };
  /** `a_pied` : les zones avec un poste de police ou de gendarmerie qu'on rejoint à pied, sur 100. */
  recours: PreuvePrix & { tous: { nom: string; part: number }[]; ville: number; village: number; a_pied: { pays: number; ville: number; village: number } };
  indice: PreuvePrix & { premier: { annee: number; valeur: number }; dernier: { annee: number; valeur: number } };
}

/** Ce que les autres fichiers ne disent pas de quatre grandes villes. */
export interface GrandesVilles {
  villes: { id: string; nom: string; region: string; accroche: string; texte: string; preuve: PreuvePrix; faits: { id: string; nom: string; valeur: string }[] }[];
}

export type Coupee = 'courant' | 'eau';

/** Ce que nos carnets ont noté. L'heure exacte n'est pas gardée. */
export interface NosCoupures {
  /** Les communes par où on commence. */
  cherchees: string[];
  reseaux: string[];
  /** Un téléphone, du premier au dernier jour noté. Aucune coupure, c'est aussi une réponse. */
  carnets: { id: string; commune: string; quartier: string; du: string; au: string; coupures: { quoi: Coupee; date: string; minutes: number }[] }[];
  vitesses: { id: string; commune: string; reseau: string; date: string; mbps: number }[];
}

export interface Donnees {
  banques: { agences: Agence[]; banques: Banque[] };
  pharmacies: { pharmacies: Pharmacie[]; territoires: TerritoirePharmacies[]; villes: { nom: string; pharmacies: number }[] };
  supermarches: { magasins: Magasin[]; enseignes: Enseigne[] };
  sante: { etablissements: Etablissement[]; annees: AnneeSante[]; territoires: TerritoireSante[] };
  reperes: Reperes;
  abidjan: CarteAbidjan;
  'abidjan-points': PointsAbidjan;
  'stats-communes': ThemeCommune[];
  'decret-1980': Decret;
  'petites-donnees': PetiteDonnee[];
  'numeros-utiles': NumeroUtile[];
  demarches: Demarche[];
  'prix-officiels': PrixOfficiels;
  'prix-marche': PrixMarche;
  transport: Transport;
  pays: Pays;
  population: Population;
  education: Education;
  ecoles: Ecoles;
  economie: Economie;
  travail: Travail;
  metiers: { metiers: Metier[]; lancer: SeLancer };
  quartier: Quartier;
  famille: Famille;
  'se-soigner': SeSoigner;
  securite: Securite;
  'a-pied': APied;
  'nos-coupures': NosCoupures;
  'grandes-villes': GrandesVilles;
  agriculture: Agriculture;
  'commerce-exterieur': CommerceExterieur;
  culture: VieCulturelle;
  nature: Nature;
  telephone: Telephone;
  lignes: Lignes;
  'lignes-traces': Traces;
  logement: Logement;
  'vie-publique': ViePublique;
  'budget-du-mois': BudgetDuMois;
  recettes: Recettes;
  'cout-de-la-vie': CoutDeLaVie;
  releves: Releves;
  fiche: FicheDeReleve;
  questionnaires: Questionnaires;
  'nos-releves': NosReleves;
  'nos-trajets': NosTrajets;
  'temps-de-trajet': TempsDeTrajet;
}
