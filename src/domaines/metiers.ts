/** Les métiers de la débrouille : ce qui en est publié, et qui l'a dit. */
import { INSECABLE } from '../contenu/format';
import type { Apprentissage, Depart, Depense, Horaire, Metier, Parole, Travail } from '../data/types';
import { preuveDuCalcul } from './calculs';
import type { ChiffreDePage } from './catalogue';
import type { Fiche } from './fiches';
import { francs, nombre } from './outils';

export const SORTES = [
  { id: 'rentre', nom: 'Ce qui rentre', texte: "L'argent des ventes ou des courses, avant de payer quoi que ce soit." },
  { id: 'reste', nom: 'Ce qui reste', texte: 'Une fois la marchandise, le carburant ou le patron payés.' },
  { id: 'paie', nom: 'La paie', texte: "Ce que le patron, l'atelier ou la famille donne à la personne qui travaille." },
] as const satisfies readonly { id: Parole['sorte']; nom: string; texte: string }[];

/** `francs(0)` dit « Gratuit » : ici, zéro est zéro. */
export const sommeDe = (n: number | null): string => (n === 0 ? `0${INSECABLE}F` : francs(n));

/** « 7 000 à 10 000 F », « au moins 2 000 F », « 3 500 F ». */
export const montantDe = ({ bas, haut, sens }: Pick<Parole, 'bas' | 'haut' | 'sens'>): string => (haut === null ? [sens, sommeDe(bas)].filter(Boolean).join(' ') : `${nombre(bas)} à ${francs(haut)}`);

export const UNITES: Record<Parole['par'], string> = { jour: 'par jour', semaine: 'par semaine', mois: 'par mois', chemise: 'par chemise', plein: 'le plein' };

export const parole = (p: Pick<Parole, 'qui' | 'ou' | 'debut'>): string => `${p.qui}, ${p.ou}, ${p.debut.slice(0, 4)}`;

/** Ceux qui touchent une paie n'ont ni ventes ni dépenses à montrer. */
export const estPaye = ({ paroles, depenses }: Pick<Metier, 'paroles' | 'depenses'>): boolean => paroles.length > 0 && !depenses.length && paroles.every((p) => p.sorte === 'paie');

/** Ce que rapporte une heure, à la dizaine : seulement si la même source donne le gain et les heures au même endroit. */
export function parHeure({ paroles, horaires }: Pick<Metier, 'paroles' | 'horaires'>): { montant: string; gain: Parole; horaire: Horaire } | null {
  for (const gain of paroles)
    for (const horaire of horaires)
      if (gain.sorte !== 'rentre' && gain.par === 'jour' && horaire.heures && gain.ou === horaire.ou && gain.sources[0]!.adresse === horaire.sources[0]!.adresse) {
        const heure = (n: number) => Math.round(n / horaire.heures! / 10) * 10;
        return { montant: montantDe({ bas: heure(gain.bas), haut: gain.haut && heure(gain.haut), sens: gain.sens ?? 'environ' }), gain, horaire };
      }
  return null;
}

export const SEMAINES_PAR_MOIS = 52 / 12;

/** Le compte d'une journée. null tant qu'il manque une case. */
export function compter({ rentre, sorties, heures, jours }: { rentre: number | null; sorties: readonly (number | null)[]; heures: number | null; jours: number | null }) {
  const sort = sorties.reduce<number>((t, n) => t + (n ?? 0), 0);
  const reste = rentre === null ? null : rentre - sort;
  return {
    sort,
    reste,
    parHeure: reste !== null && heures ? Math.round(reste / heures) : null,
    parMois: reste !== null && jours ? Math.round((reste * jours * SEMAINES_PAR_MOIS) / 100) * 100 : null,
  };
}

/** Pour une colonne : un chiffre par métier, le premier du fichier. Un métier sans rien de publié n'y est pas. */
export const parSorte = (metiers: readonly Metier[], sorte: Parole['sorte']) =>
  metiers.flatMap((metier) => {
    const p = metier.paroles.find((x) => x.sorte === sorte);
    return p ? [{ metier, parole: p }] : [];
  });

/** Ce que le recensement des entreprises dit de ce métier. null : il ne le publie pas à part. */
export const auRecensement = ({ activite }: Pick<Metier, 'activite'>, { entreprises }: Pick<Travail, 'entreprises'>) => entreprises.activites.find((a) => a.nom === activite) ?? null;

/** Le mois d'un métier, au plus bas et au plus haut, pour le mettre à côté d'un salaire. */
export interface MoisDeMetier {
  metier: Metier;
  parole: Parole;
  bas: number;
  haut: number | null;
}

/**
 * Ce qui reste ou la paie, sur un mois et pour une personne. On prend le premier chiffre récent (jamais un « D »).
 * null : rien de publié qu'on puisse ramener à un mois.
 */
export function moisDe(metier: Metier, jours: number): MoisDeMetier | null {
  const parole = metier.paroles.find((p) => p.sorte !== 'rentre' && p.par !== 'chemise' && p.fiabilite !== 'D');
  if (!parole) return null;
  const fois = parole.par === 'mois' ? 1 : SEMAINES_PAR_MOIS * (parole.par === 'jour' ? jours : 1);
  const chacun = fois / (parole.personnes ?? 1);
  const mois = (n: number) => Math.round((n * chacun) / 1000) * 1000;
  return { metier, parole, bas: mois(parole.bas), haut: parole.haut === null ? null : mois(parole.haut) };
}

