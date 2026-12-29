/** Famille et solidarité : la tontine, l'aide, les fêtes et les funérailles. */
import { INSECABLE } from '../contenu/format';
import type { Famille, Intervalle, PreuvePrix } from '../data/types';
import type { ChiffreDePage } from './catalogue';
import { enPart, francs, nombre } from './outils';

export const RYTHMES = [
  { id: 'jour', nom: 'Chaque jour', unite: 'jour', parMois: 30 },
  { id: 'semaine', nom: 'Chaque semaine', unite: 'semaine', parMois: 52 / 12 },
  { id: 'mois', nom: 'Chaque mois', unite: 'mois', parMois: 1 },
] as const;
export type Rythme = (typeof RYTHMES)[number];

export const plusieurs = (n: number, unite: string): string => `${nombre(n)}${INSECABLE}${unite}${n > 1 && !unite.endsWith('s') ? 's' : ''}`;

/** À chaque tour, une personne prend les mises de tout le monde, la sienne comprise. */
export const tontine = (mise: number, personnes: number, rythme: Rythme) => ({ pot: mise * personnes, tours: personnes, parMois: Math.round(mise * rythme.parMois) });

export const entre = ([bas, haut]: Intervalle): string => (haut === 0 ? `0${INSECABLE}F` : bas === haut ? francs(bas) : `${nombre(bas)} à ${francs(haut)}`);

/** La salle, le repas et les boissons pour tous, et la mairie. Le reste n'est pas compté. */
export function fete({ fete: f, mairies }: Pick<Famille, 'fete' | 'mairies'>, idFormule: string, invites: number, commune: string): { lignes: { nom: string; prix: Intervalle }[]; total: Intervalle } {
  const formule = f.formules.find((x) => x.id === idFormule) ?? f.formules[0]!;
  const fois = ([bas, haut]: Intervalle): Intervalle => [bas * invites, haut * invites];
  const lignes = [
    { nom: 'La mairie', prix: mairies.communes.find((c) => c.nom === commune)!.prix },
    { nom: 'La salle', prix: formule.salle },
    { nom: 'Le repas', prix: fois(formule.repas) },
    { nom: 'Les boissons', prix: fois(f.boissons) },
  ];
  return { lignes, total: [lignes.reduce((t, l) => t + l.prix[0], 0), lignes.reduce((t, l) => t + l.prix[1], 0)] };
}

/** 938 milliards → la part de chaque habitant du recensement, à la centaine. */
export const parHabitant = (milliards: number, habitants: number): number => Math.round((milliards * 1e9) / habitants / 100) * 100;

export const milliards = (n: number): string => `${nombre(n, 1)}${INSECABLE}milliards${INSECABLE}F`;

