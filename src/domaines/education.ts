/** Les examens : une liste à plat pour la recherche et le catalogue, et de quoi lire une année ou une direction régionale. */
import { INSECABLE } from '../contenu/format';
import type { Education, Resultat, SessionExamens } from '../data/types';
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

export function listeEducation(education: Education): ChiffreDePage[] {
  const { anciennes, sessions, directions, universite, bourse_scolaire, technique } = education;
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
  ];
}
