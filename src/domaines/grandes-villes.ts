/** Quatre grandes villes : ce que le site en sait déjà, plus quelques faits à elles. */
import type { Education, GrandesVilles, Logement, Population, PreuvePrix, PrixMarche, Transport } from '../data/types';
import type { ChiffreDePage } from './catalogue';
import { entre } from './famille';
import { francs, nombre } from './outils';
import { prixDesCars } from './transport';

export interface Matieres {
  grandes: GrandesVilles;
  population: Population;
  pharmacies: { villes: { nom: string; pharmacies: number }[] };
  marche: PrixMarche;
  transport: Transport;
  education: Education;
  logement: Logement;
}

export function portraits({ grandes, population, pharmacies, marche, transport, education, logement }: Matieres) {
  const cars = prixDesCars(transport);
  return grandes.villes.map((v) => {
    const recensee = population.villes.liste.find((x) => x.nom === v.nom)!;
    const seule = population.villes_seules.liste.find((x) => x.nom === v.nom)!;
    const officines = pharmacies.villes.find((x) => x.nom === v.nom)?.pharmacies ?? null;
    const car = cars.get(v.nom);
    const direction = education.directions.liste.find((x) => x.id === v.id)!;
    return {
      ...v,
      habitants: recensee.habitants,
      en_2014: recensee.en_2014,
      seule,
      officines,
      /** Les villages autour sont comptés avec la ville. */
      parPharmacie: officines && recensee.habitants / officines,
      car: car ? entre([car.mini, car.maxi]) : 'n.d.',
      loyer: logement.ailleurs.villes.find((x) => x.id === v.id)?.loyer ?? null,
      ciment: logement.ciment.villes.find((x) => x.id === v.id)?.sac ?? null,
      marche: marche.bulletin.produits.map((p) => ({ id: p.id, nom: p.nom, prix: p.prix[v.id]?.[2] ?? null, abidjan: p.prix.abidjan?.[2] ?? null })),
      examens: [
        { nom: 'CEPE', taux: direction.cepe.taux },
        { nom: 'BEPC', taux: direction.bepc.taux },
        { nom: 'BAC', taux: direction.bac.taux },
      ],
    };
  });
}
export type Portrait = ReturnType<typeof portraits>[number];

/** De quoi mettre les villes côte à côte. */
export const COMPARAISONS = [
  { id: 'habitants', nom: 'Les habitants', valeur: (p: Portrait) => p.habitants, ecrire: (n: number) => nombre(n) },
  { id: 'pharmacie', nom: 'Gens par pharmacie', valeur: (p: Portrait) => p.parPharmacie, ecrire: (n: number) => nombre(n) },
  { id: 'ciment', nom: 'Le sac de ciment', valeur: (p: Portrait) => p.ciment, ecrire: francs },
  { id: 'bac', nom: 'Le BAC', valeur: (p: Portrait) => p.examens[2]!.taux, ecrire: (n: number) => `${nombre(n, 1)} sur 100` },
] as const;

export const listeGrandesVilles = ({ villes }: GrandesVilles): ChiffreDePage[] =>
  villes.flatMap((v) =>
    v.faits.map((f): ChiffreDePage => ({ id: `${v.id}-${f.id}`, nom: `${v.nom}, ${f.nom.charAt(0).toLowerCase()}${f.nom.slice(1)}`, valeur: f.valeur, detail: v.accroche, mots: `ville ${v.nom} région`, lien: `?ville=${v.id}#faits`, sorte: 'Petite donnée', date: (v.preuve as PreuvePrix).debut, preuve: v.preuve })),
  );
