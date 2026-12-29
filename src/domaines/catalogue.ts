import { cheminCommune, ouvrirAbidjan } from '../carte/abidjan';
import { chiffresDesCommunes } from '../carte/commune';
import { cheminLieu, ouvrirPays } from '../carte/pays';
import { formater, INSECABLE } from '../contenu/format';
import { charger } from '../data/chargement';
import type { PreuvePrix } from '../data/types';
import { listeAgriculture } from './agriculture';
import { listeCalculs } from './calculs';
import { listeCommerce } from './commerce';
import { ouvrirDomaine } from './contenus';
import { listeCout } from './cout';
import { listeCulture } from './culture';
import { adresse } from './demenagements';
import { listeEcoles } from './ecoles';
import { listeEconomie } from './economie';
import { listeEducation } from './education';
import { listeFamille } from './famille';
import { listeFiches, SERIES } from './fiches';
import { listeGrandesVilles } from './grandes-villes';
import { listeIndice, suivre } from './indice';
import { listeJour } from './jour';
import { listeLogement } from './logement';
import { listeMarche } from './marche';
import { estUnCalcul, sansMarque } from './marques';
import { listeMetiers } from './metiers';
import { listeNature } from './nature';
import { listeNosPrix, nosPrix } from './nos-prix';
import { francs, jour, texteOu } from './outils';
import { listePaniers } from './panier';
import { listePart } from './part-du-trajet';
import { listePays } from './pays';
import { listePopulation } from './population';
import { listePrix } from './prix';
import { listeQuartier } from './quartier';
import { chiffresDesRegions, enEntier } from './regions';
import { CHEMIN_ABIDJAN, CHEMIN_PAYS, cheminVille, REGISTRE, SUJETS } from './registre';
import { listeSeSoigner } from './se-soigner';
import { listeSecurite } from './securite';
import { listeSmig } from './smig';
import { listeSujet, SUJETS_ECRITS } from './sujets';
import { tableau } from './tableau';
import { listeLignes } from './lignes';
import { listeTelephone } from './telephone';
import { listeTemps } from './temps';
import { listeTrajets, nosAttentes, nosTemps } from './trajets';
import { listeTransport } from './transport';
import { listeTravail } from './travail';
import type { Fait, Liste, Origine } from './types';
import { listeViePublique } from './vie-publique';
import { listeVies } from './vies';
import { chiffresDesVilles } from './villes';

/** Les domaines de ce que la carte montre : la page qui en est la maison. Les autres données prennent le nom de la page où mène leur lien. */
const maisonDe = (id: string) => SUJETS.find((x) => x.id === id)!.nom;
/** Les habitants d'un département mènent à la carte, mais c'est la même famille de chiffres. */
export const HABITANTS = maisonDe('population');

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

