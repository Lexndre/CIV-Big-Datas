/** La recherche dans tout le site : sujets, communes, quartiers, lieux, chiffres et listes. */
import { SERVICES, cheminCommune, chercherQuartier, ouvrirAbidjan, ouvrirPoints, type Abidjan, type Lieux, type Reponse, type Service } from '../carte/abidjan';
import { lireVille, type Ville } from '../carte/ville';
import { cheminLieu, NIVEAUX, ouvrirPays, type Pays } from '../carte/pays';
import { INSECABLE } from '../contenu/format';
import { charger } from '../data/chargement';
import type { APied, Demarche, NumeroUtile, PrixMarche, PrixOfficiels, Ecoles, Economie, Education, Population, Transport, Travail, Metier, Agriculture, CommerceExterieur, Nature, Logement, Telephone, VieCulturelle, ViePublique, BudgetDuMois, CoutDeLaVie, Quartier } from '../data/types';
import { AGRICULTURE, COMMERCE, CULTURE, DEMARCHES, ECONOMIE, EDUCATION, LOGEMENT, MARCHE, METIERS, NATURE, NUMEROS, POPULATION, PRIX, TELEPHONE, TRANSPORT, TRAVAIL, VIE_PUBLIQUE, CALCULS, COUT, METROPOLES, SECURITE, SOINS, FAMILLE, QUARTIER, listeCatalogue, rassembler, type Donnee } from '../domaines/catalogue';
import { ouvrirDomaine } from '../domaines/contenus';
import { MOTS as MOTS_AGRICULTURE, listeAgriculture } from '../domaines/agriculture';
import { MOTS as MOTS_COMMERCE, listeCommerce } from '../domaines/commerce';
import { MOTS as MOTS_CULTURE, listeCulture } from '../domaines/culture';
import { MOTS as MOTS_NATURE, listeNature } from '../domaines/nature';
import { MOTS as MOTS_TELEPHONE, listeTelephone } from '../domaines/telephone';
import { MOTS as MOTS_LOGEMENT, listeLogement } from '../domaines/logement';
import { MOTS as MOTS_VIE_PUBLIQUE, listeViePublique } from '../domaines/vie-publique';
import { MOTS as MOTS_CALCULS, listeCalculs } from '../domaines/calculs';
import { listeCout } from '../domaines/cout';
import { listeVies } from '../domaines/vies';
import { MOTS as MOTS_RELEVES } from '../domaines/releves';
import { listeSmig } from '../domaines/smig';
import { listeTemps } from '../domaines/temps';
import { listeJour } from '../domaines/jour';
import { listePaniers } from '../domaines/panier';
import { listeEcoles } from '../domaines/ecoles';
import { MOTS as MOTS_ECONOMIE, listeEconomie } from '../domaines/economie';
import { listeEducation } from '../domaines/education';
import { listeMarche } from '../domaines/marche';
import { francs, nombre } from '../domaines/outils';
import { situer } from '../domaines/pays';
import { listePopulation } from '../domaines/population';
import { listePrix } from '../domaines/prix';
import { listeTransport } from '../domaines/transport';
import { listeMetiers } from '../domaines/metiers';
import { listeGrandesVilles } from '../domaines/grandes-villes';
import { listeSecurite } from '../domaines/securite';
import { listeSeSoigner } from '../domaines/se-soigner';
import { listeFamille } from '../domaines/famille';
import { MOTS as MOTS_QUARTIER, listeQuartier } from '../domaines/quartier';
import { MOTS as MOTS_TRAVAIL, listeTravail } from '../domaines/travail';
import { chercher, indexer, normaliser } from '../domaines/recherche';
import { CHEMIN_A_PROPOS, CHEMIN_ABIDJAN, CHEMIN_COMPARER, CHEMIN_COUPURES, CHEMIN_DONNEES, CHEMIN_FICHE, CHEMIN_PAYS, CHEMIN_QUESTIONS, CHEMIN_TRAJET, cheminVille, CHEMIN_BESOINS, REGISTRE, SUJETS, VILLES } from '../domaines/registre';
import type { Liste } from '../domaines/types';

