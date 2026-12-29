/** La recherche dans tout le site : sujets, communes, quartiers, lieux, chiffres et listes. */
import { cheminCommune, chercherQuartier, ouvrirAbidjan, ouvrirPoints, SERVICES, type Abidjan, type Lieux, type Reponse, type Service } from '../carte/abidjan';
import { cheminLieu, NIVEAUX, ouvrirPays, type Pays } from '../carte/pays';
import { lireVille, type Ville } from '../carte/ville';
import { INSECABLE } from '../contenu/format';
import { MOTS_DU_QUOTIDIEN } from '../contenu/mots-du-quotidien';
import { charger } from '../data/chargement';
import type { Agriculture, APied, BudgetDuMois, CommerceExterieur, CoutDeLaVie, Demarche, Ecoles, Economie, Education, Lignes, Logement, Metier, Nature, NumeroUtile, Population, PrixMarche, PrixOfficiels, Quartier, Telephone, Transport, Travail, VieCulturelle, ViePublique } from '../data/types';
import { listeAgriculture, MOTS as MOTS_AGRICULTURE } from '../domaines/agriculture';
import { listeCalculs, MOTS as MOTS_CALCULS } from '../domaines/calculs';
import { HABITANTS, listeCatalogue, pageDuLien, rassembler, type Donnee } from '../domaines/catalogue';
import { listeCommerce, MOTS as MOTS_COMMERCE } from '../domaines/commerce';
import { ouvrirDomaine } from '../domaines/contenus';
import { listeCout } from '../domaines/cout';
import { listeCulture, MOTS as MOTS_CULTURE } from '../domaines/culture';
import { adresse } from '../domaines/demenagements';
import { listeEcoles } from '../domaines/ecoles';
import { listeEconomie, MOTS as MOTS_ECONOMIE } from '../domaines/economie';
import { listeEducation } from '../domaines/education';
import { listeFamille } from '../domaines/famille';
import { cheminFiche, ouvrirSerie, SERIES, texteDeFiche, type Fiche, type Serie } from '../domaines/fiches';
import { listeGrandesVilles } from '../domaines/grandes-villes';
import { listeJour } from '../domaines/jour';
import { listeLogement, MOTS as MOTS_LOGEMENT } from '../domaines/logement';
import { listeMarche } from '../domaines/marche';
import { listeMetiers } from '../domaines/metiers';
import { listeNature, MOTS as MOTS_NATURE } from '../domaines/nature';
import { francs, nombre } from '../domaines/outils';
import { listePaniers } from '../domaines/panier';
import { situer } from '../domaines/pays';
import { listePopulation } from '../domaines/population';
import { listePrix } from '../domaines/prix';
import { listeQuartier, MOTS as MOTS_QUARTIER } from '../domaines/quartier';
import { chercher, corriger, indexer, motsDe, normaliser } from '../domaines/recherche';
import { CHEMIN_A_PROPOS, CHEMIN_ABIDJAN, CHEMIN_BESOINS, CHEMIN_COMPARER, CHEMIN_COUPURES, CHEMIN_DONNEES, CHEMIN_FICHE, CHEMIN_PAYS, CHEMIN_QUESTIONS, CHEMIN_TRAJET, cheminVille, FAMILLES, PRATIQUES, REGISTRE, SUJETS, VILLES } from '../domaines/registre';
import { MOTS as MOTS_RELEVES } from '../domaines/releves';
import { listeSeSoigner } from '../domaines/se-soigner';
import { listeSecurite } from '../domaines/securite';
import { listeSmig } from '../domaines/smig';
import type { ChiffreDePage } from '../domaines/catalogue';
import { listeSujet, ouvrirSujet, SUJETS_ECRITS, type SujetEnDonnees } from '../domaines/sujets';
import { listeLignes } from '../domaines/lignes';
import { listeTelephone, MOTS as MOTS_TELEPHONE } from '../domaines/telephone';
import { listeTemps } from '../domaines/temps';
import { listeTransport } from '../domaines/transport';
import { listeTravail, MOTS as MOTS_TRAVAIL } from '../domaines/travail';
import type { Liste } from '../domaines/types';
import { listeViePublique, MOTS as MOTS_VIE_PUBLIQUE } from '../domaines/vie-publique';
import { listeVies } from '../domaines/vies';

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
  fiches?: { serie: Serie; fiche: Fiche; texte: string }[];
  sujets?: { chemin: string; chiffres: ChiffreDePage[]; mots: SujetEnDonnees['mots'] }[];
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
  lignes?: Lignes;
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
  async () => ({ numeros: await charger('numeros-utiles'), demarches: await charger('demarches'), prix: await charger('prix-officiels'), marche: await charger('prix-marche'), transport: await charger('transport'), population: await charger('population'), education: await charger('education'), ecoles: await charger('ecoles'), economie: await charger('economie'), travail: await charger('travail'), metiers: (await charger('metiers')).metiers, metropoles: await charger('grandes-villes'), securite: await charger('securite'), soins: await charger('se-soigner'), famille: await charger('famille'), quartier: await charger('quartier'), aPied: await charger('a-pied'), agriculture: await charger('agriculture'), commerce: await charger('commerce-exterieur'), culture: await charger('culture'), nature: await charger('nature'), telephone: await charger('telephone'), lignes: await charger('lignes'), logement: await charger('logement'), viePublique: await charger('vie-publique'), budget: await charger('budget-du-mois'), cout: await charger('cout-de-la-vie') }),
  async () => ({ fiches: (await Promise.all(SERIES.map(async (serie) => (await ouvrirSerie(serie)).map((fiche) => ({ serie, fiche, texte: texteDeFiche(serie, fiche) }))))).flat(), sujets: await Promise.all(SUJETS_ECRITS.map(async (id) => ({ chemin: SUJETS.find((s) => s.id === id)!.chemin, chiffres: await listeSujet(id), mots: (await ouvrirSujet(id)!).mots }))) }),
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

