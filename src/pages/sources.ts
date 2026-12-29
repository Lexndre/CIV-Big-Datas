import type { Agriculture, APied, CommerceExterieur, CoutDeLaVie, Demarche, Ecoles, Education, Famille, Lignes, Logement, Metier, Nature, NumeroUtile, Pays, Population, PreuvePrix, PrixMarche, PrixOfficiels, Quartier, Recettes, Releves, Securite, SeLancer, SeSoigner, Telephone, TempsDeTrajet, Transport, Travail, VieCulturelle, ViePublique } from '../data/types';
import { preuveDuPib, type Bases } from '../domaines/calculs';
import type { Matieres } from '../domaines/grandes-villes';
import type { BasesDuJour } from '../domaines/jour';
import { preuveAPied } from '../domaines/quartier';
import type { Matiere } from '../domaines/regions';
import type { BasesDuTemps } from '../domaines/temps';
import type { BasesDesVies } from '../domaines/vies';

interface Appui {
  quoi: string;
  sources: readonly { nom: string; adresse: string }[];
}

/** Chaque source une seule fois, avec tout ce qu'elle appuie. */
function parAdresse(appuis: readonly Appui[]) {
  const sources = new Map<string, { nom: string; adresse: string; quoi: Set<string> }>();
  for (const { quoi, sources: siennes } of appuis)
    for (const { nom, adresse } of siennes) {
      const s = sources.get(adresse) ?? { nom, adresse, quoi: new Set<string>() };
      s.quoi.add(quoi);
      sources.set(adresse, s);
    }
  return [...sources.values()];
}

export const regrouperSources = (appuis: readonly Appui[]) => parAdresse(appuis).map((s) => ({ ...s, quoi: [...s.quoi].join(', ') }));

/** Les sources de quelques parties d'un fichier, sous le nom que le site leur donne. */
const nommees = <C extends string>(noms: Record<C, string>, objet: Record<C, Pick<PreuvePrix, 'sources'>>, cles: readonly C[]) => regrouperSources(cles.map((c) => ({ quoi: noms[c], sources: objet[c].sources })));

export const sourcesDesNumeros = (numeros: readonly NumeroUtile[]) =>
  parAdresse(numeros.map((n) => ({ quoi: n.numero, sources: n.sources }))).map((s) => ({ ...s, quoi: `numéro${s.quoi.size > 1 ? 's' : ''} ${[...s.quoi].join(', ')}` }));

/** « Les prix » : le marché, le carburant et le gaz. */
export const sourcesDesCourses = (m: PrixMarche, prix: PrixOfficiels) =>
  regrouperSources([
    { quoi: 'huit produits au kilo', sources: m.bulletin.sources },
    { quoi: 'pain', sources: m.pain.sources },
    { quoi: 'huile raffinée', sources: m.huile_raffinee.sources },
    { quoi: 'huile rouge', sources: m.huile_rouge.sources },
    { quoi: 'attiéké', sources: m.attieke?.sources ?? [] },
    { quoi: 'carburant', sources: prix.carburant.sources },
    { quoi: 'gaz', sources: prix.gaz.sources },
  ]);

export const sourcesDesReleves = (regles: Releves['regles'], bulletin: PrixMarche['bulletin']) =>
  regrouperSources([
    { quoi: 'le nombre de prix et le prix du milieu', sources: regles.sources },
    { quoi: 'les prix montrés en exemple', sources: bulletin.sources },
  ]);

