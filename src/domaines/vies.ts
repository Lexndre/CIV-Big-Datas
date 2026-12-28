/** Le budget d'une journée et d'un mois : quatre vies, des dépenses que chacun peut changer. */
import { INSECABLE } from '../contenu/format';
import type { Logement, Transport } from '../data/types';
import { preuveDuCalcul } from './calculs';
import type { ChiffreDePage } from './catalogue';
import { auMilieu, savonType, telephoneDuMois, type BasesDuCout } from './cout';
import { arrondir } from './economie';
import { francs } from './outils';
import { depenses, habitudes, moinsCher, paie, preuveDuMois, type Foyer } from './smig';

export interface BasesDesVies extends BasesDuCout {
  transport: Transport;
  logement: Logement;
}

export const JOURS_DU_MOIS = 30;
const JOURS_DE_CLASSE = 22;
const ENFANTS_A_L_ECOLE = 2;
/** Aller et retour, une fois par semaine. */
const TICKETS_DU_MOIS = 8;

export interface LigneDeVie {
  id: string;
  nom: string;
  detail: string;
  /** En F par mois. */
  cout: number;
}

export interface Vie {
  id: 'eleve' | 'etudiant' | 'famille' | 'age';
  nom: string;
  /** Sa situation, en une phrase. */
  qui: string;
  lignes: LigneDeVie[];
  /** Ce qui arrive chaque mois. null : personne ne le paie. */
  recu: { nom: string; montant: number } | null;
}

/** Ce qu'il faut payer en septembre pour un élève de 6e ou de 5e, dans le public. */
export const rentree = ({ cout: { ecole } }: Pick<BasesDuCout, 'cout'>): number => ecole.inscription + ecole.pret + ecole.fournitures + ecole.tenue;

/** La bourse est écrite par an. */
export const bourseDuMois = (parAn: number): number => Math.round(parAn / 12);

const foyer = (bases: BasesDesVies, personnes: number): Foyer => ({
  personnes,
  salaires: 1,
  contrat: 'prime',
  trajet: 'ticket',
  loyer: moinsCher(bases.logement.loyers.communes, personnes > 2 ? 'deux' : 'studio')[personnes > 2 ? 'deux' : 'studio'][0],
  ...habitudes(personnes),
  quantites: {},
});

const foisPar = (n: number, un: string, plusieurs = `${un}s`) => `${n}${INSECABLE}${n > 1 ? plusieurs : un}`;

