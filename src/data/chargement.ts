import type { CarteVille, Donnees, FichierDeFiches, FichierDeSujet, Population, Reperes, RuesCommune } from './types';

/** Les nombres d'habitants dont toutes les pages ont besoin. Trois communes du district et Brofodoumé sont déjà dans la liste des villes. */
const enReperes = ({ pays, regions, villes, communes }: Population): Reperes['population'] => ({
  source: communes.sources[0]!.nom,
  date: communes.debut,
  pays: pays.habitants,
  abidjan: regions.liste.find((r) => r.id === 'abidjan')!.habitants,
  communes: Object.fromEntries([...communes.liste, ...villes.liste.filter((v) => v.region === 'abidjan' && v.nom !== 'Abidjan')].map((c) => [c.nom, c.habitants])),
});

/** Un fichier par domaine, chargé à la demande. À remplacer par des appels à l'API le jour venu. */
const FICHIERS: { [D in keyof Donnees]: () => Promise<{ default: unknown }> } = {
  banques: () => import('../../donnees/banques.json'),
  pharmacies: () => import('../../donnees/pharmacies.json'),
  supermarches: () => import('../../donnees/supermarches.json'),
  sante: () => import('../../donnees/sante.json'),
  abidjan: () => import('../../donnees/abidjan.json'),
  'abidjan-points': () => import('../../donnees/abidjan-points.json'),
  'stats-communes': () => import('../../donnees/stats-communes.json'),
  'decret-1980': () => import('../../donnees/decret-1980.json'),
  // Les habitants ne sont écrits que dans population.json : ici, on les lit.
  reperes: async () => {
    const [population, sante_privee] = await Promise.all([import('../../donnees/population.json'), import('../../donnees/sante-privee.json')]);
    return { default: { population: enReperes(population.default as unknown as Population), sante_privee: sante_privee.default } };
  },
  'prix-officiels': () => import('../../donnees/prix-officiels.json'),
  'prix-marche': () => import('../../donnees/prix-marche.json'),
  transport: async () => {
    const [prix, taxis] = await Promise.all([import('../../donnees/transport.json'), import('../../donnees/taxis-cocody.json')]);
    return { default: { ...prix.default, taxis_cocody: taxis.default } };
  },
  pays: () => import('../../donnees/pays.json'),
  population: () => import('../../donnees/population.json'),
  education: () => import('../../donnees/education.json'),
  ecoles: () => import('../../donnees/ecoles.json'),
  economie: () => import('../../donnees/economie.json'),
  // Ce qu'on retire de la paie n'est écrit que dans budget-du-mois.json.
  travail: async () => {
    const [travail, budget] = await Promise.all([import('../../donnees/travail.json'), import('../../donnees/budget-du-mois.json')]);
    const { retraite: salarie, cmu } = budget.default.paie;
    return { default: { ...travail.default, cotisations: { ...travail.default.cotisations, salarie, cmu } } };
  },
  metiers: () => import('../../donnees/metiers.json'),
  famille: () => import('../../donnees/famille.json'),
  'se-soigner': () => import('../../donnees/se-soigner.json'),
  securite: () => import('../../donnees/securite.json'),
  'grandes-villes': () => import('../../donnees/grandes-villes.json'),
  quartier: () => import('../../donnees/quartier.json'),
  'a-pied': () => import('../../donnees/a-pied.json'),
  'nos-coupures': () => import('../../donnees/nos-coupures.json'),
  agriculture: () => import('../../donnees/agriculture.json'),
  'commerce-exterieur': () => import('../../donnees/commerce-exterieur.json'),
  culture: () => import('../../donnees/culture.json'),
  nature: () => import('../../donnees/nature.json'),
  telephone: () => import('../../donnees/telephone.json'),
  lignes: () => import('../../donnees/lignes.json'),
  'lignes-traces': () => import('../../donnees/lignes-traces.json'),
  logement: () => import('../../donnees/logement.json'),
  'vie-publique': () => import('../../donnees/vie-publique.json'),
  'budget-du-mois': () => import('../../donnees/budget-du-mois.json'),
  recettes: () => import('../../donnees/recettes.json'),
  'cout-de-la-vie': () => import('../../donnees/cout-de-la-vie.json'),
  fiche: () => import('../../donnees/fiche.json'),
  'nos-releves': () => import('../../donnees/nos-releves.json'),
  'nos-trajets': () => import('../../donnees/nos-trajets.json'),
  'temps-de-trajet': () => import('../../donnees/temps-de-trajet.json'),
  questionnaires: () => import('../../donnees/questionnaires.json'),
  releves: () => import('../../donnees/releves.json'),
  demarches: () => import('../../donnees/demarches.json'),
  'numeros-utiles': () => import('../../donnees/numeros-utiles.json'),
  'petites-donnees': () => import('../../donnees/petites-donnees.json'),
};

export async function charger<D extends keyof Donnees>(domaine: D): Promise<Donnees[D]> {
  return (await FICHIERS[domaine]()).default as Donnees[D];
}

const RUES = import.meta.glob<RuesCommune>(['../../donnees/abidjan-rues/*.json', '../../donnees/villes/rues/*.json'], { import: 'default' });
/** Les petites rues d'une commune d'Abidjan ou d'une ville. `nom` est celui du fichier : « port-bouet ». */
export const chargerRues = (nom: string): Promise<RuesCommune> => (RUES[`../../donnees/abidjan-rues/${nom}.json`] ?? RUES[`../../donnees/villes/rues/${nom}.json`]!)();

const VILLES = import.meta.glob<CarteVille>('../../donnees/villes/*.json', { import: 'default' });
/** La carte d'une grande ville. null : nous ne l'avons pas encore. */
export const chargerVille = async (id: string): Promise<CarteVille | null> => (await VILLES[`../../donnees/villes/${id}.json`]?.()) ?? null;

const FICHES = import.meta.glob<FichierDeFiches>('../../donnees/fiches/*.json', { import: 'default' });
/** Les fiches d'une série. null : elles viennent toutes d'un autre fichier. */
export const chargerFiches = async (serie: string): Promise<FichierDeFiches | null> => (await FICHES[`../../donnees/fiches/${serie}.json`]?.()) ?? null;

const SUJETS = import.meta.glob<FichierDeSujet>('../../donnees/sujets/*.json', { import: 'default' });
/** Les pages qui ont des blocs écrits en données. */
export const SUJETS_ECRITS: readonly string[] = Object.keys(SUJETS).map((f) => f.split('/').at(-1)!.replace('.json', ''));
export const aUnSujet = (page: string): boolean => SUJETS_ECRITS.includes(page);
export const chargerSujet = (page: string): Promise<FichierDeSujet> => SUJETS[`../../donnees/sujets/${page}.json`]!();