export interface Resultat {
  cle: string;
  nom: string;
  detail: string | null;
  /** null : annoncé, mais pas encore en ligne. */
  lien: string | null;
  commune?: string;
}

export interface Groupe {
  nom: string;
  resultats: Resultat[];
  total: number;
  /** Où voir tous les résultats. */
  suite?: string;
}

interface Fouillable {
  liste: Liste;
  index: string[];
}

/** Ce qui est déjà chargé. La recherche marche avec ce qu'elle a. */
export interface Matiere {
  numeros?: readonly NumeroUtile[];
  demarches?: readonly Demarche[];
  prix?: PrixOfficiels;
  marche?: PrixMarche;
  transport?: Transport;
  population?: Population;
  education?: Education;
  ecoles?: Ecoles;
  economie?: Economie;
  travail?: Travail;
  metiers?: Metier[];
  metropoles?: Parameters<typeof listeGrandesVilles>[0];
  securite?: Parameters<typeof listeSecurite>[0];
  soins?: Parameters<typeof listeSeSoigner>[0];
  famille?: Parameters<typeof listeFamille>[0];
  quartier?: Quartier;
  aPied?: APied;
  agriculture?: Agriculture;
  commerce?: CommerceExterieur;
  culture?: VieCulturelle;
  nature?: Nature;
  telephone?: Telephone;
  logement?: Logement;
  viePublique?: ViePublique;
  budget?: BudgetDuMois;
  cout?: CoutDeLaVie;
  pays?: Pays;
  carte?: Abidjan;
  villes?: Ville[];
  points?: Service[];
  catalogue?: Fouillable;
  listes?: (Fouillable & { sujet: string; chemin: string })[];
}

const fouillable = (liste: Liste): Fouillable => ({ liste, index: indexer(liste) });

/** Les chargements, du plus léger au plus lourd. Chacun complète la matière. */
export const CHARGEMENTS: readonly (() => Promise<Matiere>)[] = [
  async () => ({ numeros: await charger('numeros-utiles'), demarches: await charger('demarches'), prix: await charger('prix-officiels'), marche: await charger('prix-marche'), transport: await charger('transport'), population: await charger('population'), education: await charger('education'), ecoles: await charger('ecoles'), economie: await charger('economie'), travail: await charger('travail'), metiers: (await charger('metiers')).metiers, metropoles: await charger('grandes-villes'), securite: await charger('securite'), soins: await charger('se-soigner'), famille: { famille: await charger('famille'), ecole: (await charger('cout-de-la-vie')).ecole }, quartier: await charger('quartier'), aPied: await charger('a-pied'), agriculture: await charger('agriculture'), commerce: await charger('commerce-exterieur'), culture: await charger('culture'), nature: await charger('nature'), telephone: await charger('telephone'), logement: await charger('logement'), viePublique: await charger('vie-publique'), budget: await charger('budget-du-mois'), cout: await charger('cout-de-la-vie') }),
  async () => {
    const domaines = await Promise.all(REGISTRE.map(async (entree) => ({ entree, ...(await ouvrirDomaine(entree)) })));
    return { listes: domaines.flatMap(({ entree, contenu }) => contenu.listes.map((l) => ({ ...fouillable(l), sujet: entree.nom, chemin: entree.chemin }))) };
  },
  async () => ({ pays: await ouvrirPays() }),
  async () => ({ carte: await ouvrirAbidjan() }),
  async () => ({ villes: (await Promise.all(VILLES.map((v) => lireVille(v.id)))).filter((v) => v !== null) }),
  async () => ({ points: await ouvrirPoints() }),
  async () => ({ catalogue: fouillable(listeCatalogue(await rassembler())) }),
];