export function vies(bases: BasesDesVies): Vie[] {
  const { cout, transport } = bases;
  const midi = cout.publies.find((p) => p.id === 'garba-2022')!.montant[0];
  const coupe = auMilieu(cout.coupes.salons).milieu!;
  const carte = transport.abonnements.formules.find((f) => f.id === 'eleve')!.montant;
  const ticket = transport.tickets.lignes.find((l) => l.id === 'monbus')!.montant;
  const ligne = telephoneDuMois(bases);
  const savon = savonType(cout).prix;
  const lessive = cout.menage.lessive.prix;
  const laver = (savons: number, paquets: number): LigneDeVie => ({ id: 'laver', nom: 'Savon et lessive', detail: `${foisPar(savons, 'savon')}, ${foisPar(paquets, 'paquet')} de lessive`, cout: savons * savon + paquets * lessive });
  const coiffer = (n: number): LigneDeVie => ({ id: 'coiffer', nom: 'Se coiffer', detail: n > 1 ? 'Une coupe chacun' : 'Une coupe', cout: n * coupe });
  const appeler = (n: number): LigneDeVie => ({ id: 'telephone', nom: 'Téléphone', detail: foisPar(n, 'ligne'), cout: n * ligne });
  const ecole: LigneDeVie[] = [
    { id: 'midi', nom: 'Manger à midi', detail: `Un plat à ${francs(midi)}, ${JOURS_DE_CLASSE} jours`, cout: midi * JOURS_DE_CLASSE },
    { id: 'bus', nom: 'Aller en classe', detail: 'La carte de bus', cout: carte },
    { id: 'eau', nom: 'Eau en sachet', detail: 'Un sachet par jour de classe', cout: cout.eau.sachet * JOURS_DE_CLASSE },
    { id: 'rentree', nom: 'La rentrée', detail: 'Étalée sur douze mois', cout: rentree(bases) / 12 },
  ];
  const maison = (personnes: number, sans: readonly string[] = []): LigneDeVie[] => {
    const f = foyer(bases, personnes);
    const details: Record<string, string> = {
      loyer: personnes > 2 ? 'Deux pièces, au moins cher' : 'Un studio, au moins cher',
      nourriture: 'Cuisinée à la maison',
      transport: 'Au ticket de bus',
      courant: `${f.kwh}${INSECABLE}kWh`,
      gaz: foisPar(f.gaz, 'bouteille de 6 kg', 'bouteilles de 6 kg'),
      eau: `${String(f.m3).replace('.', ',')}${INSECABLE}m³ au robinet`,
    };
    return depenses(bases, f).filter((l) => !sans.includes(l.id)).map((l) => ({ ...l, detail: details[l.id]! }));
  };
  return [
    { id: 'eleve', nom: 'Un élève', qui: "Au collège public, en 6e ou en 5e. Il vit en famille : c'est ce que l'école ajoute au budget de la maison.", lignes: [...ecole, coiffer(1)], recu: null },
    {
      id: 'etudiant',
      nom: 'Un étudiant',
      qui: 'À l\'université publique, avec une chambre à deux en cité universitaire et la bourse de première année.',
      lignes: [
        { id: 'chambre', nom: 'La chambre', detail: 'Un lit dans une chambre à deux', cout: cout.chambre.double },
        { id: 'repas', nom: 'Manger', detail: `Deux repas à ${francs(cout.universite.repas)} par jour`, cout: cout.universite.repas * 2 * JOURS_DU_MOIS },
        { id: 'bus', nom: 'Aller en cours', detail: 'La carte de bus', cout: carte },
        { id: 'eau', nom: 'Eau en sachet', detail: 'Deux sachets par jour', cout: cout.eau.sachet * 2 * JOURS_DU_MOIS },
        appeler(1),
        laver(1, 1),
        coiffer(1),
        { id: 'inscription', nom: "L'inscription", detail: 'Étalée sur douze mois', cout: cout.etudes.inscription / 12 },
      ],
      recu: { nom: 'La bourse', montant: bourseDuMois(cout.etudes.bourses[0]!.par_an) },
    },
    {
      id: 'famille',
      nom: 'Une famille de 5',
      qui: 'Deux adultes et trois enfants, dont deux au collège public. Un seul salaire, au SMIG.',
      lignes: [
        ...maison(5),
        { id: 'ecole', nom: "L'école", detail: `${ENFANTS_A_L_ECOLE} enfants, repas de midi et bus compris`, cout: ENFANTS_A_L_ECOLE * ecole.reduce((t, l) => t + l.cout, 0) },
        appeler(2),
        laver(4, 2),
        coiffer(5),
      ],
      recu: { nom: 'Le SMIG et la prime', montant: Math.round(paie(bases, foyer(bases, 5)).net) },
    },
    {
      id: 'age',
      nom: 'Une personne âgée',
      qui: 'Seule dans un studio, avec la plus petite pension de la CNPS.',
      lignes: [
        ...maison(1, ['transport']),
        { id: 'bus', nom: 'Se déplacer', detail: `${TICKETS_DU_MOIS} tickets de bus`, cout: TICKETS_DU_MOIS * ticket },
        appeler(1),
        laver(1, 1),
        coiffer(1),
        { id: 'cmu', nom: 'Assurance maladie', detail: 'La CMU', cout: bases.budget.paie.cmu_entiere },
      ],
      recu: { nom: 'La pension', montant: cout.retraite.minimum },
    },
  ];
}