export const sourcesDuCout = ({ cout, budget, prix, marche, telephone, transport, logement, universite }: BasesDesVies) =>
  regrouperSources([
    { quoi: 'le garba', sources: cout.publies.flatMap((p) => p.sources) },
    { quoi: "le repas à l'université", sources: cout.universite.sources },
    { quoi: "l'eau en sachet", sources: cout.eau.sources },
    { quoi: "l'eau du robinet", sources: prix.eau.sources },
    { quoi: 'le savon et la lessive', sources: cout.menage.sources },
    { quoi: 'les couches', sources: cout.couches.sources },
    { quoi: 'le téléphone', sources: telephone.usages.sources },
    { quoi: 'la coupe homme', sources: cout.coupes.sources },
    { quoi: 'les tresses', sources: cout.tresses.sources },
    { quoi: 'la couture', sources: cout.couturier.sources },
    { quoi: 'la réparation de téléphone', sources: cout.reparation.sources },
    { quoi: 'le plombier', sources: cout.plombier.sources },
    { quoi: 'la rentrée', sources: cout.ecole.sources },
    { quoi: "la bourse et l'inscription", sources: universite.sources },
    { quoi: 'la cité universitaire', sources: cout.chambre.sources },
    { quoi: 'la retraite', sources: [...cout.retraite.sources, ...cout.retraites.sources] },
    { quoi: 'le loyer', sources: logement.loyers.sources },
    { quoi: 'le bus', sources: [...transport.tickets.sources, ...transport.abonnements.sources] },
    { quoi: 'le courant et le gaz', sources: [...prix.electricite.sources, ...prix.gaz.sources] },
    { quoi: 'les retenues sur la paie', sources: [...budget.paie.sources, ...budget.prime.sources] },
    { quoi: 'le SMIG', sources: prix.smig.sources },
    { quoi: 'les heures de travail', sources: budget.duree.sources },
    { quoi: 'les quantités mangées', sources: budget.aliments.sources },
    { quoi: 'les prix du marché', sources: [...marche.bulletin.sources, ...marche.pain.sources, ...marche.huile_raffinee.sources] },
  ]);

export const sourcesDesPlats = ({ recettes: { recettes, prix, sources }, marche, cout }: { recettes: Recettes; marche: PrixMarche; cout: CoutDeLaVie }) =>
  regrouperSources([
    { quoi: 'les recettes', sources: [...new Set(recettes.map((r) => r.source))].map((s) => sources[s]!) },
    { quoi: 'les prix du marché', sources: [...new Set(prix.map((p) => p.source))].map((s) => sources[s]!).concat(marche.bulletin.sources, marche.huile_raffinee.sources) },
    { quoi: 'le garba dehors', sources: cout.publies[0]!.sources },
  ]);

export const sourcesDeManger = ({ cout, budget, marche }: Pick<BasesDesVies, 'cout' | 'budget' | 'marche'>) =>
  regrouperSources([
    { quoi: 'le garba', sources: cout.publies.flatMap((p) => p.sources) },
    { quoi: 'le thon', sources: cout.poisson.sources },
    { quoi: "le repas à l'université", sources: cout.universite.sources },
    { quoi: 'les quantités mangées', sources: budget.aliments.sources },
    { quoi: 'les prix du marché', sources: [...marche.bulletin.sources, ...marche.pain.sources, ...marche.huile_raffinee.sources] },
  ]);

type CleTransport = 'tickets' | 'abonnements' | 'gbaka' | 'woro_woro' | 'taxis_cocody' | 'communal' | 'pointe' | 'taxi' | 'moto_taxi';
const NOMS_TRANSPORT: Record<CleTransport, string> = { tickets: 'tickets de bus', abonnements: 'abonnements', gbaka: 'gbaka', woro_woro: 'wôrô-wôrô', taxis_cocody: 'taxis à Cocody', communal: 'taxi communal', pointe: 'heures de pointe', taxi: 'taxi compteur', moto_taxi: 'moto-taxi' };

export const sourcesDuTransport = (t: Transport, { part_du_budget }: TempsDeTrajet) =>
  regrouperSources([...(Object.keys(NOMS_TRANSPORT) as CleTransport[]).map((k) => ({ quoi: NOMS_TRANSPORT[k], sources: t[k].sources })), { quoi: 'la part du budget', sources: part_du_budget.sources }]);

export const sourcesDesLignes = (lignes: Lignes, { lignes_bus, cars, cars_bouake, cars_estimes }: Transport) =>
  regrouperSources([
    { quoi: 'les lignes et leur dessin', sources: lignes.sources },
    { quoi: 'prix par numéro de bus', sources: lignes_bus.sources },
    { quoi: 'cars', sources: cars.sources },
    { quoi: 'cars de Bouaké', sources: cars_bouake.sources },
    { quoi: 'cars de San-Pédro et Man', sources: cars_estimes.sources },
  ]);

