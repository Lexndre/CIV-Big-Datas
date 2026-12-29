/** L'emploi, les salaires et les entreprises : une liste à plat pour la recherche et le catalogue, et les mots expliqués. */
import { INSECABLE } from '../contenu/format';
import type { Intervalle, RegionEntreprises, Travail } from '../data/types';
import type { ChiffreDePage } from './catalogue';
import { taux } from './education';
import { milliards } from './economie';
import { entre } from './famille';
import { francs, nombre } from './outils';

export const METIERS = [
  { id: 'agriculture', nom: 'Agriculture', detail: 'Champs, élevage, pêche' },
  { id: 'industrie', nom: 'Industrie', detail: 'Usines, mines, chantiers' },
  { id: 'services', nom: 'Services', detail: 'Vente, école, bureaux' },
] as const;

/** Les mots difficiles de la page, avec une phrase de tous les jours. */
export const MOTS = [
  { id: 'mot-emploi', nom: 'Emploi', texte: "Travailler au moins une heure dans la semaine pour être payé ou faire un bénéfice. Vendre au marché une matinée suffit : on n'est plus compté comme chômeur." },
  { id: 'mot-chomage', nom: 'Chômage', texte: "Ne pas avoir travaillé de la semaine, avoir cherché un emploi dans le mois et pouvoir commencer sous quinze jours. Il faut les trois à la fois. Le taux se calcule sur ceux qui travaillent ou cherchent, pas sur toute la population." },
  { id: 'mot-emploi-informel', nom: 'Emploi informel', texte: "Un travail que les règles ne protègent pas : l'activité n'est pas enregistrée, ou l'employeur ne cotise pas à la CNPS, la caisse de retraite du privé. C'est le cas le plus courant." },
  { id: 'mot-a-son-compte', nom: 'À son compte', texte: "Travailler pour soi : on choisit comment on travaille, et on perd de l'argent si ça marche mal. Une couturière qui a son atelier, un planteur, une vendeuse." },
  { id: 'mot-salarie', nom: 'Salarié', texte: "Travailler pour un employeur qui paie, avec ou sans contrat écrit. On peut donc être salarié et avoir un emploi informel." },
  { id: 'mot-smig', nom: 'SMIG', texte: "Le salaire minimum fixé par l'État. En entier : salaire minimum interprofessionnel garanti. L'agriculture a le sien, le SMAG." },
  { id: 'mot-salaire-brut', nom: 'Salaire brut', texte: "Le salaire avant de retirer les cotisations et l'impôt. Ce qui arrive sur le compte, le salaire net, est plus bas." },
  { id: 'mot-salaire-median', nom: 'Salaire médian', texte: "Celui du milieu : la moitié des gens gagnent plus, l'autre moitié gagne moins. Quelques très gros salaires font monter la moyenne, pas lui." },
  { id: 'mot-categorie', nom: 'Catégorie de fonctionnaire', texte: "Le niveau du poste, qui dépend surtout du diplôme demandé au concours. A est le plus haut, D le plus bas." },
  { id: 'mot-entreprise-formelle', nom: 'Entreprise formelle', texte: "Une entreprise enregistrée auprès de l'État, qui tient aussi une vraie comptabilité. Il faut les deux. Toutes les autres sont dites informelles." },
  { id: 'mot-chiffre-affaires', nom: "Chiffre d'affaires", texte: "Tout l'argent des ventes. Ce n'est pas le bénéfice : il faut encore payer la marchandise, le loyer et les employés." },
  { id: 'mot-marge', nom: "Marge d'erreur", texte: "Une enquête interroge une partie des gens, pas tout le monde. Le vrai chiffre est sans doute un peu au-dessus ou un peu en dessous. Un petit écart entre deux trimestres ne veut donc rien dire." },
] as const;

export const totalDe = (r: Pick<RegionEntreprises, 'formelles' | 'informelles'>): number => r.formelles + r.informelles;

/** Les régions, de la plus à la moins fournie en entreprises. */
export const classerRegions = ({ entreprises }: Travail) => entreprises.regions.toSorted((a, b) => b.pour_mille - a.pour_mille);

/** Les années du bilan, sans trou : une année sans chiffre publié vaut null. */
export function creationsParAn({ creations: { liste } }: Travail): { annee: number; nombre: number | null }[] {
  const [debut, fin] = [liste[0]!.annee, liste.at(-1)!.annee];
  return Array.from({ length: fin - debut + 1 }, (_, i) => ({ annee: debut + i, nombre: liste.find((c) => c.annee === debut + i)?.nombre ?? null }));
}

/** Ce qu'un salaire laisse avant l'impôt, et ce que le patron paie en plus. En francs par mois. */
export function feuilleDePaie(brut: number, { salarie, patron, plafond, famille, maternite, accidents, petit_plafond, cmu }: Travail['cotisations']) {
  const retraite = (Math.min(brut, plafond) * salarie) / 100;
  const base = (Math.min(brut, plafond) * patron) / 100;
  const enPlus = (accident: number) => base + cmu + (Math.min(brut, petit_plafond) * (famille + maternite + accident)) / 100;
  return { retraite, cmu, reste: brut - retraite - cmu, patron: [enPlus(accidents[0]), enPlus(accidents[1])] as Intervalle };
}