/** Les montants écrits par le visiteur prennent la place des nôtres. */
export function compte(vie: Vie, saisies: Readonly<Record<string, number | undefined>> = {}) {
  const lignes = vie.lignes.map((l) => ({ ...l, cout: saisies[l.id] ?? l.cout }));
  const mois = lignes.reduce((t, l) => t + l.cout, 0);
  return { lignes, mois, jour: mois / JOURS_DU_MOIS, reste: vie.recu && vie.recu.montant - mois };
}

export function preuveDeLaVie(bases: BasesDesVies, id: Vie['id']) {
  const { cout, transport, telephone, budget } = bases;
  const midi = cout.publies.find((p) => p.id === 'garba-2022')!;
  const ecole = [midi, transport.abonnements, cout.eau, cout.ecole, cout.coupes];
  return preuveDuCalcul(
    ...{
      eleve: ecole,
      etudiant: [cout.chambre, cout.universite, transport.abonnements, cout.eau, telephone.usages, cout.menage, cout.coupes, cout.etudes],
      famille: [preuveDuMois(bases), ...ecole, telephone.usages, cout.menage],
      age: [preuveDuMois(bases), telephone.usages, cout.menage, cout.coupes, budget.paie, cout.retraite],
    }[id],
  );
}
export const preuveDesVies = (bases: BasesDesVies) => preuveDuCalcul(...(['eleve', 'etudiant', 'famille', 'age'] as const).map((id) => preuveDeLaVie(bases, id)));

export function listeVies(bases: BasesDesVies): ChiffreDePage[] {
  const { ecole, etudes, retraite, chambre } = bases.cout;
  const mots = 'budget journée mois dépenses vivre';
  const plus: Record<Vie['id'], string> = { eleve: 'élève collège école enfant', etudiant: 'étudiant université fac bourse', famille: 'famille enfants foyer smig', age: 'personne âgée vieux retraité retraite pension' };
  return [
    ...vies(bases).map((v): ChiffreDePage => {
      const { mois, jour } = compte(v);
      return { id: `budget-${v.id}`, nom: `Le budget d'${v.nom[0]!.toLowerCase()}${v.nom.slice(1)}`, valeur: `${francs(arrondir(mois))} par mois`, detail: `soit ${francs(arrondir(jour))} par jour, à Abidjan, sans la santé ni les habits`, mots: `${mots} ${plus[v.id]}`, lien: '#budgets', sorte: 'Notre calcul', date: bases.marche.bulletin.fin, preuve: preuveDeLaVie(bases, v.id) };
    }),
    { id: 'rentree', nom: 'La rentrée au collège public', valeur: francs(rentree(bases)), detail: 'inscription, livres loués, fournitures et tenue, en 6e ou en 5e', mots: `${mots} rentrée scolaire inscription manuels fournitures tenue kaki école`, lien: '#rentree', sorte: 'Notre calcul', date: ecole.debut, preuve: preuveDuCalcul(ecole) },
    ...etudes.bourses.map((b): ChiffreDePage => ({ id: `bourse-${b.id}`, nom: `Bourse d'étudiant, ${b.nom}`, valeur: `${francs(bourseDuMois(b.par_an))} par mois`, detail: `${francs(b.par_an)} par an`, mots: `${mots} bourse étudiant université`, lien: '#bourse', sorte: 'Tarif officiel', date: etudes.debut, preuve: etudes })),
    { id: 'chambre-cite', nom: 'Une chambre en cité universitaire', valeur: `${francs(chambre.double)} par mois`, detail: `chambre à deux, à Abidjan ; ${francs(chambre.seule)} pour une chambre seule, prix de 2013`, mots: `${mots} étudiant crou logement cité u`, lien: '#bourse', sorte: 'Tarif officiel', date: chambre.debut, preuve: chambre },
    { id: 'pension-minimum', nom: 'La plus petite pension de la CNPS', valeur: `${francs(retraite.minimum)} par mois`, detail: `pour un salarié du privé à la retraite, contre ${francs(retraite.avant)} avant 2026`, mots: `${mots} retraite retraité vieux cnps`, lien: '#pension', sorte: 'Tarif officiel', date: retraite.debut, preuve: retraite },
  ];
}