export const sourcesDeLaVoiture = (peages: Transport['peages']) => regrouperSources([{ quoi: 'péages', sources: peages.sources }]);

export const sourcesDesMedias = (reseaux: Telephone['reseaux']) => regrouperSources([{ quoi: 'réseaux sociaux', sources: reseaux.sources }]);

export const sourcesDuTempsDeTrajet = ({ menages, yopougon, autour, pont, attente_bus, attentes_vues }: TempsDeTrajet) =>
  regrouperSources([
    { quoi: 'temps moyen', sources: menages.sources },
    { quoi: 'temps à Yopougon', sources: yopougon.sources },
    { quoi: 'temps depuis Bassam, Bingerville et Dabou', sources: autour.sources },
    { quoi: '4e pont', sources: pont.sources },
    { quoi: "l'attente", sources: [...attente_bus.sources, ...attentes_vues.sources] },
  ]);

export const sourcesDeLEducation = ({ anciennes, sessions, directions, ecolage, annee_ecole }: Education, { annees }: Ecoles, { ecole }: CoutDeLaVie) =>
  regrouperSources([
    { quoi: 'les examens depuis 2013', sources: sessions.sources },
    { quoi: 'les directions régionales', sources: directions.sources },
    { quoi: 'les écoles et les élèves', sources: annees.sources },
    { quoi: 'les examens de 1960 à 2012', sources: anciennes.sources },
    { quoi: "le prix d'une année d'école", sources: [...annee_ecole.sources, ...ecolage.sources, ...ecole.sources] },
  ]);

export const sourcesDesEtudes = ({ universite, bourse_scolaire, technique }: Education, { lire }: Ecoles, { chambre }: CoutDeLaVie) =>
  regrouperSources([
    { quoi: 'lire et écrire', sources: lire.sources },
    { quoi: "les frais et les bourses de l'université", sources: universite.sources },
    { quoi: 'la bourse scolaire', sources: bourse_scolaire.sources },
    { quoi: "l'enseignement technique", sources: technique.sources },
    { quoi: 'la cité universitaire', sources: chambre.sources },
  ]);

export const sourcesDuSmig = ({ smig, budget, prix, marche, transport, logement, demarches, population, pays }: BasesDuTemps & { smig: PrixOfficiels['smig']; population: Population; pays: { decoupage: Pays } }) =>
  regrouperSources([
    { quoi: 'le SMIG', sources: smig.sources },
    { quoi: 'la paie', sources: budget.paie.sources },
    { quoi: 'la prime de transport', sources: budget.prime.sources },
    { quoi: 'les quantités mangées', sources: budget.aliments.sources },
    { quoi: 'les prix du marché', sources: [...marche.bulletin.sources, ...marche.pain.sources, ...marche.huile_raffinee.sources] },
    { quoi: 'les loyers', sources: logement.loyers.sources },
    { quoi: 'les terrains', sources: logement.terrains.sources },
    { quoi: 'la carte des régions', sources: pays.decoupage.sources.slice(0, 1) },
    { quoi: 'le bus', sources: [...transport.tickets.sources, ...transport.abonnements.sources] },
    { quoi: 'le courant', sources: prix.electricite.sources },
    { quoi: "l'eau", sources: prix.eau.sources },
    { quoi: 'le gaz', sources: prix.gaz.sources },
    { quoi: 'les heures de travail', sources: budget.duree.sources },
    { quoi: 'les prix de 2013', sources: budget.en_2013.sources },
    { quoi: "l'essence", sources: prix.carburant.sources },
    { quoi: 'les papiers', sources: demarches.flatMap((d) => d.cas.filter((c) => c.id === 'cni-premiere' || c.id === 'passeport-premier')).flatMap((c) => c.sources) },
    { quoi: 'les régions de la carte', sources: population.regions.sources },
  ]);

