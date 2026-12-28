/** Les questionnaires : des réponses toutes prêtes, l'argent par tranches, rien qui désigne quelqu'un. */
import { INSECABLE } from '../contenu/format';
import type { Question, Questionnaires } from '../data/types';
import { francs, nombre } from './outils';
import { csv } from './recherche';

export const PASSER = 'Je préfère ne pas répondre';

/** [300, 500] → « Moins de 300 F », « 300 à 499 F », « 500 F ou plus ». Aucun montant ne tombe dans deux tranches. */
export function tranches({ bornes, zero, autre }: NonNullable<Question['francs']>): string[] {
  return [
    ...(zero ? [zero] : []),
    `Moins de ${francs(bornes[0]!)}`,
    ...bornes.slice(1).map((b, i) => `${nombre(bornes[i]!)} à ${francs(b - 1)}`),
    `${francs(bornes.at(-1)!)} ou plus`,
    ...(autre ? [autre] : []),
  ];
}

export const choixDe = (q: Question): readonly string[] => q.choix ?? tranches(q.francs!);

export interface Reponse {
  /** Tiré au hasard : il ne dit pas dans quel ordre on a répondu. */
  id: string;
  questionnaire: string;
  /** Ou la ville, hors du District d'Abidjan. */
  commune: string;
  age: string;
  /** AAAA-MM : le mois suffit, et le jour aiderait à retrouver quelqu'un. */
  mois: string;
  /** Par question, le texte choisi. */
  reponses: Record<string, string>;
}

const TEXTES = ['id', 'questionnaire', 'commune', 'age', 'mois'] as const;
/** Relit ce que le téléphone a gardé. Ce qui est abîmé est laissé de côté. */
export function relireReponses(texte: string | null): Reponse[] {
  try {
    const liste: unknown = JSON.parse(texte ?? '[]');
    if (!Array.isArray(liste)) return [];
    return liste.filter((r): r is Reponse => typeof r === 'object' && r !== null && TEXTES.every((c) => typeof r[c] === 'string') && typeof r.reponses === 'object' && r.reponses !== null);
  } catch {
    return [];
  }
}

/** Le fichier à envoyer : une ligne par réponse, les personnes dans le désordre. */
export function reponsesEnFichier(reponses: readonly Reponse[], { questionnaires }: Pick<Questionnaires, 'questionnaires'>): string {
  return csv(
    reponses
      .toSorted((a, b) => a.id.localeCompare(b.id))
      .flatMap((r, i) =>
        (questionnaires.find((q) => q.id === r.questionnaire)?.questions ?? []).map((q) => ({
          personne: i + 1,
          questionnaire: r.questionnaire,
          mois: r.mois,
          commune: r.commune,
          age: r.age,
          question: q.id,
          texte: q.question.replaceAll(INSECABLE, ' '),
          reponse: (r.reponses[q.id] ?? PASSER).replaceAll(INSECABLE, ' '),
        })),
      ),
  );
}