/** Ces pages ont leur propre groupe de résultats : leurs chiffres ne sortent pas une deuxième fois. */
const APART = new Set<string>([...PRATIQUES.filter((p) => p.id !== 'releves').map((p) => p.nom), HABITANTS]);

/** Ce qu'on demande le plus passe avant les pages et les lieux. */
const DABORD = ['prix', 'smig', 'eau-et-courant', 'manger', 'cout-de-la-vie', 'transport'];
const RANGS = FAMILLES.flatMap((f) => f.pages as readonly string[]);

interface Trouve {
  /** L'identifiant, avec le préfixe de son fichier quand deux fichiers peuvent donner le même. */
  cle: string;
  nom: string;
  valeur: string;
  detail: string;
  /** L'adresse, ancienne ou nouvelle. */
  lien: string;
}

/** Les chiffres trouvés, un groupe par page. */
function parPage(trouves: readonly Trouve[]): { id: string; groupe: Groupe }[] {
  const pages = new Map<string, { nom: string; chemin: string; resultats: Resultat[] }>();
  for (const { cle, nom, valeur, detail, lien } of trouves) {
    const la = adresse(lien);
    const page = pageDuLien(la)!;
    const p = pages.get(page.id) ?? { nom: page.nom, chemin: page.chemin, resultats: [] };
    p.resultats.push({ cle, nom: `${nom}${INSECABLE}: ${valeur}`, detail, lien: la });
    pages.set(page.id, p);
  }
  return [...pages].toSorted(([a], [b]) => RANGS.indexOf(a) - RANGS.indexOf(b)).map(([id, p]) => ({ id, groupe: grouper(p.nom, p.resultats, p.chemin) }));
}

const DU_QUOTIDIEN = MOTS_DU_QUOTIDIEN.flatMap(([lien, quoi, mots]) => mots.split(', ').map((m) => ({ lien, quoi, mots: motsDe(m) })));

