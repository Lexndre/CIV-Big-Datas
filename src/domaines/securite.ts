/** Sécurité et secours : la route, puis ce que les gens ressentent. */
import { INSECABLE } from '../contenu/format';
import type { PreuvePrix, Securite } from '../data/types';
import type { ChiffreDePage } from './catalogue';
import { enPart, nombre } from './outils';

/** « 1 mort toutes les 7 heures » : les heures d'une année partagées par le nombre de morts. */
export const heuresEntre = (parAn: number): number => Math.round((365 * 24) / parAn);

export const parJour = (total: number, jours: number): number => Math.round((total / jours) * 10) / 10;

export const estSentiEnDanger = ({ reponses }: Securite['danger']): number => Math.round((100 - reponses[0]!.part) * 10) / 10;

export function listeSecurite(s: Securite): ChiffreDePage[] {
  const ligne = (id: string, nom: string, valeur: string, detail: string, mots: string, lien: string, preuve: PreuvePrix, plus: Partial<ChiffreDePage> = {}): ChiffreDePage => ({ id, nom, valeur, detail: detail.replaceAll(' :', `${INSECABLE}:`), mots: `sécurité ${mots}`, lien, sorte: 'Petite donnée', date: preuve.debut, preuve, ...plus });
  const adultes = 'des adultes, dans tout le pays, en janvier 2024';
  return [
    ligne('route-morts', 'Morts sur la route en un an', `environ ${nombre(s.route.morts)}`, `et plus de ${nombre(s.route.blesses)} blessés`, 'accident route mort circulation', '#route', s.route),
    ...s.route.annees.toReversed().map((a) => ligne(`accidents-${a.annee}`, `Accidents de la route en ${a.annee}`, nombre(a.accidents), `Morts dans un accident avec une moto : ${nombre(a.morts_motos)}`, 'accident route moto circulation', '#route', s.route, { date: String(a.annee) })),
    ...s.route.victimes.slice(0, 2).map((v, i) => ligne(`victimes-${i}`, `Victimes de la route, ${v.nom.toLowerCase()}`, enPart(v.part), 'des victimes', 'accident route piéton moto', '#route', s.route)),
    ...s.recents.periodes.map((p, i) => ligne(`recents-${i}`, `Accidents, ${p.nom.toLowerCase()}`, nombre(p.accidents), `${nombre(p.morts)} morts et ${nombre(p.blesses)} blessés`, 'accident route mort', '#recents', s.recents)),
    ligne('danger', 'Se sont sentis en danger dans leur quartier', enPart(estSentiEnDanger(s.danger)), `${adultes}, au moins une fois dans l’année`, 'peur danger quartier insécurité', '#danger', s.danger),
    ...s.danger.groupes.map((g, i) => ligne(`danger-${i}`, `Se sont sentis en danger dans leur quartier, ${g.nom.toLowerCase()}`, enPart(g.part), 'au moins une fois dans l’année', 'peur danger quartier insécurité', '#danger', s.danger)),
    ...s.recours.tous.map((r, i) => ligne(`recours-${i}`, `En cas de souci, vont d'abord voir : ${r.nom.toLowerCase()}`.replace(' :', `${INSECABLE}:`), enPart(r.part), adultes, 'police gendarmerie secours aide chef', '#recours', s.recours)),
    ligne('police-a-pied', 'Un poste de police ou de gendarmerie à pied', enPart(s.recours.a_pied.pays), `des zones visitées. En ville : ${enPart(s.recours.a_pied.ville)}, au village : ${enPart(s.recours.a_pied.village)}`, 'police gendarmerie commissariat brigade', '#recours', s.recours),
    ligne('pays-sur', 'Trouvent le pays sûr', enPart(s.pays.sur), adultes, 'pays sûr paix', '#pays', s.pays),
    ligne('indice', "L'indice de sécurité", nombre(s.indice.dernier.valeur, 1), `en ${s.indice.dernier.annee}. En ${s.indice.premier.annee} : ${nombre(s.indice.premier.valeur, 1)}`, 'indice insécurité', '#pays', s.indice),
  ];
}
