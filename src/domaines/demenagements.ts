/**
 * Les pages qui ont changé d'adresse, et les blocs partis ailleurs.
 * Un ancien lien reçu dans un message doit toujours mener à ce qu'il montrait.
 * Une ligne ne s'enlève jamais : elle s'ajoute.
 */
interface Demenagement {
  /** La page qui garde le plus de contenu : là où mène l'ancienne adresse sans bloc. */
  vers: string;
  /** Les blocs partis ailleurs, page par page. Un nom qui finit par « * » vaut pour tous ceux qui commencent ainsi. */
  blocs?: Readonly<Record<string, readonly string[]>>;
  /** Les blocs qui ont changé de nom en route. */
  ancres?: Readonly<Record<string, string>>;
  /** Les réglages qui ont changé de nom, pour certains blocs seulement. */
  reglages?: Readonly<Record<string, { avant: string; apres: string }>>;
}

const DEMENAGEMENTS: Readonly<Record<string, Demenagement>> = {
  '/culture': {
    vers: '/musique',
    blocs: {
      '/sport': ['sport', 'can', 'mondial', 'medailles', 'clubs', 'sports', 'stades', 'mot-can', 'mot-phase-de-groupes', 'mot-seiziemes', 'mot-tirs-au-but', 'mot-supercoupe'],
      '/traditions': ['traditions', 'histoire', 'annee', 'feries', 'patrimoine', 'fetes', 'dates', 'noms', 'mots', 'mot-*', 'attieke', 'balafon', 'pagne-tisse', 'zaouli', 'gbofe', 'mosquees', 'grand-bassam', 'comoe', 'tai', 'nimba', 'abissa', 'ignames', 'popo', 'masa', 'femua', 'generations'],
      '/plats': ['plats'],
      '/peuples': ['nouchi'],
    },
    ancres: { plats: 'plats-du-pays', musique: 'musiques', parler: 'cinema', traditions: 'fetes', histoire: 'dates', sport: 'can' },
  },
  '/se-soigner': { vers: '/se-soigner', blocs: { '/maladies': ['palu', 'tests', 'palu-enfants', 'palu-pays', 'vaccins'] } },
  '/education': { vers: '/education', blocs: { '/etudes': ['apres', 'universite', 'technique', 'bourse-scolaire', 'lire'] }, ancres: { apres: 'universite' } },
  '/prix-officiels': { vers: '/prix', blocs: { '/eau-et-courant': ['electricite', 'eau'], '/smig': ['smig'] }, ancres: { electricite: 'facture-courant', eau: 'facture-eau', smig: 'montant' } },
  '/prix-du-marche': { vers: '/prix' },
  '/cout-de-la-vie': { vers: '/cout-de-la-vie', blocs: { '/manger': ['dehors', 'mois', 'garba', 'plats', 'poisson', 'universite', 'indice', 'suivi', 'lire'], '/etudes': ['bourse'], '/education': ['rentree'], '/telephone': ['credit'] }, ancres: { dehors: 'mois', credit: 'usages', rentree: 'prix-annee' } },
  '/calculs': {
    vers: '/smig',
    blocs: { '/economie': ['journee', 'chrono', 'parcours', 'partage', 'une-journee', 'jour', 'rythmes', 'par-personne', 'jadis', 'argent-etat', 'etat', 'budget', 'mots', 'mot-*'] },
    ancres: { etat: 'etat-par-personne', budget: 'budget-par-jour', 'argent-etat': 'etat-par-personne' },
    reglages: { journee: { avant: 'annee', apres: 'jour' } },
  },
  '/logement': {
    vers: '/logement',
    blocs: { '/eau-et-courant': ['electricite', 'courant', 'barrages', 'appareils', 'eau', 'robinet', 'corvee', 'evolution', 'mot-kilowattheure', 'mot-watt', 'mot-delestage', 'mot-metre-cube', 'mot-branchement', 'mot-source-protegee'], '/terrain': ['terrains', 'ciment', 'mot-acd', 'mot-attestation-villageoise'] },
    ancres: { electricite: 'courant', eau: 'robinet', louer: 'loyers' },
  },
  '/transport': { vers: '/transport', blocs: { '/temps-de-trajet': ['temps', 'ta-route', 'yopougon', 'autour', 'quatrieme-pont', 'attente', 'attentes-vues', 'dix-trajets'], '/lignes': ['numeros-bus', 'cars'], '/voiture': ['peages'] }, ancres: { temps: 'ta-route' } },
  '/telephone': { vers: '/telephone', blocs: { '/medias': ['reseaux'] } },
  '/travail': {
    vers: '/travail',
    blocs: { '/entreprises': ['les-entreprises', 'entreprises', 'creations', 'secteurs', 'activites', 'region', 'densite', 'densite-titre', 'secteurs-titre', 'obstacles', 'mot-entreprise-formelle', 'mot-chiffre-affaires'] },
    ancres: { 'les-entreprises': 'entreprises' },
  },
  '/vie-publique': {
    vers: '/elections',
    blocs: { '/qui-fait-quoi': ['pres', 'qui', 'locaux', 'gens', 'confiance', 'ailleurs', 'femmes'], '/demarches': ['naissances'] },
    ancres: { pres: 'qui', gens: 'confiance' },
  },
  '/population': { vers: '/population', blocs: { '/peuples': ['cultures', 'langues', 'prenoms', 'peuples', 'religions', 'nationalites'] }, ancres: { cultures: 'langues' } },
  '/manger': { vers: '/manger', blocs: { '/plats': ['plats-du-pays'] } },
  '/quartier': { vers: '/quartier', blocs: { '/eau-et-courant': ['courant'] } },
  '/grandes-villes': { vers: '/villes' },
  '/famille': { vers: '/famille', blocs: { '/education': ['rentree'] }, ancres: { rentree: 'prix-annee' } },
};

