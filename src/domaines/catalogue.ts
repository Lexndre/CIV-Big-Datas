import { cheminCommune, ouvrirAbidjan } from '../carte/abidjan';
import { cheminLieu, ouvrirPays } from '../carte/pays';
import { chiffresDesCommunes } from '../carte/commune';
import { charger } from '../data/chargement';
import type { PreuvePrix } from '../data/types';
import { INSECABLE, formater } from '../contenu/format';
import { ouvrirDomaine } from './contenus';
import { francs, jour, texteOu } from './outils';
import { listeMarche } from './marche';
import { listePrix } from './prix';
import { listeEcoles } from './ecoles';
import { listeAgriculture } from './agriculture';
import { listeCommerce } from './commerce';
import { listeCulture } from './culture';
import { listeNature } from './nature';
import { listeTelephone } from './telephone';
import { listeLogement } from './logement';
import { listeViePublique } from './vie-publique';
import { listeCalculs } from './calculs';
import { listeSmig } from './smig';
import { listeCout } from './cout';
import { listeIndice, suivre } from './indice';
import { listeVies } from './vies';
import { listeTemps } from './temps';
import { listeJour } from './jour';
import { listeNosPrix, nosPrix } from './nos-prix';
import { estUnCalcul, sansMarque } from './marques';
import { listePaniers } from './panier';
import { listeEconomie } from './economie';
import { listeEducation } from './education';
import { listePays } from './pays';
import { listePopulation } from './population';
import { listePart } from './part-du-trajet';
import { listeTrajets, nosAttentes, nosTemps } from './trajets';
import { listeTransport } from './transport';
import { listeMetiers } from './metiers';
import { listeGrandesVilles } from './grandes-villes';
import { listeSecurite } from './securite';
import { listeSeSoigner } from './se-soigner';
import { listeFamille } from './famille';
import { listeQuartier } from './quartier';
import { listeTravail } from './travail';
import { chiffresDesRegions, enEntier } from './regions';
import { chiffresDesVilles } from './villes';
import { CHEMIN_ABIDJAN, CHEMIN_PAYS, cheminVille, REGISTRE } from './registre';
import { tableau } from './tableau';
import type { Fait, Liste, Origine } from './types';

export const NUMEROS = 'Numéros utiles';
export const DEMARCHES = 'Démarches';
export const PRIX = 'Prix officiels';
export const MARCHE = 'Prix du marché';
export const TRANSPORT = 'Transport';
export const POPULATION = 'Population';
export const EDUCATION = 'Éducation';
export const ECONOMIE = 'Économie';
export const TRAVAIL = 'Travail';
export const METIERS = 'La débrouille';
export const AGRICULTURE = 'Agriculture';
export const COMMERCE = 'Commerce extérieur';
export const CULTURE = 'Culture et sport';
export const NATURE = 'Nature et climat';
export const TELEPHONE = 'Téléphone et internet';
export const LOGEMENT = 'Logement, eau et énergie';
export const VIE_PUBLIQUE = 'Vie publique et élections';
export const CALCULS = 'Nos calculs';
export const RELEVES = 'Nos relevés';
export const FAMILLE = 'Famille et solidarité';
export const SOINS = 'Se soigner';
export const SECURITE = 'Sécurité et secours';
export const METROPOLES = 'Grandes villes';
export const COUT = 'Coût de la vie';
export const QUARTIER = 'Mon quartier';

/** Une donnée du catalogue, avec tout ce qu'il faut pour la citer seule. */
export interface Donnee extends Origine {
  [champ: string]: unknown;
  id: string;
  valeur: string;
  texte: string;
  domaine: string;
  sorte: 'Chiffre clé' | 'Petite donnée' | 'Numéro de téléphone' | 'Tarif officiel' | 'Prix relevé' | 'Estimation' | 'Notre calcul' | 'Notre relevé' | 'Point de graphique';
  lien: string | null;
}

/** Un chiffre d'une page pratique, à plat, pour la recherche et le catalogue. */
export interface ChiffreDePage {
  id: string;
  nom: string;
  valeur: string;
  detail: string;
  mots: string;
  /** L'endroit de la page qui le montre. */
  lien: string;
  sorte: Donnee['sorte'];
  date: string;
  preuve: PreuvePrix;
}

/** Un chiffre calculé par nous le dit deux fois : dans sa sorte et dans sa source, qui le suit dans les exports. */
function marquer(d: Donnee): Donnee {
  if (d.sorte === 'Notre calcul') return estUnCalcul(d.source) ? d : { ...d, source: `Calcul : ${d.source}` };
  return estUnCalcul(d.source) && d.sorte !== 'Point de graphique' ? { ...d, sorte: 'Notre calcul' } : d;
}