/** L'endroit qui répond aux mots de tous les jours. L'expression la plus complète gagne : « facture cie » passe avant « cie ». */
function duQuotidien(mots: readonly string[]): Resultat[] {
  const pareil = (dit: string, connu: string) => dit === connu || (connu.length > 4 && dit.startsWith(connu)) || (dit.length > 3 && connu.startsWith(dit));
  const trouves = DU_QUOTIDIEN.filter((x) => x.mots.length > 0 && x.mots.every((c) => mots.some((d) => pareil(d, c))));
  const note = (x: (typeof DU_QUOTIDIEN)[number]) => x.mots.length * 10 + x.mots.filter((c) => mots.includes(c)).length;
  const liens = new Map<string, Resultat>();
  for (const { lien, quoi } of trouves.toSorted((a, b) => note(b) - note(a))) if (!liens.has(lien)) liens.set(lien, { cle: `quotidien-${lien}`, nom: quoi, detail: pageDuLien(lien)?.nom ?? null, lien });
  return [...liens.values()].slice(0, 3);
}

/** Les mots que le site connaît, pour corriger une faute de frappe. */
let connus: Set<string> | null = null;
const vocabulaire = () => (connus ??= new Set([...PAGES.map((p) => `${p.nom} ${p.mots}`), ...MOTS_DU_QUOTIDIEN.map(([, , m]) => m)].flatMap((t) => motsDe(t.replaceAll(',', ' ')))));

/** La demande sans ses fautes de frappe. null : rien à corriger. */
export function autreEcriture(demande: string): string | null {
  const mots = motsDe(demande);
  const justes = mots.map((m) => corriger(m, vocabulaire()));
  return justes.some((m, i) => m !== mots[i]) ? justes.join(' ') : null;
}

