/** Les examens : une liste à plat pour la recherche et le catalogue, et de quoi lire une année ou une direction régionale. */
import { INSECABLE } from '../contenu/format';
import type { CoutDeLaVie, Education, Resultat, SessionExamens } from '../data/types';
import { preuveDuCalcul } from './calculs';
import type { ChiffreDePage } from './catalogue';
import { entre } from './famille';
import { francs, nombre } from './outils';

export const EXAMENS = [
  { id: 'cepe', nom: 'CEPE', fin: 'À la fin du primaire', mots: 'certificat études primaires cm2 entrée sixième' },
  { id: 'bepc', nom: 'BEPC', fin: 'À la fin de la troisième', mots: 'brevet collège troisième' },
  { id: 'bac', nom: 'Bac', fin: 'À la fin de la terminale', mots: 'baccalauréat lycée terminale' },
] as const;

export type IdExamen = (typeof EXAMENS)[number]['id'];

export const taux = (t: number): string => `${t.toFixed(1).replace('.', ',')}${INSECABLE}%`;

/** De la plus ancienne à la plus récente, sans trou : une seule ligne par année. */
export const toutesLesSessions = ({ anciennes, sessions }: Education): SessionExamens[] => [...anciennes.liste, ...sessions.liste];

/** Le rang de chaque direction à un examen, de la meilleure réussite à la moins bonne. */
export const classer = ({ directions }: Education, examen: IdExamen) => directions.liste.toSorted((a, b) => b[examen].taux - a[examen].taux);

const admis = ({ admis: a, presents }: Resultat) => (a === null || presents === null ? 'de réussite dans le pays' : `de réussite, ${nombre(a)} admis sur ${nombre(presents)} présents`);

/** Où va l'enfant. « Placé » : l'État l'a envoyé dans ce collège privé et paie sa scolarité. */
export const ECOLES = [
  { id: 'primaire-public', nom: 'Primaire public' },
  { id: 'primaire-prive', nom: 'Primaire privé' },
  { id: 'public', nom: 'Collège public' },
  { id: 'prive', nom: 'Collège privé, placé par l’État' },
  { id: 'prive-parents', nom: 'Collège privé, à tes frais' },
] as const;
export type IdEcole = (typeof ECOLES)[number]['id'];

/** Une école où l'on ne connaît que le total, dit par des parents. */
export const toutCompris = (ou: IdEcole): boolean => ou === 'primaire-public' || ou === 'prive-parents';

type Ligne = { nom: string; prix: number };
const additionner = (lignes: Ligne[]) => ({ lignes, total: lignes.reduce((t, l) => t + l.prix, 0) });

/** Ce qu'on paie à la rentrée. Au collège : une 6e ou une 5e, les huit livres loués ou achetés. */
export function rentree(ecole: CoutDeLaVie['ecole'], { ecolage, annee_ecole: a }: Pick<Education, 'ecolage' | 'annee_ecole'>, ou: IdEcole, acheter: boolean): { lignes: Ligne[]; total: number } {
  const tenue = { nom: 'Une tenue', prix: ecole.tenue };
  if (ou === 'primaire-public') return additionner([{ nom: 'Cahiers, tenue, chaussures, cantine et transport', prix: a.primaire_public }]);
  if (ou === 'prive-parents') return additionner([{ nom: "Toute l'année, au moins", prix: a.college_prive }]);
  if (ou === 'primaire-prive') return additionner([{ nom: "L'inscription et la scolarité", prix: a.primaire_prive }, { nom: 'Les livres et les cahiers', prix: a.fournitures_primaire }, tenue]);
  return additionner([
    { nom: "L'inscription en ligne", prix: ou === 'prive' ? ecolage.inscription : ecole.inscription },
    ...(ou === 'prive' ? [{ nom: "Ce que l'école demande", prix: ecolage.souvent }] : []),
    { nom: acheter ? 'Les huit livres, achetés' : 'Les huit livres, loués', prix: acheter ? ecole.achat : ecole.pret },
    { nom: 'Les cahiers et les stylos', prix: ecole.fournitures },
    tenue,
  ]);
}

/** De la mi-septembre à la fin de juillet, moins les congés : ce qu'on compte pour une année d'école. */
export const MOIS_D_ECOLE = 9;
export const SEMAINES_D_ECOLE = 36;

/** L'année entière : la rentrée, puis ce qui revient. `midi` : par jour d'école, cinq jours par semaine. */
export const uneAnnee = (depart: number, { midi, transport, cours }: { midi: number; transport: number; cours: number }): { lignes: Ligne[]; total: number } =>
  additionner([
    { nom: 'La rentrée', prix: depart },
    { nom: 'Manger à midi', prix: midi * 5 * SEMAINES_D_ECOLE },
    { nom: 'Le transport', prix: transport * MOIS_D_ECOLE },
    { nom: 'Les cours de maison', prix: cours * MOIS_D_ECOLE },
  ]);

