/** Les prix des trajets : leur liste à plat, et le calcul du mois. */
import { INSECABLE } from '../contenu/format';
import type { PreuvePrix, TrajetEnCar, Transport, TrajetsFixes } from '../data/types';
import { fourchette } from './marche';
import { francs } from './outils';
import { normaliser } from './recherche';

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
  /** Donné par une personne qui prend ce trajet. */
  donne?: true;
  preuve: PreuvePrix;
}

export const dela = (mini: number, maxi: number) => (mini === maxi ? francs(mini) : fourchette(mini, maxi));

/** Le billet ordinaire le moins cher et le plus cher d'une ville, puis le VIP s'il existe. */
export function billets({ billets: liste }: TrajetEnCar) {
  const ordinaires = liste.filter((b) => !b.vip).map((b) => b.montant);
  return { mini: Math.min(...ordinaires), maxi: Math.max(...ordinaires), vip: liste.find((b) => b.vip)?.montant ?? null };
}

/** Le billet ordinaire depuis Abidjan, ville par ville : en vente sur internet, sinon estimé. */
export const prixDesCars = ({ cars, cars_estimes }: Pick<Transport, 'cars' | 'cars_estimes'>) =>
  new Map([...cars_estimes.trajets.map((t) => [t.arrivee, { mini: t.mini, maxi: t.maxi }] as const), ...cars.trajets.map((t) => [t.arrivee, { mini: billets(t).mini, maxi: billets(t).maxi }] as const)]);