export function chercherPartout({ lignes, numeros = [], demarches = [], prix, marche, transport, population, education, ecoles, economie, travail, metiers = [], fiches = [], sujets = [], metropoles, securite, soins, famille, quartier, aPied, agriculture, commerce, culture, nature, telephone, logement, viePublique, budget, cout, pays, carte, villes = [], points = [], catalogue, listes = [] }: Matiere, demande: string): Groupe[] {
  const mots = motsDe(demande);
  if (!mots.length) return [];
  const texte = mots.join(' ');
  const q = encodeURIComponent(texte);
  const directs = duQuotidien(mots);
  const pages = PAGES.filter((p) => !directs.some((r) => r.lien === p.lien)).filter((p) => {
    const t = normaliser(`${p.nom} ${p.mots}`);
    return mots.every((m) => ` ${t}`.includes(` ${m}`));
  });
  const reponses = carte ? surLaCarte({ ...carte, services: [...carte.services, ...points] }, demande, mots) : [];
  const donnees = catalogue ? (chercher(catalogue.liste, catalogue.index, texte, {}) as Donnee[]).filter((d) => !d.lien || !APART.has(d.domaine)) : [];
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
    ? listeEducation(education, cout?.ecole).filter((e) => {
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
  // Le nom demandé passe avant une fiche qui ne fait qu'en parler.
  const decrites = fiches
    .filter((f) => mots.every((m) => ` ${f.texte}`.includes(` ${m}`)))
    .toSorted((a, b) => Number(tousDans(b.fiche.nom)) - Number(tousDans(a.fiche.nom)))
    .map(({ serie, fiche }): Resultat => ({ cle: `${serie.id}-${fiche.id}`, nom: fiche.nom, detail: fiche.phrase, lien: cheminFiche(serie, fiche.id) }));
  const debrouille = listeMetiers(metiers).filter((e) => tousDans(`${e.nom} ${e.mots}`));
  const emplois = travail ? listeTravail(travail).filter((e) => tousDans(`travail ${e.nom} ${e.mots}`)) : [];
  const champs = agriculture ? listeAgriculture(agriculture).filter((e) => tousDans(`agriculture ${e.nom} ${e.mots}`)) : [];
  const echanges = commerce ? listeCommerce(commerce).filter((e) => tousDans(`commerce extérieur ${e.nom} ${e.mots}`)) : [];
  const fetesEtSport = culture ? listeCulture(culture).filter((e) => tousDans(`${e.nom} ${e.valeur} ${e.mots}`)) : [];
  const milieu = nature ? listeNature(nature).filter((e) => tousDans(`${e.nom} ${e.valeur} ${e.mots}`)) : [];
  const desLignes = lignes ? listeLignes(lignes).filter((e) => tousDans(`${e.nom} ${e.mots}`)) : [];
  const reseau = telephone ? listeTelephone(telephone).filter((e) => tousDans(`${e.nom} ${e.valeur} ${e.mots}`)) : [];
  const maison = logement ? listeLogement(logement).filter((e) => tousDans(`${e.nom} ${e.valeur} ${e.mots}`)) : [];
  const votes = viePublique ? listeViePublique(viePublique).filter((e) => tousDans(`${e.nom} ${e.valeur} ${e.mots}`)) : [];
  const calculs = economie && travail && prix && budget && marche && transport && logement && demarches.length && population && telephone && agriculture && commerce && nature ? [...listeSmig({ budget, prix, marche, transport, logement }), ...listeTemps({ budget, prix, marche, transport, logement, demarches }), ...listePaniers({ budget, prix, marche, transport, logement }), ...listeJour({ economie, population, logement, telephone, agriculture, commerce, nature, travail }), ...listeCalculs({ economie, travail, smig: prix.smig })].filter((e) => tousDans(`${e.nom} ${e.valeur} ${e.mots}`)) : [];
  const dehors = cout && prix && budget && marche && telephone && transport && logement && education ? [...listeCout({ cout, prix, budget, marche, telephone }), ...listeVies({ cout, prix, budget, marche, telephone, transport, logement, universite: education.universite })].filter((e) => tousDans(`${e.nom} ${e.valeur} ${e.mots}`)) : [];
  const expliques = [...MOTS_RELEVES.map((m) => ({ ...m, page: '/releves' })), ...(quartier ? MOTS_QUARTIER.map((m) => ({ ...m, page: '/quartier' })) : []), ...(economie ? MOTS_ECONOMIE.map((m) => ({ ...m, page: '/economie' })) : []), ...(travail ? MOTS_TRAVAIL.map((m) => ({ ...m, page: '/travail' })) : []), ...(agriculture ? MOTS_AGRICULTURE.map((m) => ({ ...m, page: '/agriculture' })) : []), ...(commerce ? MOTS_COMMERCE.map((m) => ({ ...m, page: '/commerce-exterieur' })) : []), ...(culture ? MOTS_CULTURE.map((m) => ({ ...m, page: '/culture' })) : []), ...(nature ? MOTS_NATURE.map((m) => ({ ...m, page: '/nature' })) : []), ...(telephone ? MOTS_TELEPHONE.map((m) => ({ ...m, page: '/telephone' })) : []), ...(logement ? MOTS_LOGEMENT.map((m) => ({ ...m, page: '/logement' })) : []), ...(viePublique ? MOTS_VIE_PUBLIQUE.map((m) => ({ ...m, page: '/vie-publique' })) : []), ...sujets.flatMap((s) => s.mots.map((m) => ({ ...m, page: s.chemin }))), ...(economie ? MOTS_CALCULS.map((m) => ({ ...m, page: '/calculs' })) : [])].filter((m) => tousDans(`mot définition ${m.nom}`));
  const de = (prefixe: string, chemin: string) => (e: { id: string; nom: string; valeur: string; detail: string; lien: string }): Trouve => ({ cle: `${prefixe}${e.id}`, nom: e.nom, valeur: e.valeur, detail: e.detail, lien: `${chemin}${e.lien}` });
  const chiffres = parPage([
    ...fixes.map((p) => ({ cle: p.id, nom: p.nom, valeur: francs(p.montant), detail: p.unite, lien: `/prix-officiels#${p.groupe}` })),
    ...releves.map((p) => ({ cle: p.id, nom: p.nom, valeur: francs(p.montant), detail: p.unite, lien: `/prix-du-marche#${p.ancre}` })),
    ...trajets.map((p) => ({ cle: p.id, nom: p.nom, valeur: p.valeur, detail: p.unite, lien: `/transport#${p.ancre}` })),
    ...dehors.map(de('cout-', '/cout-de-la-vie')),
    ...champs.map(de('', '/agriculture')),
    ...echanges.map(de('', '/commerce-exterieur')),
    ...fetesEtSport.map(de('', '/culture')),
    ...milieu.map(de('', '/nature')),
    ...maison.map(de('', '/logement')),
    ...votes.map(de('', '/vie-publique')),
    ...desLignes.map(de('', '/lignes')),
    ...reseau.map(de('', '/telephone')),
    ...debrouille.map(de('metier-', '/metiers')),
    ...voisinage.map(de('quartier-', '/quartier')),
    ...duFAMILLE.map(de('famille-', '/famille')),
    ...duSOINS.map(de('soins-', '/se-soigner')),
    ...duSECURITE.map(de('securite-', '/securite')),
    ...duMETROPOLES.map(de('metropoles-', '/grandes-villes')),
    ...emplois.map(de('', '/travail')),
    ...argent.map(de('', '/economie')),
    ...examens.map(de('', '/education')),
    ...eleves.map(de('', '/education')),
    ...recensement.map(de('', '/population')),
    ...calculs.map(de('calcul-', '/calculs')),
    ...sujets.flatMap(({ chemin, chiffres: siens }) => siens.filter((e) => tousDans(`${e.nom} ${e.valeur} ${e.mots}`)).map(de('sujet-', chemin))),
  ]);
  const repond = directs[0]?.lien && pageDuLien(directs[0].lien)?.id;
  const ordre = [...new Set([...(repond ? [repond] : []), ...DABORD])];
  return [
    // En premier : on le cherche souvent dans l'urgence.
    grouper('Numéros à appeler', aAppeler.map((n) => ({ cle: n.id, nom: `${n.numero}, ${n.nom}`, detail: n.quand, lien: `/numeros-utiles#${n.id}` }))),
    // Puis la page qui répond, les fiches, les lieux, et les chiffres à la fin.
    // Un papier trouvé donne son prix tout de suite : il passe devant la page des papiers.
    ...(directs[0]?.lien?.startsWith('/demarches#') ? [grouper('Papiers et démarches', papiers, '/demarches')] : []),
    grouper('Sujets', [...directs.filter((r) => !papiers.length || !r.lien!.startsWith('/demarches#')), ...pages]),
    grouper('Fiches', decrites),
    ...(directs[0]?.lien?.startsWith('/demarches#') ? [] : [grouper('Papiers et démarches', papiers, '/demarches')]),
    grouper('Carte du pays', pays ? dansLePays(pays, mots) : [], CHEMIN_PAYS),
    grouper('Communes et quartiers', reponses.filter((r) => !r.service).map(versResultat(cheminCommune))),
    grouper("Lieux d'Abidjan", reponses.filter((r) => r.service).map(versResultat(cheminCommune))),
    ...villes.flatMap((v) => {
      // La ville elle-même est déjà dans les sujets.
      const siennes = surLaCarte(v, demande, mots).filter((r) => r.cle !== v.commune.id);
      const vers = versResultat(() => cheminVille(v.carte.id));
      return [grouper(`Quartiers de ${v.carte.nom}`, siennes.filter((r) => !r.service).map(vers)), grouper(`Lieux de ${v.carte.nom}`, siennes.filter((r) => r.service).map(vers))];
    }),
    // Les chiffres de la page qui répond, avant ceux des autres.
    ...ordre.flatMap((id) => chiffres.filter((c) => c.id === id)).map((c) => c.groupe),
    grouper('Mots expliqués', expliques.map((m) => ({ cle: m.id, nom: m.nom, detail: m.texte, lien: adresse(`${m.page}#${m.id}`) }))),
    ...chiffres.filter((c) => !ordre.includes(c.id)).map((c) => c.groupe),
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