export const sourcesDeLEconomieEtDesCalculs = ({ economie, travail, smig, logement, population, telephone, agriculture, commerce, nature }: Bases & BasesDuJour) =>
  regrouperSources([
    { quoi: 'la richesse et les prix', sources: economie.annees.sources },
    { quoi: 'la richesse et les habitants', sources: preuveDuPib(economie).sources },
    { quoi: "l'argent de l'État", sources: economie.etat.sources },
    { quoi: `le budget de ${economie.budget.annee}`, sources: economie.budget.sources },
    { quoi: 'les personnes qui travaillent', sources: travail.emploi.sources },
    { quoi: "les salaires des agents de l'État", sources: travail.salaires.sources },
    { quoi: 'le SMIG', sources: smig.sources },
    { quoi: 'les naissances et les décès', sources: population.annees.sources },
    { quoi: "l'eau et le courant du pays", sources: [...logement.robinet.sources, ...logement.courant.sources] },
    { quoi: "les appels, les SMS et Internet", sources: telephone.usages.sources },
    { quoi: 'le cacao et le cajou', sources: agriculture.cultures.filter((c) => c.id === 'cacao' || c.id === 'anacarde').flatMap((c) => c.production.sources) },
    { quoi: 'le commerce', sources: commerce.annees.sources },
    { quoi: 'la forêt', sources: nature.foret.sources },
    { quoi: 'les entreprises créées', sources: travail.creations.sources },
  ]);

export const sourcesDuPays = (pays: Pays, habitants: PreuvePrix) =>
  regrouperSources([
    { quoi: 'les limites', sources: pays.sources.slice(0, 1) },
    { quoi: 'le découpage', sources: pays.sources.slice(1) },
    { quoi: 'les habitants', sources: habitants.sources },
  ]);

/** Les sources d'une fiche de région : une par domaine compté. */
export const sourcesDesRegions = ({ pays, population, ecoles, education, travail, 'prix-marche': marche }: Matiere) =>
  regrouperSources([
    { quoi: 'les limites', sources: pays.decoupage.sources.slice(0, 1) },
    { quoi: 'la population', sources: population.regions.sources },
    { quoi: 'les villes', sources: population.villes.sources },
    { quoi: "l'école", sources: ecoles.regions.sources },
    { quoi: 'les examens', sources: education.directions.sources },
    { quoi: 'les entreprises', sources: travail.entreprises.sources },
    { quoi: 'les prix au marché', sources: marche.bulletin.sources },
  ]);

export const sourcesDuTravail = ({ emploi, metiers, salaires, prive, cotisations }: Travail, smig: PrixOfficiels['smig']) =>
  regrouperSources([
    { quoi: "l'emploi et le chômage", sources: emploi.sources },
    { quoi: 'le salaire des fonctionnaires', sources: salaires.sources },
    { quoi: 'les salaires du privé', sources: prive.sources },
    { quoi: 'les cotisations', sources: cotisations.sources },
    { quoi: 'le SMIG', sources: smig.sources },
    { quoi: 'les métiers depuis 1991', sources: metiers.sources },
  ]);

export const sourcesDesEntreprises = ({ entreprises, creations }: Travail) =>
  regrouperSources([
    { quoi: 'les entreprises', sources: entreprises.sources },
    { quoi: 'les entreprises créées', sources: creations.sources },
  ]);

export const sourcesDesMetiers = (metiers: readonly Metier[], { entreprises, salaires }: Travail, lancer: SeLancer, smig: PrixOfficiels['smig']) =>
  regrouperSources([...metiers.flatMap((m) => [...m.paroles, ...m.depenses, ...m.horaires, ...m.departs, ...m.apprentissages].map((p) => ({ quoi: m.nom.toLowerCase(), sources: p.sources }))), { quoi: 'les petits commerces du pays', sources: entreprises.sources }, { quoi: "l'apprentissage", sources: lancer.examen.sources }, { quoi: "l'argent du départ à Abidjan", sources: lancer.capital.sources }, { quoi: 'le SMIG', sources: smig.sources }, { quoi: 'les fonctionnaires', sources: salaires.sources }]);

export const sourcesDuQuartier = (q: Quartier, aPied: APied, courant: Logement['courant']) =>
  regrouperSources([
    { quoi: 'les rues, les quartiers et les lieux', sources: preuveAPied(aPied).sources },
    { quoi: 'les coupures de courant', sources: courant.sources },
    { quoi: 'les endroits à risque', sources: q.pluie.sources },
    { quoi: 'le bruit', sources: q.bruit.sources },
    { quoi: 'les ordures', sources: q.ordures.sources },
    { quoi: 'la lumière', sources: q.lumiere.sources },
    { quoi: 'les réseaux', sources: q.reseau.sources },
  ]);

