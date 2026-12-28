/** Les métiers de la débrouille : ce qui en est publié, et qui l'a dit. */
import { INSECABLE } from '../contenu/format';
import type { Metier, Parole, Travail } from '../data/types';
import type { ChiffreDePage } from './catalogue';
import { francs, nombre } from './outils';

export const SORTES = [
  { id: 'rentre', nom: 'Ce qui rentre', texte: "L'argent des ventes ou des courses, avant de payer quoi que ce soit." },
  { id: 'reste', nom: 'Ce qui reste', texte: 'Une fois la marchandise, le carburant ou le patron payés.' },
  { id: 'paie', nom: 'La paie', texte: "Ce que le patron, l'atelier ou la famille donne à la personne qui travaille." },
] as const satisfies readonly { id: Parole['sorte']; nom: string; texte: string }[];

/** « 7 000 à 10 000 F », « au moins 2 000 F », « 3 500 F ». */
export const montantDe = ({ bas, haut, sens }: Pick<Parole, 'bas' | 'haut' | 'sens'>): string => (haut === null ? [sens, francs(bas)].filter(Boolean).join(' ') : `${nombre(bas)} à ${francs(haut)}`);

export const UNITES: Record<Parole['par'], string> = { jour: 'par jour', mois: 'par mois', chemise: 'par chemise' };

export const parole = (p: Parole): string => `${p.qui}, ${p.ou}, ${p.debut.slice(0, 4)}`;

/** Pour une colonne : un chiffre par métier, le premier du fichier. Un métier sans rien de publié n'y est pas. */
export const parSorte = (metiers: readonly Metier[], sorte: Parole['sorte']) =>
  metiers.flatMap((metier) => {
    const p = metier.paroles.find((x) => x.sorte === sorte);
    return p ? [{ metier, parole: p }] : [];
  });

/** Ce que le recensement des entreprises dit de ce métier. null : il ne le publie pas à part. */
export const auRecensement = ({ activite }: Pick<Metier, 'activite'>, { entreprises }: Pick<Travail, 'entreprises'>) => entreprises.activites.find((a) => a.nom === activite) ?? null;

export function listeMetiers(metiers: readonly Metier[]): ChiffreDePage[] {
  return metiers.flatMap((m) =>
    m.paroles.map((p, i): ChiffreDePage => ({
      id: `${m.id}-${i}`,
      nom: `${m.nom}, ${SORTES.find((s) => s.id === p.sorte)!.nom.toLowerCase()}`,
      valeur: montantDe(p),
      detail: `${UNITES[p.par]}, d'après ${p.qui[0]!.toLowerCase()}${p.qui.slice(1)} (${p.ou}, ${p.debut.slice(0, 4)})`,
      mots: `métier métiers débrouille gagner revenu ${m.mots}`,
      lien: `?metier=${m.id}#ton-metier`,
      sorte: 'Petite donnée',
      date: p.debut,
      preuve: p,
    })),
  ).map((l) => ({ ...l, detail: l.detail.replaceAll(` :`, `${INSECABLE}:`) }));
}