/** Des fiches parties avec leur série : « /manger/garba » devient « /plats/garba ». */
const FICHES: Readonly<Record<string, string>> = { '/manger/': '/plats/' };

const vaut = (motif: string, ancre: string) => (motif.endsWith('*') ? ancre.startsWith(motif.slice(0, -1)) : motif === ancre);

/** L'adresse d'aujourd'hui pour un lien du site, ancien ou non : « /culture?can=2023#can » devient « /sport?can=2023#can ». */
export function adresse(lien: string): string {
  const [, chemin = '', reglages = '', ancre = ''] = /^([^?#]*)(\?[^#]*)?(?:#(.*))?$/.exec(lien)!;
  const serie = Object.keys(FICHES).find((s) => chemin.startsWith(s));
  if (serie) return `${FICHES[serie]}${lien.slice(serie.length)}`;
  const d = DEMENAGEMENTS[chemin];
  if (!d) return lien;
  const nom = decodeURIComponent(ancre);
  const vers = Object.entries(d.blocs ?? {}).find(([, noms]) => nom && noms.some((m) => vaut(m, nom)))?.[0] ?? d.vers;
  // Un bloc resté sur place garde tout : son nom et ses réglages.
  if (vers === chemin && !d.ancres?.[nom]) return lien;
  const change = d.reglages?.[nom];
  const suite = change ? reglages.replace(`${change.avant}=`, `${change.apres}=`) : reglages;
  const fin = d.ancres?.[nom] ?? ancre;
  return `${vers}${suite}${fin && `#${fin}`}`;
}

/** Les mots expliqués qui vivent sur une page, parmi ceux d'une ancienne page coupée en plusieurs. */
export const motsDeLaPage = <M extends { id: string }>(chemin: string, ancienne: string, mots: readonly M[]): M[] => mots.filter((m) => adresse(`${ancienne}#${m.id}`).startsWith(`${chemin}#`));