export function listeFamille(f: Famille): ChiffreDePage[] {
  const ligne = (id: string, nom: string, valeur: string, detail: string, mots: string, lien: string, preuve: PreuvePrix, plus: Partial<ChiffreDePage> = {}): ChiffreDePage => ({ id, nom, valeur, detail: detail.replaceAll(' :', `${INSECABLE}:`), mots: `famille solidarité ${mots}`, lien, sorte: 'Petite donnée', date: preuve.debut, preuve, ...plus });
  const adultes = 'des adultes, dans tout le pays';
  return [
    ...f.tontine.annees.toReversed().map((a) => ligne(`tontine-${a.annee}`, `Ont épargné avec une tontine en ${a.annee}`, enPart(a.part), `${adultes}, en un an`, 'tontine épargne cotisation', '#tontine', f.tontine, { date: String(a.annee) })),
    ...f.tontine.groupes.map((g, i) => ligne(`tontine-groupe-${i}`, `Ont épargné avec une tontine, ${g.nom.toLowerCase()}`, enPart(g.part), `en ${f.tontine.debut}`, 'tontine épargne cotisation', '#tontine', f.tontine)),
    ligne('tontine-emprunt', 'Ont emprunté à une tontine', enPart(f.tontine.emprunt), `${adultes}, en ${f.tontine.debut}`, 'tontine prêt emprunt dette', '#tontine', f.tontine),
    ligne('aide-envoye', "Ont envoyé de l'argent dans le pays", enPart(f.aide.envoye), `${adultes}, en ${f.aide.debut}. En ${f.aide.avant.annee} : ${enPart(f.aide.avant.envoye)}`, 'aide envoyer argent parents village', '#aide', f.aide),
    ligne('aide-recu', "Ont reçu de l'argent dans le pays", enPart(f.aide.recu), `${adultes}, en ${f.aide.debut}. En ${f.aide.avant.annee} : ${enPart(f.aide.avant.recu)}`, 'aide recevoir argent parents village', '#aide', f.aide),
    ligne('aide-etranger', "Ont reçu de l'argent de l'étranger", enPart(f.aide.etranger), `${adultes}, en ${f.aide.debut}`, 'aide diaspora transfert étranger', '#aide', f.aide),
    ...f.diaspora.annees.toReversed().map((a) => ligne(`diaspora-${a.annee}`, `L'argent envoyé par la diaspora en ${a.annee}`, milliards(a.milliards), 'vers la Côte d’Ivoire', 'diaspora transfert étranger western union', '#diaspora', f.diaspora, { date: String(a.annee) })),
    ligne('urgence-famille', "Trouveraient l'argent d'un coup dur en famille", enPart(f.urgence.famille), `${adultes}. Avec leur épargne : ${enPart(f.urgence.epargne)}`, 'urgence coup dur imprévu aide amis', '#coup-dur', f.urgence),
    ligne('urgence-impossible', "Ne trouveraient pas l'argent d'un coup dur", enPart(f.urgence.impossible), `${adultes}, même en trente jours`, 'urgence coup dur imprévu', '#coup-dur', f.urgence),
    ...f.mairies.communes.map((c) => ligne(`mairie-${c.nom.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')}`, `Se marier à la mairie, ${c.nom}`, entre(c.prix), 'le mariage civil, en novembre 2023', `mariage civil mairie ${c.nom}`, `?mairie=${encodeURIComponent(c.nom)}#mariage`, f.mairies, { sorte: 'Prix relevé' })),
    ...f.fete.formules.map((x) => ligne(`salle-${x.id}`, `Une salle de mariage, ${x.nom.toLowerCase()}`, entre(x.salle), `le repas : ${entre(x.repas)} par personne`, 'mariage fête réception traiteur location', '#mariage', f.fete, { sorte: 'Prix relevé' })),
    ...f.fete.autres.map((x, i) => ligne(`fete-${i}`, `Pour un mariage, ${x.nom.toLowerCase()}`, entre(x.prix), 'à Abidjan, en septembre 2026', 'mariage fête dot', '#mariage', f.fete, { sorte: 'Prix relevé' })),
    ligne('bapteme', "Les droits d'auteur pour la musique d'un baptême", francs(f.bapteme.bapteme), `à Abidjan et Assinie, annoncés en 2020. Pour un mariage : ${francs(f.bapteme.mariage)}`, 'baptême musique burida fête', '#bapteme', f.bapteme),
    ligne('morgue', 'Une journée à la morgue', `environ ${francs(f.funerailles.morgue)}`, 'payé par une famille à Abidjan, en 2026', 'funérailles obsèques décès mort enterrement', '#funerailles', f.funerailles, { sorte: 'Prix relevé' }),
    ligne('funerailles', 'Des funérailles à Abidjan', `plus de ${francs(f.funerailles.familles[0])}`, `dans une famille, avant l'enterrement. Dans une autre : plus de ${francs(f.funerailles.familles[1])}`, 'obsèques décès mort enterrement veillée', '#funerailles', f.funerailles),
    ligne('funerailles-village', 'Des funérailles au village, au plus simple', `environ ${francs(f.village.minimum)}`, `${f.village.lieu}, en 2022. Le cercueil seul : ${entre(f.village.cercueil)}`, 'obsèques décès enterrement cercueil village', '#funerailles', f.village),
    ligne('inquietude-ecole', "S'inquiètent d'abord des frais d'école", enPart(f.inquietude.ecole), `${adultes}. La santé : ${enPart(f.inquietude.sante)}`, 'inquiétude argent école santé', '#coup-dur', f.inquietude),
  ];
}