export const sourcesDeLaFamille = (f: Famille, smig: PrixOfficiels['smig']) =>
  regrouperSources([
    { quoi: "la tontine, l'aide et les coups durs", sources: f.tontine.sources },
    { quoi: 'les tontines perdues', sources: f.pertes.sources },
    { quoi: "l'argent de la diaspora", sources: f.diaspora.sources },
    { quoi: 'le mariage civil', sources: f.mairies.sources },
    { quoi: 'la fête', sources: f.fete.sources },
    { quoi: 'le baptême', sources: f.bapteme.sources },
    { quoi: 'les funérailles', sources: [...f.funerailles.sources, ...f.village.sources] },
    { quoi: 'le SMIG', sources: smig.sources },
  ]);

export const sourcesDesSoins = (s: SeSoigner) =>
  regrouperSources([
    { quoi: 'les tarifs du public', sources: s.public.sources },
    { quoi: 'les tarifs du privé', sources: [...s.prive.sources, ...s.cliniques.sources] },
    { quoi: "l'attente et les soins qui manquent", sources: s.attente.sources },
    { quoi: 'le trajet et les naissances', sources: s.trajet.sources },
    { quoi: 'les antibiotiques sans ordonnance', sources: s.antibiotiques.sources },
    { quoi: 'les médicaments de la rue', sources: s.rue.sources },
    { quoi: 'les plantes', sources: s.plantes.sources },
    { quoi: 'les inscrits à la CMU', sources: s.cmu.sources },
    { quoi: 'les pharmacies de garde', sources: s.garde.sources },
  ]);

export const sourcesDesMaladies = (s: SeSoigner) =>
  regrouperSources([
    { quoi: 'les tests en pharmacie', sources: s.tests.sources },
    { quoi: 'le coût du palu', sources: s.palu.sources },
    { quoi: 'le palu des enfants et les vaccins', sources: s.vaccins.sources },
    { quoi: 'le palu dans le pays', sources: s.palu_pays.sources },
    { quoi: 'le vaccin contre le palu', sources: s.vaccin_palu.sources },
  ]);

export const sourcesDeLaSecurite = (s: Securite) =>
  regrouperSources([
    { quoi: 'les accidents de la route', sources: s.route.sources },
    { quoi: 'les accidents de 2026', sources: s.recents.sources },
    { quoi: "le danger ressenti et l'aide", sources: s.danger.sources },
    { quoi: "l'indice de sécurité", sources: s.indice.sources },
  ]);

const DE_LA_CULTURE = { cacao: 'du cacao', cafe: 'du café', anacarde: "de l'anacarde", hevea: "de l'hévéa", coton: 'du coton' } as const;

export const sourcesDeLAgriculture = ({ cultures, filieres, planteur, elevage, peche }: Agriculture) =>
  regrouperSources([
    ...cultures.flatMap(({ id, production, prix }) => [
      { quoi: `la récolte ${DE_LA_CULTURE[id]}`, sources: production.sources },
      { quoi: `le prix ${DE_LA_CULTURE[id]}`, sources: prix.sources },
    ]),
    { quoi: 'la place dans le monde, les planteurs et la part transformée', sources: filieres.sources },
    { quoi: 'ce que coûte un kilo de cacao', sources: planteur.sources },
    { quoi: "l'élevage", sources: elevage.sources },
    { quoi: 'la pêche', sources: peche.sources },
  ]);

export const sourcesDeLaPopulation = ({ pays, ages, regions, villes, croissance, reperes, annees, villes_seules }: Population) =>
  regrouperSources([
    { quoi: 'le pays', sources: pays.sources },
    { quoi: 'les âges', sources: ages.sources },
    { quoi: 'les régions', sources: regions.sources },
    { quoi: 'les villes', sources: villes.sources },
    { quoi: 'la croissance', sources: croissance.sources },
    { quoi: 'naissances et décès aux recensements', sources: reperes.sources },
    { quoi: 'les chiffres de chaque année', sources: annees.sources },
    { quoi: 'les villes sans leurs villages', sources: villes_seules.sources },
  ]);