/** Réunit toutes les données du site, de la plus grande à la plus insignifiante. */
export async function rassembler(): Promise<Donnee[]> {
  const [isolees, numeros, demarches, prix, marche, transport, population, education, ecoles, economie, travail, agriculture, commerce, culture, nature, telephone, logement, viePublique, budget, cout, anous, fiche, { regles }, pays, abidjan, communes, regions, villes, temps, nosTrajets, { metiers }, metropoles, securite, soins, famille, quartier, aPied, ...domaines] = await Promise.all([
    charger('petites-donnees'),
    charger('numeros-utiles'),
    charger('demarches'),
    charger('prix-officiels'),
    charger('prix-marche'),
    charger('transport'),
    charger('population'),
    charger('education'),
    charger('ecoles'),
    charger('economie'),
    charger('travail'),
    charger('agriculture'),
    charger('commerce-exterieur'),
    charger('culture'),
    charger('nature'),
    charger('telephone'),
    charger('logement'),
    charger('vie-publique'),
    charger('budget-du-mois'),
    charger('cout-de-la-vie'),
    charger('nos-releves'),
    charger('fiche'),
    charger('releves'),
    ouvrirPays(),
    ouvrirAbidjan(),
    chiffresDesCommunes(),
    chiffresDesRegions(),
    chiffresDesVilles(),
    charger('temps-de-trajet'),
    charger('nos-trajets'),
    charger('metiers'),
    charger('grandes-villes'),
    charger('securite'),
    charger('se-soigner'),
    charger('famille'),
    charger('quartier'),
    charger('a-pied'),
    ...REGISTRE.map(async (entree) => ({ entree, ...(await ouvrirDomaine(entree)) })),
  ]);
  const seules: Donnee[] = isolees.map((d) => ({
    id: d.id,
    valeur: d.unite ? `${formater(d.valeur)} ${d.unite}` : formater(d.valeur),
    texte: d.texte,
    domaine: d.theme,
    sorte: 'Petite donnée',
    source: d.source,
    date: d.date,
    lien: null,
  }));
  const aAppeler = numeros.map((n): Donnee => ({
    id: `numero-${n.id}`,
    valeur: n.numero,
    texte: `${n.nom}. ${n.quand}`,
    domaine: NUMEROS,
    sorte: 'Numéro de téléphone',
    source: n.sources.map((s) => s.nom).join(' ; '),
    date: n.collecte_le,
    lien: `/numeros-utiles#${n.id}`,
  }));
  const tarifs = demarches.flatMap((d) =>
    d.cas.map((c): Donnee => ({
      id: `demarche-${c.id}`,
      valeur: francs(c.montant),
      texte: [`${d.nom}, ${c.nom.toLowerCase()}.`, c.detail_montant, c.delai && `Délai${INSECABLE}: ${c.delai}.`].filter(Boolean).join(' '),
      domaine: DEMARCHES,
      sorte: 'Tarif officiel',
      source: c.sources.map((s) => s.nom).join(' ; '),
      date: c.collecte_le,
      lien: `/demarches#${c.id}`,
    })),
  );
  const fixes = listePrix(prix).map((p): Donnee => ({
    id: `prix-${p.id}`,
    valeur: francs(p.montant),
    texte: `${p.nom}, ${p.unite}.`,
    domaine: PRIX,
    sorte: 'Tarif officiel',
    source: p.preuve.sources.map((s) => s.nom).join(' ; '),
    date: p.preuve.debut,
    lien: `/prix-officiels#${p.groupe}`,
  }));
  const auMarche = listeMarche(marche).map((p): Donnee => ({
    id: `marche-${p.id}`,
    valeur: francs(p.montant),
    texte: `${p.nom}, ${p.unite}.`,
    domaine: MARCHE,
    sorte: p.fixe ? 'Tarif officiel' : 'Prix relevé',
    source: p.preuve.sources.map((s) => s.nom).join(' ; '),
    date: p.date,
    lien: `/prix-du-marche#${p.ancre}`,
  }));
  const trajets = listeTransport(transport).map((p): Donnee => ({
    id: `transport-${p.id}`,
    valeur: p.valeur,
    texte: `${p.nom}, ${p.unite}.`,
    domaine: TRANSPORT,
    sorte: p.estime ? 'Estimation' : p.ancre === 'cars' || p.donne ? 'Prix relevé' : 'Tarif officiel',
    source: p.preuve.sources.map((s) => s.nom).join(' ; '),
    date: p.preuve.debut,
    lien: `/transport#${p.ancre}`,
  }));
  const recensement = listePopulation(population).map((p): Donnee => ({
    id: `recensement-${p.id}`,
    valeur: p.valeur,
    texte: `${p.nom}. ${p.detail.replace(/^\p{L}/u, (l) => l.toUpperCase())}`,
    domaine: POPULATION,
    sorte: p.sorte,
    source: p.preuve.sources.map((s) => s.nom).join(' ; '),
    date: p.date ?? p.preuve.debut,
    lien: `/population${p.lien}`,
  }));
  const dePage = (domaine: string, chemin: string) => (e: ChiffreDePage): Donnee => ({
    id: `${chemin.slice(1)}-${e.id}`,
    valeur: e.valeur,
    texte: `${e.nom}. ${e.detail[0]!.toUpperCase()}${e.detail.slice(1)}.`,
    domaine,
    sorte: e.sorte,
    source: e.preuve.sources.map((s) => s.nom).join(' ; '),
    date: e.date,
    lien: `${chemin}${e.lien}`,
  });
  const aujourdhui = new Date().toISOString().slice(0, 10);
  const durees = [...listeTrajets(temps, nosTrajets, nosTemps(nosTrajets, regles, aujourdhui), nosAttentes(nosTrajets, regles, aujourdhui)), ...listePart({ transport, budget, prix, travail, temps })].map(dePage(TRANSPORT, '/transport'));
  const parDepartement = listePays(pays).map(dePage(POPULATION, CHEMIN_PAYS));
  const examens = [...listeEducation(education), ...listeEcoles(ecoles)].map(dePage(EDUCATION, '/education'));
  const argent = listeEconomie(economie).map(dePage(ECONOMIE, '/economie'));
  const emplois = listeTravail(travail).map(dePage(TRAVAIL, '/travail'));
  const voisinage = listeQuartier({ quartier, aPied }).map(dePage(QUARTIER, '/quartier'));
  const duFAMILLE = listeFamille({ famille, ecole: cout.ecole }).map(dePage(FAMILLE, '/famille'));
  const duSOINS = listeSeSoigner(soins).map(dePage(SOINS, '/se-soigner'));
  const duSECURITE = listeSecurite(securite).map(dePage(SECURITE, '/securite'));
  const duMETROPOLES = listeGrandesVilles(metropoles).map(dePage(METROPOLES, '/grandes-villes'));
  const debrouille = listeMetiers(metiers).map(dePage(METIERS, '/metiers'));
  const champs = listeAgriculture(agriculture).map(dePage(AGRICULTURE, '/agriculture'));
  const echanges = listeCommerce(commerce).map(dePage(COMMERCE, '/commerce-exterieur'));
  const fetesEtSport = listeCulture(culture).map(dePage(CULTURE, '/culture'));
  const milieu = listeNature(nature).map(dePage(NATURE, '/nature'));
  const reseau = listeTelephone(telephone).map(dePage(TELEPHONE, '/telephone'));
  const maison = listeLogement(logement).map(dePage(LOGEMENT, '/logement'));
  const votes = listeViePublique(viePublique).map(dePage(VIE_PUBLIQUE, '/vie-publique'));
  const calculs = [...listeCalculs({ economie, travail, smig: prix.smig }), ...listeSmig({ budget, prix, marche, transport, logement }), ...listeTemps({ budget, prix, marche, transport, logement, demarches }), ...listePaniers({ budget, prix, marche, transport, logement }), ...listeJour({ economie, population, logement, telephone, agriculture, commerce, nature, travail })].map(dePage(CALCULS, '/calculs'));
  const quotidien = [...listeCout({ cout, budget, prix, marche, telephone }), ...listeVies({ cout, budget, prix, marche, telephone, transport, logement }), ...listeIndice(suivre(anous, fiche, regles, 'garba', new Date().toISOString().slice(0, 10)))].map(dePage(COUT, '/cout-de-la-vie'));
  const preleves = listeNosPrix(nosPrix(anous, fiche, regles, new Date().toISOString().slice(0, 10))).map(dePage(RELEVES, '/releves'));
  const deLaCarte = abidjan.faits.map((f): Donnee => ({
    id: `abidjan-${f.id}`,
    valeur: f.valeur,
    texte: f.texte,
    domaine: 'Abidjan',
    sorte: 'Petite donnée',
    source: f.source,
    date: f.date,
    lien: `${CHEMIN_ABIDJAN}#${f.id}`,
  }));
  const parCommune = communes.flatMap(({ commune, faits }) =>
    faits.map((f): Donnee => ({
      id: `${commune.id}-${f.id}`,
      valeur: f.valeur,
      texte: f.texte,
      domaine: 'Abidjan',
      sorte: 'Chiffre clé',
      source: f.source,
      date: f.date,
      lien: `${cheminCommune(commune.nom)}#${f.id}`,
    })),
  );
  const parVille = villes.flatMap(({ id, nom, faits }) =>
    faits.map((f): Donnee => ({
      id: `ville-${id}-${f.id}`,
      valeur: f.valeur,
      texte: f.texte,
      domaine: nom,
      sorte: 'Petite donnée',
      source: f.source,
      date: f.date,
      lien: `${cheminVille(id)}#${f.id}`,
    })),
  );
  const parRegion = regions.map(({ region, theme, ligne: { id, nom, valeur, detail, graphique } }): Donnee => ({
    id: `${region.id}-${id}`,
    valeur,
    texte: `${nom}, ${enEntier(region).replace(/^\p{L}/u, (l) => l.toLowerCase())}, ${detail}.`,
    domaine: theme === 'ecole' ? EDUCATION : 'Santé',
    sorte: 'Petite donnée',
    source: graphique.source,
    date: graphique.date,
    lien: `${cheminLieu(region)}?chiffre=${id}#statistiques`,
  }));
  const rangees = domaines.map(({ entree, contenu }) => {
    const fait = (sorte: Donnee['sorte']) => (f: Fait): Donnee => ({
      id: `${entree.id}-${f.id}`,
      valeur: f.valeur,
      texte: f.texte,
      domaine: entree.nom,
      sorte,
      source: f.source,
      date: f.date,
      lien: `${entree.chemin}#${f.id}`,
    });
    const points = contenu.statistiques.flatMap((s) =>
      tableau(s.forme).lignes.map((ligne, i): Donnee => {
        // Dernière colonne : la valeur. Les autres disent de quoi il s'agit.
        const noms = s.forme.type === 'camembert' ? ligne.slice(0, 2) : ligne.slice(0, 1);
        return {
          id: `${entree.id}-${s.id}-${i}`,
          valeur: s.forme.type === 'histogramme' ? `${ligne.at(-1)} ${s.forme.quoi}` : (ligne.at(-1) ?? 'n.d.'),
          texte: `${noms.join(', ')}. ${s.unite}`,
          domaine: entree.nom,
          sorte: 'Point de graphique',
          source: s.source,
          date: s.date,
          lien: `${entree.chemin}#${s.id}`,
        };
      }),
    );
    return { petites: contenu.petites.map(fait('Petite donnée')), chiffres: contenu.chiffres.map(fait('Chiffre clé')), points };
  });
  return [...rangees.flatMap((r) => r.petites), ...deLaCarte, ...seules, ...aAppeler, ...tarifs, ...fixes, ...auMarche, ...trajets, ...durees, ...examens, ...argent, ...emplois, ...debrouille, ...duMETROPOLES, ...duSECURITE, ...duSOINS, ...duFAMILLE, ...voisinage, ...champs, ...echanges, ...fetesEtSport, ...milieu, ...reseau, ...maison, ...votes, ...calculs, ...quotidien, ...preleves, ...recensement, ...parDepartement, ...rangees.flatMap((r) => r.chiffres), ...parCommune, ...parVille, ...parRegion, ...rangees.flatMap((r) => r.points)].map(marquer);
}

export const listeCatalogue = (donnees: readonly Donnee[]): Liste => ({
  id: 'catalogue',
  nom: 'Toutes les données',
  exemple: 'Folon, saint, dentiste, Cocody…',
  fichier: 'toutes-les-donnees',
  lignes: donnees,
  recherche: ['valeur', 'texte', 'domaine', 'source'],
  filtres: [{ nom: 'Domaine', champ: 'domaine' }, { nom: 'Sorte', champ: 'sorte' }],
  colonnes: [
    { nom: 'Valeur', cellule: (o) => ({ texte: texteOu(o.valeur) }) },
    { nom: 'Ce que ça dit', cellule: (o) => ({ texte: texteOu(o.texte) }) },
    { nom: 'Domaine', cellule: (o) => ({ texte: texteOu(o.domaine), lien: (o.lien as string | null) ?? undefined }) },
    { nom: 'Source', cellule: (o) => ({ marque: o.sorte === 'Notre relevé' ? 'releve' : estUnCalcul(o.source as string) ? 'calcul' : undefined, texte: sansMarque(texteOu(o.source)), sous: `Date\u00a0: ${jour(o.date as string | null)}` }) },
  ],
});