const minuscule = (t: string) => `${t[0]!.toLowerCase()}${t.slice(1)}`;

export function listeMetiers(metiers: readonly Metier[]): ChiffreDePage[] {
  return metiers.flatMap((m) => {
    const ligne = (id: string, nom: string, valeur: string, detail: string, p: Parole | Depense | Horaire | Depart | Apprentissage): ChiffreDePage => ({
      id: `${m.id}-${id}`,
      nom: `${m.nom}, ${nom}`,
      valeur,
      detail: `${detail} (${p.ou}, ${p.debut.slice(0, 4)})`,
      mots: `métier métiers débrouille gagner revenu journée ${m.mots}`,
      lien: `?metier=${m.id}#ton-metier`,
      sorte: 'Petite donnée',
      date: p.debut,
      preuve: p,
    });
    return [
      ...m.paroles.map((p, i) => ligne(String(i), minuscule(SORTES.find((s) => s.id === p.sorte)!.nom), montantDe(p), `${UNITES[p.par]}, d'après ${minuscule(p.qui)}`, p)),
      ...m.depenses.map((p, i) => ligne(`sort-${i}`, 'ce qui sort', montantDe(p), `${UNITES[p.par]}, ${minuscule(p.nom)}${p.calcul ? ', notre calcul' : ''}`, p)),
      ...m.horaires.map((p, i) => ligne(`heures-${i}`, 'les heures', p.texte, `d'après ${minuscule(p.qui)}`, p)),
      ...m.departs.map((p, i) => ligne(`depart-${i}`, "l'argent pour se lancer", montantDe(p), minuscule(p.nom), p)),
      ...m.apprentissages.map((p, i) => ligne(`apprendre-${i}`, 'le temps pour apprendre', p.texte, `d'après ${minuscule(p.qui)}`, p)),
    ];
  }).map((l) => ({ ...l, detail: l.detail.replaceAll(` :`, `${INSECABLE}:`) }));
}

/** Ce que quelqu'un touche, le premier publié : la paie, ou ce qui reste. Ce qui rentre n'est pas une paie. */
const paieDe = ({ paroles }: Metier): Parole | undefined => paroles.find((p) => p.sorte !== 'rentre');

/** Les quinze métiers de la débrouille, sur le modèle commun des fiches. */
export const fichesDesMetiers = (metiers: readonly Metier[], travail: Travail): Fiche[] =>
  metiers.map((m): Fiche => {
    const paie = paieDe(m);
    const etudes = m.apprentissages[0];
    const tout = [...m.paroles, ...m.depenses, ...m.horaires, ...m.departs, ...m.apprentissages];
    const lieux = [...new Set(tout.map((p) => p.ou))].filter((l) => l !== "Côte d'Ivoire");
    const pays = auRecensement(m, travail);
    const journee: [string, string][] = [
      ...m.paroles.map((p): [string, string] => [`${SORTES.find((s) => s.id === p.sorte)!.nom} (${parole(p)})`, `${montantDe(p)} ${UNITES[p.par]}`]),
      ...m.depenses.map((d): [string, string] => [`${d.nom} (${d.ou}, ${d.debut.slice(0, 4)})`, `− ${montantDe(d)} ${UNITES[d.par]}`]),
      ...m.horaires.map((h): [string, string] => [`Les heures (${parole(h)})`, h.texte]),
    ];
    const debuts: [string, string][] = [
      ...m.departs.map((d): [string, string] => [`${d.nom} (${d.ou}, ${d.debut.slice(0, 4)})`, montantDe(d)]),
      ...m.apprentissages.map((a): [string, string] => [`Apprendre (${parole(a)})`, a.texte]),
    ];
    return {
      id: m.id,
      nom: m.nom,
      phrase: `${m.detail}.`,
      groupe: m.groupe,
      mots: m.mots,
      faits: [
        paie ? { valeur: `${montantDe(paie)} ${UNITES[paie.par]}`, detail: [paie.sorte === 'reste' && 'Ce qui reste', parole(paie), paie.a_savoir].filter(Boolean).join('. '), preuve: paie } : null,
        etudes ? { valeur: etudes.texte, detail: parole(etudes), preuve: etudes } : null,
        lieux.length ? { valeur: lieux.join(', '), detail: 'Les endroits où quelqu’un en a parlé. On le fait aussi ailleurs.', preuve: preuveDuCalcul(...tout.filter((p) => lieux.includes(p.ou))) } : null,
      ],
      blocs: [
        ...(journee.length ? [{ titre: 'Une journée', lignes: journee, preuve: preuveDuCalcul(...[...m.paroles, ...m.depenses, ...m.horaires]) }] : []),
        ...(debuts.length ? [{ titre: 'Apprendre et se lancer', lignes: debuts, preuve: preuveDuCalcul(...[...m.departs, ...m.apprentissages]) }] : []),
        ...(pays ? [{ titre: 'Dans tout le pays', lignes: [['Petits commerces de ce genre', nombre(pays.entreprises)], ['Personnes qui y travaillent', nombre(pays.emplois)], ['Ventes par mois, pour un commerce', francs(pays.ventes_mois)]] as [string, string][], preuve: travail.entreprises }] : []),
      ],
    };
  });