export const sourcesDesPeuples = ({ langues, prenoms, peuples, religions, nationalites }: Population, { nouchi }: Pick<VieCulturelle, 'nouchi'>) =>
  regrouperSources([
    { quoi: 'les langues', sources: langues.sources },
    { quoi: 'les prénoms', sources: prenoms.sources },
    { quoi: 'les peuples', sources: peuples.sources },
    { quoi: 'les religions', sources: religions.sources },
    { quoi: 'les nationalités', sources: nationalites.sources },
    { quoi: 'le nouchi', sources: nouchi.sources },
  ]);

export const sourcesDuCommerce = ({ annees, produits, pays }: CommerceExterieur) =>
  regrouperSources([
    { quoi: 'les ventes et les achats par an', sources: annees.sources },
    { quoi: 'les produits', sources: produits.sources },
    { quoi: 'les pays', sources: pays.sources },
  ]);

export const sourcesDesGrandesVilles = ({ grandes, population, marche, transport, education, logement }: Omit<Matieres, 'pharmacies'>) =>
  regrouperSources([
    ...grandes.villes.map((v) => ({ quoi: v.nom, sources: v.preuve.sources })),
    { quoi: 'les habitants', sources: population.villes.sources },
    { quoi: 'la ville seule', sources: population.villes_seules.sources },
    { quoi: 'les prix du marché', sources: marche.bulletin.sources },
    { quoi: 'les cars', sources: [...transport.cars.sources, ...transport.cars_estimes.sources] },
    { quoi: 'les examens', sources: education.directions.sources },
    { quoi: 'les loyers', sources: logement.ailleurs.sources },
    { quoi: 'le ciment', sources: logement.ciment.sources },
  ]);

const NOMS_CULTURE: Record<keyof VieCulturelle, string> = { feries: 'jours fériés', histoire: 'dates et capitales', can: "Coupe d'Afrique", mondial: 'Coupe du monde', championnat: 'champions de Côte d\'Ivoire', coupes: "coupes d'Afrique des clubs", medailles: 'médailles', autres: 'autres sports', stades: 'stades', patrimoine: 'patrimoine', fetes: 'fêtes et festivals', musiques: 'genres de musique', artistes: 'artistes et groupes', frise: 'dates de la musique', concerts: 'concerts', festivals: 'festivals de musique', primud: 'PRIMUD', maisons: 'maisons de disques', promoteurs: 'promoteurs et billetteries', droits: "droits d'auteur", ecoutes: 'écoutes en ligne', cinema: 'cinéma', nouchi: 'nouchi', noms: 'origine des noms' };

export const sourcesDuSport = (c: VieCulturelle) => nommees(NOMS_CULTURE, c, ['can', 'mondial', 'championnat', 'coupes', 'medailles', 'autres', 'stades']);
export const sourcesDesTraditions = (c: VieCulturelle) => nommees(NOMS_CULTURE, c, ['feries', 'histoire', 'patrimoine', 'fetes', 'noms', 'championnat', 'can', 'mondial', 'coupes', 'medailles']);
export const sourcesDeLaMusique = (c: VieCulturelle) => nommees(NOMS_CULTURE, c, ['musiques', 'artistes', 'frise', 'concerts', 'festivals', 'primud', 'maisons', 'promoteurs', 'droits', 'ecoutes', 'cinema']);

const NOMS_NATURE: Record<keyof Nature, string> = { climat: 'climat par ville', chaleur: 'chaleur', pluie: 'pluie', air: "qualité de l'air", co2: 'gaz carbonique', foret: 'surface de forêt', sol: 'usage du sol', parcs: 'parcs et réserves', animaux: 'animaux', arbres: 'arbres', fleuves: 'fleuves', reliefs: 'sommets, lacs et côte', orages: 'grosses pluies' };

export const sourcesDeLaNature = (n: Nature) => regrouperSources((Object.keys(NOMS_NATURE) as (keyof Nature)[]).map((k) => ({ quoi: NOMS_NATURE[k], sources: n[k].sources })));