/** `ecole` : les prix de la rentrée, pour ajouter les calculs. */
export function listeEducation(education: Education, ecole?: CoutDeLaVie['ecole']): ChiffreDePage[] {
  const { anciennes, sessions, directions, universite, bourse_scolaire, technique, ecolage, annee_ecole } = education;
  const fac = { mots: 'université fac étudiant licence master doctorat inscription bourse frais', lien: '#universite', date: universite.debut, preuve: universite } as const;
  const annees = toutesLesSessions(education).toReversed();
  const derniere = annees[0]!.annee;
  return [
    ...annees.flatMap((s) =>
      EXAMENS.flatMap(({ id, nom, mots }): ChiffreDePage[] => {
        const r = s[id];
        return r ? [{ id: `${id}-${s.annee}`, nom: `${nom} ${s.annee}`, valeur: taux(r.taux), detail: admis(r), mots, lien: `?annee=${s.annee}#annee`, sorte: s.annee === derniere ? 'Chiffre clé' : 'Point de graphique', date: String(s.annee), preuve: s.annee >= sessions.liste[0]!.annee ? sessions : anciennes }] : [];
      }),
    ),
    ...directions.liste.flatMap((d) =>
      EXAMENS.map(({ id, nom, mots }): ChiffreDePage => ({ id: `${id}-direction-${d.id}`, nom: `${nom} ${directions.annee}, ${d.nom}`, valeur: taux(d[id].taux), detail: admis(d[id]), mots: `${mots} région direction drena`, lien: `?direction=${d.id}#direction`, sorte: 'Petite donnée', date: String(directions.annee), preuve: directions })),
    ),
    ...universite.niveaux.flatMap((n): ChiffreDePage[] => [
      { ...fac, id: `fac-inscription-${n.id}`, nom: `S'inscrire à l'université publique, ${n.nom}`, valeur: francs(n.inscription), detail: 'par an, sans les frais de la faculté', sorte: 'Tarif officiel' },
      { ...fac, id: `fac-bourse-${n.id}`, nom: `Bourse d'université, ${n.nom}`, valeur: francs(n.bourse), detail: `par an, soit ${francs(n.bourse / 12)} par mois`, sorte: 'Tarif officiel' },
    ]),
    { ...fac, id: 'fac-secours', nom: "Le secours de l'université", valeur: francs(universite.secours), detail: "par an, sur dossier, pour un étudiant sans bourse", lien: '#bourse', sorte: 'Tarif officiel' },
    { ...fac, id: 'fac-privee', nom: 'Université privée', valeur: entre(universite.prive), detail: 'par an, prix libres', sorte: 'Prix relevé' },
    { id: 'bourse-scolaire', nom: 'Bourse de collège et de lycée', valeur: francs(bourse_scolaire.montant), detail: "pour l'année, selon les notes et les moyens de la famille", mots: 'bourse élève aide collège lycée', lien: '#bourse-scolaire', sorte: 'Tarif officiel', date: bourse_scolaire.debut, preuve: bourse_scolaire },
    { id: 'technique', nom: "Élèves de l'enseignement technique", valeur: nombre(technique.eleves), detail: `dans ${nombre(technique.etablissements)} établissements, en ${technique.debut}`, mots: 'lycée technique professionnel formation métier cap bt', lien: '#technique', sorte: 'Chiffre clé', date: '2025', preuve: technique },
    { id: 'ecolage', nom: "Ce qu'un collège privé demande à un élève placé par l'État", valeur: entre(ecolage.prix), detail: `à la rentrée 2026. Un an avant, environ ${francs(ecolage.avant)}`, mots: 'rentrée école écolage scolarité affecté privé', lien: '#prix-annee', sorte: 'Prix relevé', date: ecolage.debut, preuve: ecolage },
    ...(ecole
      ? ECOLES.map((e): ChiffreDePage => {
          const preuve = e.id === 'public' ? ecole : e.id === 'prive' ? preuveDuCalcul(ecolage, ecole) : e.id === 'primaire-prive' ? preuveDuCalcul(annee_ecole, ecole) : annee_ecole;
          return { id: `rentree-${e.id}`, nom: `${toutCompris(e.id) ? "Une année d'école" : 'Une rentrée'}, ${e.nom.toLowerCase().replace('état', 'État')}`, valeur: `${e.id === 'prive-parents' ? 'plus de ' : ''}${francs(rentree(ecole, education, e.id, false).total)}`, detail: toutCompris(e.id) ? "tout compris, d'après des parents" : 'inscription, livres, cahiers et une tenue, sans le sac', mots: 'rentrée scolaire école primaire collège manuels fournitures tenue kaki coût prix année', lien: `?ecole=${e.id}#prix-annee`, sorte: toutCompris(e.id) ? 'Prix relevé' : 'Notre calcul', date: preuve.debut, preuve };
        })
      : []),
  ];
}