const PAGES: readonly (Resultat & { mots: string })[] = [
  ...SUJETS.map((p) => ({ cle: p.id, nom: p.nom, detail: p.detail, lien: p.chemin, mots: p.mots })),
  { cle: 'carte-pays', nom: 'Carte du pays', detail: 'Districts, régions et départements', lien: CHEMIN_PAYS, mots: "carte plan côte d'ivoire région district département découpage" },
  { cle: 'carte', nom: "Carte d'Abidjan", detail: 'Les communes et les quartiers', lien: CHEMIN_ABIDJAN, mots: 'plan commune quartier' },
  ...VILLES.map((v) => ({ cle: `ville-${v.id}`, nom: v.nom, detail: 'La ville, ses quartiers et ses lieux', lien: cheminVille(v.id), mots: 'plan carte ville quartier' })),
  { cle: 'comparer', nom: 'Compare deux lieux', detail: 'Deux villes, deux régions ou deux communes côte à côte', lien: CHEMIN_COMPARER, mots: 'comparer comparaison différence entre versus ville région commune côte à côte' },
  { cle: 'donnees', nom: 'Toutes les données', detail: 'Le catalogue complet', lien: CHEMIN_DONNEES, mots: 'catalogue chiffre statistique' },
  { cle: 'fiche', nom: 'Relever un prix', detail: 'La fiche pour le marché, même sans réseau', lien: CHEMIN_FICHE, mots: 'relevé fiche formulaire noter prix marché téléphone sans réseau hors ligne participer contribuer donner envoyer' },
  { cle: 'trajet', nom: 'Chronométrer un trajet', detail: "Le temps, l'attente et le prix, même sans réseau", lien: CHEMIN_TRAJET, mots: 'chronomètre temps trajet durée attente embouteillage gbaka bus relever participer contribuer sans réseau' },
  { cle: 'coupures', nom: 'Noter les coupures', detail: "Courant, eau et vitesse d'internet, même sans réseau", lien: CHEMIN_COUPURES, mots: 'carnet coupure courant électricité eau délestage vitesse internet débit test mesurer participer contribuer sans réseau' },
  { cle: 'questions', nom: 'Nos questionnaires', detail: 'Ton trajet, ton métier, chez toi, ta rue : sans nom ni numéro', lien: CHEMIN_QUESTIONS, mots: 'questionnaire questions enquête sondage répondre réponse anonyme débrouille coupures participer contribuer sans réseau' },
  { cle: 'a-propos', nom: 'À propos', detail: 'Méthode, sources et fiabilité', lien: CHEMIN_A_PROPOS, mots: 'fiabilité méthode source licence limite vie privée projet contact' },
  { cle: 'besoins', nom: 'Tu cherches quoi ?', detail: 'Douze besoins, et les pages qui y répondent', lien: CHEMIN_BESOINS, mots: 'besoin aide je cherche je veux malade enceinte examen travail activité champ maison louer construire papier problème voyager investir' },
];

const VIDES = new Set('a au aux avec combien d dans de des du en est et il l la le les ou par pour quel quelle quels quelles sont sur un une y'.split(' '));

/** Les mots qui comptent, au singulier : « Combien de pharmacies à Bouaké ? » devient « pharmacie bouake ». */
export function motsDe(demande: string): string[] {
  const tous = normaliser(demande).split(' ').filter(Boolean);
  const utiles = tous.filter((m) => !VIDES.has(m));
  return (utiles.length ? utiles : tous).map((m) => (m.length > 3 ? m.replace(/s$/, '') : m));
}

/** Assez pour montrer chaque famille de résultats sans noyer les autres. */
const MAX = 5;
const grouper = (nom: string, resultats: Resultat[], suite?: string): Groupe => ({ nom, resultats: resultats.slice(0, MAX), total: resultats.length, suite });