const minuscule = (nom: string) => nom[0]!.toLowerCase() + nom.slice(1);

export function listeTravail(travail: Travail): ChiffreDePage[] {
  const { emploi, chomage, periodes, metiers, salaires, entreprises, creations, prive, cotisations } = travail;
  const cle = 'Chiffre clé';
  const petite = 'Petite donnée';
  const deLEmploi = { lien: '#emploi', date: emploi.debut, preuve: emploi, mots: 'travailleurs métier' } as const;
  const duChomage = { lien: '#chomage', date: chomage.debut, preuve: chomage, mots: 'chômeurs sans emploi' } as const;
  const deLaPaie = { lien: '#salaires', date: salaires.debut, preuve: salaires, mots: 'salaires paie fonction publique état' } as const;
  const duRecensement = { date: entreprises.debut, preuve: entreprises } as const;
  const derniers = periodes.liste.length - 1;
  return [
    { ...deLEmploi, id: 'emploi', nom: 'Personnes qui travaillent', valeur: `${nombre(emploi.personnes, 1)}${INSECABLE}millions`, detail: `${taux(emploi.part)} des 16 ans ou plus, ${emploi.periode}`, sorte: cle, mots: 'emploi population active' },
    { ...deLEmploi, id: 'informel', nom: 'Emploi informel', valeur: taux(emploi.informel), detail: 'des emplois, sans protection sociale', sorte: cle, mots: 'secteur cnps' },
    { ...deLEmploi, id: 'salaries', nom: 'Salariés', valeur: taux(emploi.salaries), detail: 'des personnes qui travaillent', sorte: petite },
    { ...deLEmploi, id: 'deux-emplois', nom: 'Plusieurs emplois à la fois', valeur: taux(emploi.deux_emplois), detail: 'des personnes qui travaillent', sorte: petite },
    ...emploi.statuts.map((s, i): ChiffreDePage => ({ ...deLEmploi, id: `statut-${i}`, nom: `Travailler ${minuscule(s.nom)}`, valeur: taux(s.part), detail: 'des personnes qui travaillent', sorte: petite, mots: 'indépendant patron employé' })),
    ...emploi.branches.map((b, i): ChiffreDePage => ({ ...deLEmploi, id: `branche-${i}`, nom: `Emploi, ${minuscule(b.nom)}`, valeur: taux(b.part), detail: 'des personnes qui travaillent', sorte: petite })),
    ...[...emploi.sexes, ...emploi.ages].map((g, i): ChiffreDePage => ({ ...deLEmploi, id: `groupe-${i}`, nom: `Emploi, ${minuscule(g.nom)}`, valeur: taux(g.part), detail: 'de ce groupe travaille', sorte: petite })),
    { ...duChomage, id: 'chomage', nom: 'Chômage', valeur: taux(chomage.taux), detail: `de ceux qui travaillent ou cherchent, ${emploi.periode}`, sorte: cle },
    { ...duChomage, id: 'chomage-elargi', nom: 'Chômage élargi', valeur: taux(chomage.elargi.ensemble), detail: 'avec ceux qui veulent travailler mais ne cherchent pas, ou ne sont pas libres dans les quinze jours', sorte: petite },
    ...chomage.groupes.map((g, i): ChiffreDePage => ({ ...duChomage, id: `chomage-groupe-${i}`, nom: `Chômage, ${g.nom === 'Abidjan' ? g.nom : minuscule(g.nom)}`, valeur: taux(g.taux), detail: 'de ceux qui travaillent ou cherchent', sorte: petite })),
    // Le dernier trimestre est déjà le chiffre clé.
    ...periodes.liste.slice(0, derniers).toReversed().map((p): ChiffreDePage => ({ id: `chomage-${p.date}`, nom: `Chômage, ${minuscule(p.nom)}`, valeur: taux(p.chomage), detail: `et ${taux(p.emploi)} des 16 ans ou plus travaillent`, mots: 'emploi trimestre', lien: '#trimestres', sorte: 'Point de graphique', date: p.date, preuve: periodes })),
    { ...deLaPaie, id: 'fonctionnaires', nom: 'Salaire moyen des fonctionnaires', valeur: francs(salaires.moyen), detail: `brut par mois, et la moitié gagne moins de ${francs(salaires.median)}`, sorte: cle },
    { ...deLaPaie, id: 'fonctionnaires-minimum', nom: 'Plus petit salaire de fonctionnaire', valeur: francs(salaires.minimum), detail: 'brut par mois', sorte: petite },
    { ...deLaPaie, id: 'fonctionnaires-dix-ans', nom: 'Fonctionnaire avec 10 ans de service', valeur: francs(salaires.dix_ans), detail: 'brut par mois en moyenne, primes comprises', sorte: petite },
    { ...deLaPaie, id: 'fonctionnaires-quinze-ans', nom: 'Fonctionnaire avec 15 ans de service', valeur: francs(salaires.quinze_ans), detail: 'brut par mois en moyenne, primes comprises', sorte: petite },
    ...salaires.categories.map((c): ChiffreDePage => ({ ...deLaPaie, id: `fonctionnaires-${c.nom}`, nom: `Fonctionnaire de catégorie ${c.nom}`, valeur: francs(c.montant), detail: 'brut par mois en moyenne', sorte: petite })),
    ...prive.secteurs.flatMap((s, i): ChiffreDePage[] =>
      (['debutant', 'confirme'] as const).map((k) => ({ id: `prive-${k}-${i}`, nom: `Salaire du privé, ${minuscule(s.nom)}`, valeur: entre(s[k]), detail: `par mois, ${k === 'debutant' ? 'en débutant' : "avec de l'expérience"}. Estimation de presse`, mots: 'salaires paie privé secteur gagner débutant', lien: '#prive', sorte: 'Estimation', date: prive.debut, preuve: prive })),
    ),
    { id: 'cotisation-salarie', nom: 'Retraite, ce qu’on retire de la paie', valeur: `${nombre(cotisations.salarie, 1)}${INSECABLE}%`, detail: `du salaire brut. Le patron ajoute ${nombre(cotisations.patron, 1)}${INSECABLE}%`, mots: 'cotisation cnps retraite paie net brut', lien: '#ta-paie', sorte: 'Tarif officiel', date: cotisations.debut, preuve: cotisations },
    { id: 'cotisation-independant', nom: 'Cotisation de ceux qui sont à leur compte', valeur: `${cotisations.independant}${INSECABLE}%`, detail: 'du revenu déclaré, retraite et maladie', mots: 'cotisation cnps rsti indépendant artisan commerçant retraite', lien: '#ta-paie', sorte: 'Tarif officiel', date: cotisations.debut, preuve: cotisations },
    { ...duRecensement, id: 'entreprises', nom: 'Entreprises du pays', valeur: nombre(entreprises.total), detail: `dont ${nombre(entreprises.formelles)} formelles`, mots: 'sociétés nombre', lien: '#entreprises', sorte: cle },
    { ...duRecensement, id: 'ventes-formelles', nom: 'Ventes des entreprises formelles', valeur: milliards(entreprises.ventes.formelles), detail: `par an, contre ${milliards(entreprises.ventes.informelles)} pour les informelles`, mots: "chiffre d'affaires", lien: '#entreprises', sorte: petite },
    { ...duRecensement, id: 'dirigeantes', nom: 'Entreprises dirigées par une femme', valeur: taux(entreprises.femmes), detail: 'des entreprises du pays', mots: 'patronne', lien: '#entreprises', sorte: petite },
    { ...duRecensement, id: 'jeunes-dirigeants', nom: 'Entreprises dirigées par un jeune', valeur: taux(entreprises.jeunes), detail: 'des entreprises ont un patron de 40 ans ou moins', mots: 'patron', lien: '#entreprises', sorte: petite },
    ...entreprises.secteurs.map((s, i): ChiffreDePage => ({ ...duRecensement, id: `secteur-${i}`, nom: `Entreprises, ${minuscule(s.nom)}`, valeur: nombre(s.entreprises), detail: `dont ${taux(s.formelles)} formelles`, mots: 'secteur', lien: '#secteurs', sorte: petite })),
    ...entreprises.activites.map((a, i): ChiffreDePage => ({ ...duRecensement, id: `activite-${i}`, nom: a.nom, valeur: `${francs(a.ventes_mois)} par mois`, detail: `de ventes en moyenne, ${nombre(a.entreprises)} petites entreprises et ${nombre(a.emplois)} emplois`, mots: 'activité informelle commerce', lien: '#activites', sorte: petite })),
    ...classerRegions(travail).map((r): ChiffreDePage => ({ ...duRecensement, id: `region-${r.id}`, nom: `Entreprises, ${r.nom}`, valeur: nombre(totalDe(r)), detail: `dont ${nombre(r.formelles)} formelles, et ${r.pour_mille} pour 1${INSECABLE}000 habitants`, mots: 'région', lien: `?region=${r.id}#region`, sorte: petite })),
    ...creations.liste.toReversed().map((c, i): ChiffreDePage => ({ id: `creations-${c.annee}`, nom: `Entreprises créées en ${c.annee}`, valeur: nombre(c.nombre), detail: 'enregistrées au guichet du CEPICI', mots: 'création société', lien: '#creations', sorte: i === 0 ? cle : 'Point de graphique', date: String(c.annee), preuve: creations })),
    ...METIERS.flatMap(({ id, nom }) =>
      metiers[id].map((part, i): ChiffreDePage => ({ id: `metier-${id}-${metiers.debut_serie + i}`, nom: `${nom}, part des emplois en ${metiers.debut_serie + i}`, valeur: taux(part), detail: 'des personnes qui travaillent, estimation', mots: 'métiers secteur', lien: `?annee=${metiers.debut_serie + i}#metiers`, sorte: 'Estimation', date: String(metiers.debut_serie + i), preuve: metiers })),
    ).toReversed(),
  ];
}