/** La page qui montre un lien du site. */
export const pageDuLien = (lien: string) => {
  const chemin = lien.split(/[?#]/)[0]!;
  // « /plats/garba » : une fiche appartient à la page de sa série.
  return SUJETS.find((x) => x.chemin === chemin) ?? SUJETS.find((x) => SERIES.some((s) => s.page === x.id) && chemin.startsWith(`${x.chemin}/`));
};

/** Chaque donnée suit sa page : si elle déménage, l'adresse et le domaine changent avec elle. */
function ranger(d: Donnee): Donnee {
  if (!d.lien) return d;
  const lien = adresse(d.lien);
  return { ...d, lien, domaine: pageDuLien(lien)?.nom ?? d.domaine };
}

/** Réunit toutes les données du site, de la plus grande à la plus insignifiante. */
export async function rassembler(): Promise<Donnee[]> {
  const [isolees, numeros, demarches, prix, marche, transport, population, education, ecoles, economie, travail, agriculture, commerce, culture, nature, telephone, logement, viePublique, budget, cout, anous, fiche, { regles }, pays, abidjan, communes, regions, villes, temps, nosTrajets, { metiers }, metropoles, securite, soins, famille, quartier, aPied, lignes, ...domaines] = await Promise.all([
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
    charger('lignes'),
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
    domaine: '',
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
      domaine: '',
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
    domaine: '',
    sorte: 'Tarif officiel',
    source: p.preuve.sources.map((s) => s.nom).join(' ; '),
    date: p.preuve.debut,
    lien: `/prix-officiels#${p.groupe}`,
  }));
  const auMarche = listeMarche(marche).map((p): Donnee => ({
    id: `marche-${p.id}`,
    valeur: francs(p.montant),
    texte: `${p.nom}, ${p.unite}.`,
    domaine: '',
    sorte: p.fixe ? 'Tarif officiel' : 'Prix relevé',
    source: p.preuve.sources.map((s) => s.nom).join(' ; '),
    date: p.date,
    lien: `/prix-du-marche#${p.ancre}`,
  }));
  const trajets = listeTransport(transport).map((p): Donnee => ({
    id: `transport-${p.id}`,
    valeur: p.valeur,
    texte: `${p.nom}, ${p.unite}.`,
    domaine: '',
    sorte: p.estime ? 'Estimation' : p.ancre === 'cars' || p.donne ? 'Prix relevé' : 'Tarif officiel',
    source: p.preuve.sources.map((s) => s.nom).join(' ; '),
    date: p.preuve.debut,
    lien: `/transport#${p.ancre}`,
  }));
  const recensement = listePopulation(population).map((p): Donnee => ({
    id: `recensement-${p.id}`,
    valeur: p.valeur,
    texte: `${p.nom}. ${p.detail.replace(/^\p{L}/u, (l) => l.toUpperCase())}`,
    domaine: '',
    sorte: p.sorte,
    source: p.preuve.sources.map((s) => s.nom).join(' ; '),
    date: p.date ?? p.preuve.debut,
    lien: `/population${p.lien}`,
  }));
  const dePage = (chemin: string, domaine = '') => (e: ChiffreDePage): Donnee => ({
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
  const durees = [...listeTrajets(temps, nosTrajets, nosTemps(nosTrajets, regles, aujourdhui), nosAttentes(nosTrajets, regles, aujourdhui)), ...listePart({ transport, budget, prix, travail, temps })].map(dePage('/transport'));
  const parDepartement = listePays(pays).map(dePage(CHEMIN_PAYS, HABITANTS));
  const examens = [...listeEducation(education, cout.ecole), ...listeEcoles(ecoles)].map(dePage('/education'));
  const argent = listeEconomie(economie).map(dePage('/economie'));
  const emplois = listeTravail(travail).map(dePage('/travail'));
  const voisinage = listeQuartier({ quartier, aPied }).map(dePage('/quartier'));
  const duFAMILLE = listeFamille(famille).map(dePage('/famille'));
  const duSOINS = listeSeSoigner(soins).map(dePage('/se-soigner'));
  const duSECURITE = listeSecurite(securite).map(dePage('/securite'));
  const duMETROPOLES = listeGrandesVilles(metropoles).map(dePage('/grandes-villes'));
  const debrouille = listeMetiers(metiers).map(dePage('/metiers'));
  const desFiches = (await Promise.all(SERIES.map(async (s) => (await listeFiches(s)).map(dePage(s.chemin))))).flat();
  const desSujets = (await Promise.all(SUJETS_ECRITS.map(async (id) => (await listeSujet(id)).map(dePage(SUJETS.find((s) => s.id === id)!.chemin))))).flat();
  const champs = listeAgriculture(agriculture).map(dePage('/agriculture'));
  const echanges = listeCommerce(commerce).map(dePage('/commerce-exterieur'));
  const fetesEtSport = listeCulture(culture).map(dePage('/culture'));
  const milieu = listeNature(nature).map(dePage('/nature'));
  const desLignes = listeLignes(lignes).map(dePage('/lignes'));
  const reseau = listeTelephone(telephone).map(dePage('/telephone'));
  const maison = listeLogement(logement).map(dePage('/logement'));
  const votes = listeViePublique(viePublique).map(dePage('/vie-publique'));
  const calculs = [...listeCalculs({ economie, travail, smig: prix.smig }), ...listeSmig({ budget, prix, marche, transport, logement }), ...listeTemps({ budget, prix, marche, transport, logement, demarches }), ...listePaniers({ budget, prix, marche, transport, logement }), ...listeJour({ economie, population, logement, telephone, agriculture, commerce, nature, travail })].map(dePage('/calculs'));
  const quotidien = [...listeCout({ cout, budget, prix, marche, telephone }), ...listeVies({ cout, budget, prix, marche, telephone, transport, logement, universite: education.universite }), ...listeIndice(suivre(anous, fiche, regles, 'garba', new Date().toISOString().slice(0, 10)))].map(dePage('/cout-de-la-vie'));
  const preleves = listeNosPrix(nosPrix(anous, fiche, regles, new Date().toISOString().slice(0, 10))).map(dePage('/releves'));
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
    domaine: maisonDe(theme === 'ecole' ? 'education' : 'sante'),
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
  return [...rangees.flatMap((r) => r.petites), ...deLaCarte, ...seules, ...aAppeler, ...tarifs, ...fixes, ...auMarche, ...trajets, ...durees, ...examens, ...argent, ...emplois, ...debrouille, ...desFiches, ...desSujets, ...duMETROPOLES, ...duSECURITE, ...duSOINS, ...duFAMILLE, ...voisinage, ...champs, ...echanges, ...fetesEtSport, ...milieu, ...desLignes, ...reseau, ...maison, ...votes, ...calculs, ...quotidien, ...preleves, ...recensement, ...parDepartement, ...rangees.flatMap((r) => r.chiffres), ...parCommune, ...parVille, ...parRegion, ...rangees.flatMap((r) => r.points)].map(ranger).map(marquer);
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