/** Les districts, régions et départements. Ceux qui portent le nom demandé passent avant ceux dont c'est le chef-lieu. */
function dansLePays({ lieux }: Pays, mots: readonly string[]): Resultat[] {
  const contient = (texte: string) => mots.every((m) => ` ${normaliser(texte)}`.includes(` ${m}`));
  return NIVEAUX.toReversed()
    .flatMap(({ id }) => lieux[id])
    .filter((l) => contient(`${l.sorte} ${l.nom} ${l.chef_lieu ?? ''}`))
    .sort((a, b) => Number(contient(`${b.sorte} ${b.nom}`)) - Number(contient(`${a.sorte} ${a.nom}`)))
    .map((l) => ({ cle: l.cle, nom: l.nom, detail: `${situer(l)}${INSECABLE}: ${nombre(l.habitants)} habitants`, lien: cheminLieu(l) }));
}

/** Les réponses de la carte, puis les lieux dont le nom, la sorte et la commune réunissent tous les mots. */
function surLaCarte(carte: Lieux, demande: string, mots: readonly string[]): Reponse[] {
  const directes = chercherQuartier(carte, demande);
  const deja = new Set(directes.map((r) => r.cle));
  const contient = (...textes: (string | undefined)[]) => {
    const t = normaliser(textes.join(' '));
    return mots.every((m) => t.includes(m));
  };
  const autres: Reponse[] = [
    ...carte.quartiers
      .filter((q) => !deja.has(q.id) && contient(q.nom, q.autres?.join(' '), q.commune))
      // La commune seule ne suffit pas : « Cocody » ne doit pas donner ses 135 quartiers.
      .filter((q) => !mots.every((m) => normaliser(q.commune).includes(m)))
      .map((q) => ({ cle: q.id, nom: q.nom, commune: q.commune, detail: q.parent ? `Dans ${q.parent.nom}` : null, quartier: q })),
    ...carte.services
      .filter((s) => !deja.has(s.id) && contient(s.nom, SERVICES[s.type], s.commune, s.quartier?.nom))
      .filter((s) => !mots.every((m) => normaliser(s.commune).includes(m)))
      .map((s) => ({ cle: s.id, nom: s.nom, commune: s.commune, detail: s.quartier ? `${SERVICES[s.type]}, vers ${s.quartier.nom}` : SERVICES[s.type], quartier: null, service: s })),
  ];
  return [...directes, ...autres];
}

