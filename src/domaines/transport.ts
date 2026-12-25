/** Les prix des trajets : leur liste à plat, et le calcul du mois. */
import { INSECABLE } from '../contenu/format';
import type { PreuvePrix, Transport } from '../data/types';
import { fourchette } from './marche';
import { francs } from './outils';

export interface PrixTrajet {
  id: string;
  nom: string;
  valeur: string;
  unite: string;
  mots: string;
  /** La caisse où le voir. */
  ancre: string;
  /** Donné par des sites, sans source officielle. */
  estime: boolean;
  preuve: PreuvePrix;
}

export function listeTransport({ tickets, abonnements, gbaka, woro_woro, cars, peages }: Transport): PrixTrajet[] {
  const fixes = (id: string, nom: string, mots: string, liste: Transport['woro_woro']) =>
    (liste?.trajets ?? []).map((t, i): PrixTrajet => ({ id: `${id}-${i}`, nom: `${nom} de ${liste!.depart} à ${t.arrivee}`, valeur: francs(t.montant), unite: 'le trajet', mots, ancre: id, estime: false, preuve: liste! }));
  return [
    ...tickets.lignes.map((l): PrixTrajet => ({ id: l.id, nom: `Ticket ${l.nom}${l.detail ? `, ${l.detail}` : ''}`, valeur: francs(l.montant), unite: 'le trajet', mots: `bus sotra ${l.mots}`, ancre: 'bus', estime: false, preuve: tickets })),
    ...abonnements.formules.map((f): PrixTrajet => ({ id: `abonnement-${f.id}`, nom: `Abonnement de bus, ${f.nom.toLowerCase()}`, valeur: francs(f.montant), unite: 'par mois', mots: 'sotra carte monpass', ancre: 'mois', estime: false, preuve: abonnements })),
    ...fixes('gbaka', 'Gbaka', 'minibus', gbaka),
    ...fixes('woro-woro', 'Wôrô-wôrô', 'taxi', woro_woro),
    ...cars.trajets.map((t, i): PrixTrajet => ({ id: `car-${i}`, nom: `Car de ${cars.depart} à ${t.arrivee}`, valeur: fourchette(t.mini, t.maxi), unite: 'estimation, à confirmer à la gare', mots: 'voyage ticket utb', ancre: 'cars', estime: true, preuve: cars })),
    ...peages.routes.flatMap((r) => r.postes.map((poste, i): PrixTrajet => ({ id: `peage-${r.id}-${i}`, nom: `Péage, ${poste}`, valeur: francs(r.montant), unite: `une voiture, ${r.nom.replace(/^\p{L}/u, (l) => l.toLowerCase())}`, mots: `${r.nom} voiture`, ancre: 'peages', estime: false, preuve: peages }))),
  ];
}

/** Ce que l'abonnement fait gagner sur le mois, ou le nombre de trajets à partir duquel il devient moins cher. */
export function comparer(abonnement: number, ticket: number, trajets: number): string {
  const gain = ticket * trajets - abonnement;
  return gain > 0 ? `Tu${INSECABLE}gagnes ${francs(gain)}` : `Dès ${Math.floor(abonnement / ticket) + 1}${INSECABLE}trajets`;
}
