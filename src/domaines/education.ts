/** Les examens : une liste à plat pour la recherche et le catalogue, et de quoi lire une année ou une direction régionale. */
import { INSECABLE } from '../contenu/format';
import type { Education, PreuvePrix, Resultat, SessionExamens } from '../data/types';
import type { Donnee } from './catalogue';
import { nombre } from './outils';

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

export interface ChiffreEducation {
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

const admis = ({ admis: a, presents }: Resultat) => (a === null || presents === null ? 'de réussite dans le pays' : `de réussite, ${nombre(a)} admis sur ${nombre(presents)} présents`);

export function listeEducation(education: Education): ChiffreEducation[] {
  const { anciennes, sessions, directions } = education;
  const annees = toutesLesSessions(education).toReversed();
  const derniere = annees[0]!.annee;
  return [
    ...annees.flatMap((s) =>
      EXAMENS.flatMap(({ id, nom, mots }): ChiffreEducation[] => {
        const r = s[id];
        return r ? [{ id: `${id}-${s.annee}`, nom: `${nom} ${s.annee}`, valeur: taux(r.taux), detail: admis(r), mots, lien: `?annee=${s.annee}#annee`, sorte: s.annee === derniere ? 'Chiffre clé' : 'Point de graphique', date: String(s.annee), preuve: s.annee >= sessions.liste[0]!.annee ? sessions : anciennes }] : [];
      }),
    ),
    ...directions.liste.flatMap((d) =>
      EXAMENS.map(({ id, nom, mots }): ChiffreEducation => ({ id: `${id}-direction-${d.id}`, nom: `${nom} ${directions.annee}, ${d.nom}`, valeur: taux(d[id].taux), detail: admis(d[id]), mots: `${mots} région direction drena`, lien: `?direction=${d.id}#direction`, sorte: 'Petite donnée', date: String(directions.annee), preuve: directions })),
    ),
  ];
}