const versResultat = (chemin: (commune: string) => string) => (r: Reponse): Resultat => {
  const id = r.service?.id ?? r.quartier?.id;
  return { cle: r.cle, nom: r.nom, detail: r.detail ?? 'Quartier', commune: r.commune, lien: `${chemin(r.commune)}${id ? `#${id}` : ''}` };
};

/** Ces sujets ont leur propre groupe de résultats : leurs chiffres ne sortent pas une deuxième fois. */
const DOMAINES_A_PART = new Set<string>([NUMEROS, DEMARCHES, PRIX, MARCHE, TRANSPORT, EDUCATION, ECONOMIE, TRAVAIL, METIERS, AGRICULTURE, COMMERCE, CULTURE, NATURE, TELEPHONE, LOGEMENT, VIE_PUBLIQUE, CALCULS, COUT, METROPOLES, SECURITE, SOINS, FAMILLE, QUARTIER]);

export function chercherPartout({ numeros = [], demarches = [], prix, marche, transport, population, education, ecoles, economie, travail, metiers = [], metropoles, securite, soins, famille, quartier, aPied, agriculture, commerce, culture, nature, telephone, logement, viePublique, budget, cout, pays, carte, villes = [], points = [], catalogue, listes = [] }: Matiere, demande: string): Groupe[] {
  const mots = motsDe(demande);
  if (!mots.length) return [];
  const texte = mots.join(' ');
  const q = encodeURIComponent(texte);
  const pages = PAGES.filter((p) => {
    const t = normaliser(`${p.nom} ${p.mots}`);
    return mots.every((m) => ` ${t}`.includes(` ${m}`));
  });
  const reponses = carte ? surLaCarte({ ...carte, services: [...carte.services, ...points] }, demande, mots) : [];
  const donnees = catalogue ? (chercher(catalogue.liste, catalogue.index, texte, {}) as Donnee[]).filter((d) => !DOMAINES_A_PART.has(d.domaine) && !(d.domaine === POPULATION && d.lien)) : [];
  const aAppeler = numeros.filter((n) => {
    const t = ` ${normaliser([n.nom, n.numero, n.numero.replaceAll(' ', ''), ...n.autres, n.quand].join(' '))}`;
    return mots.every((m) => t.includes(` ${m}`));
  });
  const papiers = demarches.flatMap((d) =>
    d.cas
      .filter((c) => {
        const t = ` ${normaliser(`${d.nom} ${d.mots} ${c.nom}`)}`;
        return mots.every((m) => t.includes(` ${m}`));
      })
      .map((c) => ({ cle: c.id, nom: `${d.nom}, ${c.nom.toLowerCase()}`, detail: `${francs(c.montant)}${c.delai ? `, ${c.delai}` : ''}`, lien: `/demarches#${c.id}` })),
  );
  const fixes = prix
    ? listePrix(prix).filter((p) => {
        const t = ` ${normaliser(`prix tarif ${p.nom} ${p.mots}`)}`;
        return mots.every((m) => t.includes(` ${m}`));
      })
    : [];
  const releves = marche
    ? listeMarche(marche).filter((p) => {
        const t = ` ${normaliser(`prix ${p.nom} ${p.mots}`)}`;
        return mots.every((m) => t.includes(` ${m}`));
      })
    : [];
  const trajets = transport
    ? listeTransport(transport).filter((p) => {
        const t = ` ${normaliser(`prix tarif transport ${p.nom} ${p.mots}`)}`;
        return mots.every((m) => t.includes(` ${m}`));
      })
    : [];
  const recensement = population
    ? listePopulation(population).filter((p) => {
        const t = ` ${normaliser(`population habitants recensement ${p.nom} ${p.mots}`)}`;
        return mots.every((m) => t.includes(` ${m}`));
      })
    : [];
  const examens = education
    ? listeEducation(education).filter((e) => {
        const t = ` ${normaliser(`examen résultats réussite ${e.nom} ${e.mots}`)}`;
        return mots.every((m) => t.includes(` ${m}`));
      })
    : [];
  const eleves = ecoles
    ? listeEcoles(ecoles).filter((e) => {
        const t = ` ${normaliser(`école ${e.nom} ${e.mots}`)}`;
        return mots.every((m) => t.includes(` ${m}`));
      })
    : [];
  const tousDans = (texte: string) => {
    const t = ` ${normaliser(texte)}`;
    return mots.every((m) => t.includes(` ${m}`));
  };
  const argent = economie ? listeEconomie(economie).filter((e) => tousDans(`économie ${e.nom} ${e.mots}`)) : [];
  const voisinage = quartier && aPied ? listeQuartier({ quartier, aPied }).filter((e) => tousDans(`${e.nom} ${e.mots}`)) : [];
  const duFAMILLE = famille ? listeFamille(famille).filter((e) => tousDans(`${e.nom} ${e.mots}`)) : [];
  const duSOINS = soins ? listeSeSoigner(soins).filter((e) => tousDans(`${e.nom} ${e.mots}`)) : [];
  const duSECURITE = securite ? listeSecurite(securite).filter((e) => tousDans(`${e.nom} ${e.mots}`)) : [];
  const duMETROPOLES = metropoles ? listeGrandesVilles(metropoles).filter((e) => tousDans(`${e.nom} ${e.mots}`)) : [];
  const debrouille = listeMetiers(metiers).filter((e) => tousDans(`${e.nom} ${e.mots}`));
  const emplois = travail ? listeTravail(travail).filter((e) => tousDans(`travail ${e.nom} ${e.mots}`)) : [];
  const champs = agriculture ? listeAgriculture(agriculture).filter((e) => tousDans(`agriculture ${e.nom} ${e.mots}`)) : [];
  const echanges = commerce ? listeCommerce(commerce).filter((e) => tousDans(`commerce extérieur ${e.nom} ${e.mots}`)) : [];
  const fetesEtSport = culture ? listeCulture(culture).filter((e) => tousDans(`${e.nom} ${e.valeur} ${e.mots}`)) : [];
  const milieu = nature ? listeNature(nature).filter((e) => tousDans(`${e.nom} ${e.valeur} ${e.mots}`)) : [];
  const reseau = telephone ? listeTelephone(telephone).filter((e) => tousDans(`${e.nom} ${e.valeur} ${e.mots}`)) : [];
  const maison = logement ? listeLogement(logement).filter((e) => tousDans(`${e.nom} ${e.valeur} ${e.mots}`)) : [];
  const votes = viePublique ? listeViePublique(viePublique).filter((e) => tousDans(`${e.nom} ${e.valeur} ${e.mots}`)) : [];
  const calculs = economie && travail && prix && budget && marche && transport && logement && demarches.length && population && telephone && agriculture && commerce && nature ? [...listeSmig({ budget, prix, marche, transport, logement }), ...listeTemps({ budget, prix, marche, transport, logement, demarches }), ...listePaniers({ budget, prix, marche, transport, logement }), ...listeJour({ economie, population, logement, telephone, agriculture, commerce, nature, travail }), ...listeCalculs({ economie, travail, smig: prix.smig })].filter((e) => tousDans(`${e.nom} ${e.valeur} ${e.mots}`)) : [];
  const dehors = cout && prix && budget && marche && telephone && transport && logement ? [...listeCout({ cout, prix, budget, marche, telephone }), ...listeVies({ cout, prix, budget, marche, telephone, transport, logement })].filter((e) => tousDans(`${e.nom} ${e.valeur} ${e.mots}`)) : [];
  const expliques = [...MOTS_RELEVES.map((m) => ({ ...m, page: '/releves' })), ...(quartier ? MOTS_QUARTIER.map((m) => ({ ...m, page: '/quartier' })) : []), ...(economie ? MOTS_ECONOMIE.map((m) => ({ ...m, page: '/economie' })) : []), ...(travail ? MOTS_TRAVAIL.map((m) => ({ ...m, page: '/travail' })) : []), ...(agriculture ? MOTS_AGRICULTURE.map((m) => ({ ...m, page: '/agriculture' })) : []), ...(commerce ? MOTS_COMMERCE.map((m) => ({ ...m, page: '/commerce-exterieur' })) : []), ...(culture ? MOTS_CULTURE.map((m) => ({ ...m, page: '/culture' })) : []), ...(nature ? MOTS_NATURE.map((m) => ({ ...m, page: '/nature' })) : []), ...(telephone ? MOTS_TELEPHONE.map((m) => ({ ...m, page: '/telephone' })) : []), ...(logement ? MOTS_LOGEMENT.map((m) => ({ ...m, page: '/logement' })) : []), ...(viePublique ? MOTS_VIE_PUBLIQUE.map((m) => ({ ...m, page: '/vie-publique' })) : []), ...(economie ? MOTS_CALCULS.map((m) => ({ ...m, page: '/calculs' })) : [])].filter((m) => tousDans(`mot définition ${m.nom}`));
  return [
    // En premier : on le cherche souvent dans l'urgence.
    grouper('Numéros à appeler', aAppeler.map((n) => ({ cle: n.id, nom: `${n.numero}, ${n.nom}`, detail: n.quand, lien: `/numeros-utiles#${n.id}` }))),
    grouper('Papiers et démarches', papiers, '/demarches'),
    grouper('Prix officiels', fixes.map((p) => ({ cle: p.id, nom: `${p.nom}${INSECABLE}: ${francs(p.montant)}`, detail: p.unite, lien: `/prix-officiels#${p.groupe}` })), '/prix-officiels'),
    grouper('Prix du marché', releves.map((p) => ({ cle: p.id, nom: `${p.nom}${INSECABLE}: ${francs(p.montant)}`, detail: p.unite, lien: `/prix-du-marche#${p.ancre}` })), '/prix-du-marche'),
    grouper('Coût de la vie', dehors.map((e) => ({ cle: `cout-${e.id}`, nom: `${e.nom}${INSECABLE}: ${e.valeur}`, detail: e.detail, lien: `/cout-de-la-vie${e.lien}` })), '/cout-de-la-vie'),
    grouper('Prix des trajets', trajets.map((p) => ({ cle: p.id, nom: `${p.nom}${INSECABLE}: ${p.valeur}`, detail: p.unite, lien: `/transport#${p.ancre}` })), '/transport'),
    grouper('Sujets', pages),
    grouper('Carte du pays', pays ? dansLePays(pays, mots) : [], CHEMIN_PAYS),
    grouper('Communes et quartiers', reponses.filter((r) => !r.service).map(versResultat(cheminCommune))),
    grouper("Lieux d'Abidjan", reponses.filter((r) => r.service).map(versResultat(cheminCommune))),
    ...villes.flatMap((v) => {
      // La ville elle-même est déjà dans les sujets.
      const siennes = surLaCarte(v, demande, mots).filter((r) => r.cle !== v.commune.id);
      const vers = versResultat(() => cheminVille(v.carte.id));
      return [grouper(`Quartiers de ${v.carte.nom}`, siennes.filter((r) => !r.service).map(vers)), grouper(`Lieux de ${v.carte.nom}`, siennes.filter((r) => r.service).map(vers))];
    }),
    grouper('Mots expliqués', expliques.map((m) => ({ cle: m.id, nom: m.nom, detail: m.texte, lien: `${m.page}#${m.id}` })), `${expliques[0]?.page}#mots`),
    grouper('Agriculture', champs.map((e) => ({ cle: e.id, nom: `${e.nom}${INSECABLE}: ${e.valeur}`, detail: e.detail, lien: `/agriculture${e.lien}` })), '/agriculture'),
    grouper('Commerce extérieur', echanges.map((e) => ({ cle: e.id, nom: `${e.nom}${INSECABLE}: ${e.valeur}`, detail: e.detail, lien: `/commerce-exterieur${e.lien}` })), '/commerce-exterieur'),
    grouper('Culture et sport', fetesEtSport.map((e) => ({ cle: e.id, nom: `${e.nom}${INSECABLE}: ${e.valeur}`, detail: e.detail, lien: `/culture${e.lien}` })), '/culture'),
    grouper('Nature et climat', milieu.map((e) => ({ cle: e.id, nom: `${e.nom}${INSECABLE}: ${e.valeur}`, detail: e.detail, lien: `/nature${e.lien}` })), '/nature'),
    grouper('Logement, eau et énergie', maison.map((e) => ({ cle: e.id, nom: `${e.nom}${INSECABLE}: ${e.valeur}`, detail: e.detail, lien: `/logement${e.lien}` })), '/logement'),
    grouper('Vie publique et élections', votes.map((e) => ({ cle: e.id, nom: `${e.nom}${INSECABLE}: ${e.valeur}`, detail: e.detail, lien: `/vie-publique${e.lien}` })), '/vie-publique'),
    grouper('Nos calculs', calculs.map((e) => ({ cle: `calcul-${e.id}`, nom: `${e.nom}${INSECABLE}: ${e.valeur}`, detail: e.detail, lien: `/calculs${e.lien}` })), '/calculs'),
    grouper('Téléphone et internet', reseau.map((e) => ({ cle: e.id, nom: `${e.nom}${INSECABLE}: ${e.valeur}`, detail: e.detail, lien: `/telephone${e.lien}` })), '/telephone'),
    grouper(METIERS, debrouille.map((e) => ({ cle: `metier-${e.id}`, nom: `${e.nom}${INSECABLE}: ${e.valeur}`, detail: e.detail, lien: `/metiers${e.lien}` })), '/metiers'),
    grouper(QUARTIER, voisinage.map((e) => ({ cle: `quartier-${e.id}`, nom: `${e.nom}${INSECABLE}: ${e.valeur}`, detail: e.detail, lien: `/quartier${e.lien}` })), '/quartier'),
    grouper(FAMILLE, duFAMILLE.map((e) => ({ cle: `famille-${e.id}`, nom: `${e.nom}${INSECABLE}: ${e.valeur}`, detail: e.detail, lien: `/famille${e.lien}` })), '/famille'),
    grouper(SOINS, duSOINS.map((e) => ({ cle: `soins-${e.id}`, nom: `${e.nom}${INSECABLE}: ${e.valeur}`, detail: e.detail, lien: `/se-soigner${e.lien}` })), '/se-soigner'),
    grouper(SECURITE, duSECURITE.map((e) => ({ cle: `securite-${e.id}`, nom: `${e.nom}${INSECABLE}: ${e.valeur}`, detail: e.detail, lien: `/securite${e.lien}` })), '/securite'),
    grouper(METROPOLES, duMETROPOLES.map((e) => ({ cle: `metropoles-${e.id}`, nom: `${e.nom}${INSECABLE}: ${e.valeur}`, detail: e.detail, lien: `/grandes-villes${e.lien}` })), '/grandes-villes'),
    grouper('Travail', emplois.map((e) => ({ cle: e.id, nom: `${e.nom}${INSECABLE}: ${e.valeur}`, detail: e.detail, lien: `/travail${e.lien}` })), '/travail'),
    grouper('Économie', argent.map((e) => ({ cle: e.id, nom: `${e.nom}${INSECABLE}: ${e.valeur}`, detail: e.detail, lien: `/economie${e.lien}` })), '/economie'),
    grouper('Examens', examens.map((e) => ({ cle: e.id, nom: `${e.nom}${INSECABLE}: ${e.valeur}`, detail: e.detail, lien: `/education${e.lien}` })), '/education'),
    grouper('Écoles et élèves', eleves.map((e) => ({ cle: e.id, nom: `${e.nom}${INSECABLE}: ${e.valeur}`, detail: e.detail, lien: `/education${e.lien}` })), '/education#ecoles'),
    grouper('Population', recensement.map((p) => ({ cle: p.id, nom: `${p.nom}${INSECABLE}: ${p.valeur}`, detail: p.detail, lien: `/population${p.lien}` })), '/population'),
    grouper(
      'Chiffres',
      donnees.map((d) => ({ cle: d.id, nom: d.valeur, detail: `${d.domaine}${INSECABLE}: ${d.texte}`, lien: d.lien ?? `${CHEMIN_DONNEES}?cherche=${encodeURIComponent(`${d.valeur} ${d.texte}`)}#catalogue` })),
      `${CHEMIN_DONNEES}?cherche=${q}#catalogue`,
    ),
    grouper(
      'Dans les listes',
      listes.flatMap(({ liste, index, sujet, chemin }) => {
        // « pharmacie cocody » : le premier mot désigne la liste, le second se cherche dedans.
        const titre = normaliser(`${sujet} ${liste.nom}`);
        const dedans = mots.filter((m) => !titre.includes(m)).join(' ');
        const n = dedans ? chercher(liste, index, dedans, {}).length : 0;
        return n ? [{ cle: `${sujet}-${liste.id}`, nom: `${sujet}, ${liste.nom.toLowerCase()}`, detail: `${nombre(n)} ligne${n > 1 ? 's' : ''}`, lien: `${chemin}?liste=${liste.id}&cherche=${encodeURIComponent(dedans)}#details` }] : [];
      }),
    ),
  ].filter((g) => g.total > 0);
}