export function listeTransport({ tickets, lignes_bus, abonnements, gbaka, woro_woro, taxis_cocody, communal, pointe, taxi, moto_taxi, cars, cars_bouake, cars_estimes, peages }: Transport): PrixTrajet[] {
  const fixes = (id: string, nom: string, mots: string, liste: PreuvePrix & TrajetsFixes, unite = 'le trajet') =>
    liste.trajets.map((t, i): PrixTrajet => ({ id: `${id}-${i}`, nom: `${nom} de ${liste.depart} à ${t.arrivee}`, valeur: francs(t.montant), unite, mots, ancre: id.replace('-bouake', ''), estime: false, preuve: liste }));
  return [
    ...tickets.lignes.map((l): PrixTrajet => ({ id: l.id, nom: `Ticket ${l.nom}${l.detail ? `, ${l.detail}` : ''}`, valeur: francs(l.montant), unite: 'le trajet', mots: `bus sotra ${l.mots}`, ancre: 'bus', estime: false, preuve: tickets })),
    ...lignes_bus.prix.flatMap(({ montant, lignes }) =>
      lignes.map((n): PrixTrajet => ({ id: `ligne-${n}`, nom: `Bus, ligne ${n}`, valeur: francs(montant), unite: `le trajet${lignes_bus.anciens[n] ? `, anciennement ${lignes_bus.anciens[n]}` : ''}`, mots: 'sotra ticket numéro', ancre: 'numeros-bus', estime: false, donne: true, preuve: lignes_bus })),
    ),
    ...abonnements.formules.map((f): PrixTrajet => ({ id: `abonnement-${f.id}`, nom: `Abonnement de bus, ${f.nom.toLowerCase()}`, valeur: francs(f.montant), unite: 'par mois', mots: 'sotra carte monpass', ancre: 'mois', estime: false, preuve: abonnements })),
    ...fixes('gbaka', 'Gbaka', 'minibus', gbaka),
    ...woro_woro.lignes.map((l): PrixTrajet => {
      const connus = l.arrets.flatMap((a) => a.montant ?? []);
      return { id: `woro-${l.id}`, nom: `Wôrô-wôrô à ${woro_woro.commune}, ligne ${l.nom}`, valeur: dela(Math.min(...connus), Math.max(...connus)), unite: connus.length < l.arrets.length ? "selon l'arrêt ; la fin de la ligne : n.d." : "selon l'arrêt", mots: `taxi ${l.depart} ${l.arrets.map((a) => a.nom).join(' ')}`, ancre: 'woro-woro', estime: false, preuve: woro_woro };
    }),
    { id: 'communal', nom: 'Taxi communal', valeur: francs(communal.montant), unite: 'la course dans la commune', mots: 'wôrô-wôrô woro taxi officiel homologué', ancre: 'communal', estime: false, preuve: communal },
    ...taxis_cocody.departs.flatMap((d, i) =>
      d.prix.flatMap(({ montant, vers }) => vers.map((v): PrixTrajet => ({ id: `taxi-cocody-${i}-${normaliser(v)}`, nom: `Taxi communal, ${d.nom} – ${v}`, valeur: francs(montant), unite: `la place, à ${taxis_cocody.commune}`, mots: 'wôrô-wôrô woro', ancre: 'taxis-cocody', estime: false, donne: true, preuve: taxis_cocody }))),
    ),
    ...pointe.trajets.flatMap((t) => [
      { id: `pointe-${t.id}`, nom: `${t.moyen} ${t.nom.replace(/^D/, 'd')}`, valeur: francs(t.normal), unite: 'le trajet, raconté par la presse en 2023', mots: 'taxi minibus pointe', ancre: 'pointe', estime: true, preuve: pointe },
      { id: `pointe-${t.id}-plus`, nom: `${t.moyen} ${t.nom.replace(/^D/, 'd')}, ${t.quand}`, valeur: francs(t.plus), unite: 'le trajet, raconté par la presse en 2023', mots: 'taxi minibus pointe', ancre: 'pointe', estime: true, preuve: pointe },
    ]),
    { id: 'taxi-course', nom: 'Taxi compteur, une course en ville à Abidjan', valeur: dela(taxi.course.mini, taxi.course.maxi), unite: 'estimation, à discuter avant de monter', mots: 'orange', ancre: 'taxi', estime: true, preuve: taxi },
    ...taxi.aeroport.map((z, i): PrixTrajet => ({ id: `taxi-aeroport-${i}`, nom: `Taxi de l'aéroport d'Abidjan vers ${z.nom}`, valeur: dela(z.mini, z.maxi), unite: "estimation, compare avec l'affiche de l'aéroport", mots: 'compteur orange avion', ancre: 'taxi', estime: true, preuve: taxi })),
    ...moto_taxi.lieux.map((l, i): PrixTrajet => ({ id: `moto-${i}`, nom: `Moto-taxi à ${l.nom}`, valeur: dela(l.mini, l.maxi), unite: 'la course, vu par la presse', mots: 'taxi moto', ancre: 'moto-taxi', estime: true, preuve: moto_taxi })),
    ...cars.trajets.flatMap((t, i): PrixTrajet[] => {
      const { mini, maxi, vip } = billets(t);
      const car = { nom: `Car d'${cars.depart} à ${t.arrivee}`, mots: `voyage ticket billet compagnie ${[...new Set(t.billets.map((b) => b.compagnie))].join(' ')}`, ancre: 'cars', estime: false, preuve: cars };
      return [{ ...car, id: `car-${i}`, valeur: dela(mini, maxi), unite: 'billet en vente, aller simple' }, ...(vip ? [{ ...car, id: `car-${i}-vip`, nom: `${car.nom}, VIP`, valeur: francs(vip), unite: 'billet en vente, aller simple' }] : [])];
    }),
    ...fixes('cars-bouake', 'Car', 'voyage ticket billet compagnie sbta', cars_bouake, 'aller simple'),
    ...cars_estimes.trajets.map((t, i): PrixTrajet => ({ id: `car-estime-${i}`, nom: `Car d'${cars_estimes.depart} à ${t.arrivee}`, valeur: fourchette(t.mini, t.maxi), unite: 'estimation, à confirmer à la gare', mots: 'voyage ticket utb', ancre: 'cars', estime: true, preuve: cars_estimes })),
    ...peages.routes.flatMap((r) => r.postes.map((poste, i): PrixTrajet => ({ id: `peage-${r.id}-${i}`, nom: `Péage, ${poste}`, valeur: francs(r.montant), unite: `une voiture, ${r.nom.replace(/^\p{L}/u, (l) => l.toLowerCase())}`, mots: `${r.nom} voiture`, ancre: 'peages', estime: false, preuve: peages }))),
  ];
}

/** Ce que l'abonnement fait gagner sur le mois, ou le nombre de trajets à partir duquel il devient moins cher. */
export function comparer(abonnement: number, ticket: number, trajets: number): string {
  const gain = ticket * trajets - abonnement;
  return gain > 0 ? `Tu${INSECABLE}gagnes ${francs(gain)}` : `Dès ${Math.floor(abonnement / ticket) + 1}${INSECABLE}trajets`;
}