const NOMS_TELEPHONE: Record<Exclude<keyof Telephone, 'forfaits' | 'reseaux'>, string> = { operateurs: 'abonnements par opérateur', wave: 'comptes Wave', lignes: 'lignes mobiles', en_ligne: 'personnes en ligne', maison: 'internet fixe', fixe: 'téléphone fixe', gens: 'équipement des femmes et des hommes', transferts: "frais de l'argent mobile", comptes: 'adultes avec un compte', couverture: 'couverture du réseau', cinq_g: '5G', cables: 'fibre et câbles', debit: 'vitesse', usages: 'appels, SMS et trafic', numeros: 'débuts de numéro' };

export const sourcesDuTelephone = (t: Telephone) =>
  regrouperSources([...(Object.keys(NOMS_TELEPHONE) as (keyof typeof NOMS_TELEPHONE)[]).map((k) => ({ quoi: NOMS_TELEPHONE[k], sources: t[k].sources })), ...t.forfaits.map((f) => ({ quoi: `forfaits ${f.nom}`, sources: f.sources }))]);

const NOMS_LOGEMENT: Record<Exclude<keyof Logement, 'evolution'>, string> = { foyers: 'équipement des foyers', statut: 'propriétaires et locataires', manque: 'logements qui manquent', loyers: 'loyers', bail: 'règles du bail', terrains: 'prix des terrains', courant: 'électricité', barrages: 'barrages', appareils: 'puissance des appareils', robinet: 'eau du robinet', branchement: "branchement à l'eau", corvee: "corvée d'eau", ailleurs: "loyers hors d'Abidjan", ciment: 'prix du ciment', compteurs: 'compteurs prépayés' };

export const sourcesDuLogement = (l: Logement) => nommees(NOMS_LOGEMENT, l, ['foyers', 'statut', 'manque', 'loyers', 'bail', 'ailleurs']);

export const sourcesDuTerrain = (l: Logement) => nommees(NOMS_LOGEMENT, l, ['terrains', 'ciment']);

export const sourcesDeLEauEtDuCourant = (l: Logement, prix: PrixOfficiels) =>
  regrouperSources([
    { quoi: 'la facture de courant', sources: prix.electricite.sources },
    { quoi: "la facture d'eau", sources: prix.eau.sources },
    ...(['courant', 'barrages', 'appareils', 'robinet', 'branchement', 'corvee', 'compteurs'] as const).map((k) => ({ quoi: NOMS_LOGEMENT[k], sources: l[k].sources })),
    ...Object.values(l.evolution).map((x) => ({ quoi: 'évolution', sources: x.sources })),
  ]);

const NOMS_VIE_PUBLIQUE: Record<keyof ViePublique, string> = { presidentielles: 'présidentielles', assemblee: "sièges à l'Assemblée", participation: 'participation', electeurs: 'liste électorale', inscription: "pièces pour s'inscrire", organisation: 'organisation des votes', prochains: 'prochains votes', locaux: 'communes, régions et Sénat', qui: 'qui fait quoi', confiance: 'confiance et libertés', femmes: "femmes à l'Assemblée", corruption: 'corruption', presse: 'liberté de la presse', naissances: 'naissances déclarées', departements: 'votes par département' };

export const sourcesDesElections = (v: ViePublique) => nommees(NOMS_VIE_PUBLIQUE, v, ['presidentielles', 'assemblee', 'participation', 'electeurs', 'inscription', 'organisation', 'prochains', 'departements']);
export const sourcesDeQuiFaitQuoi = (v: ViePublique) => nommees(NOMS_VIE_PUBLIQUE, v, ['qui', 'locaux', 'confiance', 'corruption', 'presse', 'femmes']);

export const sourcesDesPapiers = (demarches: readonly Demarche[], { naissances }: Pick<ViePublique, 'naissances'>) =>
  regrouperSources([...demarches.flatMap((d) => d.cas.map((c) => ({ quoi: d.nom.toLowerCase(), sources: c.sources }))), { quoi: NOMS_VIE_PUBLIQUE.naissances, sources: naissances.sources }]);
