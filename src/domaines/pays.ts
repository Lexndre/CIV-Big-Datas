import { cheminLieu, MESURES_PAYS, NIVEAUX, type Lieu, type Niveau, type Pays } from '../carte/pays';
import { INSECABLE } from '../contenu/format';
import type { ChiffreDePage } from './catalogue';
import { enregistrements, nombre, texteOu } from './outils';
import { CHEMIN_PAYS } from './registre';
import type { Fait, Liste } from './types';

const [, DENSITE, EVOLUTION] = MESURES_PAYS as [unknown, (typeof MESURES_PAYS)[number], (typeof MESURES_PAYS)[number]];

/** « Département, Poro », ou « Région, Savanes ». */
export const situer = (l: Lieu): string => [l.sorte, l.parent && l.parent.nom !== l.nom && l.parent.nom].filter(Boolean).join(', ');

export const districtDe = (l: Lieu): Lieu => (l.parent ? districtDe(l.parent) : l);

/** Les départements, à plat, pour la recherche et le catalogue. Les régions y sont déjà, avec la population. */
export const listePays = ({ lieux, population }: Pays): ChiffreDePage[] =>
  lieux.departements.map((l) => ({
    id: l.id,
    nom: `Département, ${l.nom}`,
    valeur: nombre(l.habitants),
    detail: `habitants, région ${l.parent!.nom}`,
    mots: `densité superficie ${districtDe(l).nom}`,
    lien: cheminLieu(l).slice(CHEMIN_PAYS.length),
    sorte: 'Chiffre clé',
    date: population.debut,
    preuve: population,
  }));

const EXEMPLES: Record<Niveau, string> = { districts: 'Savanes, Lacs…', regions: 'Poro, Bouaké…', departements: 'Korhogo, Tabou…' };

/** Un tableau par niveau, à fouiller et à télécharger. */
export const listesDuPays = ({ lieux, population, decoupage }: Pays): Liste[] =>
  NIVEAUX.map(({ id, nom }) => ({
    id,
    nom,
    exemple: EXEMPLES[id],
    fichier: `cote-d-ivoire-${id}`,
    lignes: enregistrements(
      lieux[id].toSorted((a, b) => a.rang - b.rang).map((l) => ({
        id: l.id,
        nom: l.nom,
        sorte: l.sorte,
        ...(id === 'departements' && { region: l.parent!.nom }),
        ...(id !== 'districts' && { district: districtDe(l).nom }),
        ...(id !== 'departements' && { chef_lieu: l.chef_lieu }),
        habitants_2021: l.habitants,
        habitants_2014: l.en_2014,
        superficie_km2: l.superficie,
        habitants_au_km2: DENSITE.valeur(l),
        evolution_2014_2021_pourcent: EVOLUTION.valeur(l),
        source: [...population.sources, decoupage.sources[0]!].map((s) => s.nom).join(' ; '),
        collecte_le: decoupage.collecte_le,
      })),
    ),
    recherche: ['nom', ...(id === 'departements' ? ['region'] : ['chef_lieu']), ...(id === 'districts' ? [] : ['district'])],
    filtres: id === 'districts' ? [] : [{ nom: 'District', champ: 'district' }],
    colonnes: [
      { nom: 'Nom', cellule: (o) => ({ texte: texteOu(o.nom), lien: cheminLieu(lieux[id].find((l) => l.id === o.id)!) }) },
      id === 'departements' ? { nom: 'Région', cellule: (o) => ({ texte: texteOu(o.region) }) } : { nom: 'Chef-lieu', cellule: (o) => ({ texte: texteOu(o.chef_lieu) }) },
      { nom: 'Habitants', cellule: (o) => ({ texte: nombre(o.habitants_2021 as number), nombre: true }) },
      { nom: 'Depuis 2014', cellule: (o) => ({ texte: EVOLUTION.ecrire(o.evolution_2014_2021_pourcent as number), nombre: true }) },
      { nom: 'km²', cellule: (o) => ({ texte: nombre(o.superficie_km2 as number), nombre: true }) },
      { nom: 'Au km²', cellule: (o) => ({ texte: nombre(o.habitants_au_km2 as number), nombre: true }) },
    ],
  }));

/** Ce que la carte fait remarquer. */
export function faitsDuPays({ lieux: { departements }, population, decoupage }: Pays): Fait[] {
  const recensement = { source: population.sources.map((s) => s.nom).join(' ; '), date: population.debut };
  const limites = { source: decoupage.sources[0]!.nom, date: decoupage.sources[0]!.date };
  const extreme = (f: (l: Lieu) => number, sens: 1 | -1) => departements.reduce((a, b) => (f(b) * sens > f(a) * sens ? b : a));
  const evolution = (l: Lieu) => l.habitants / l.en_2014;
  const grand = extreme((l) => l.superficie, 1);
  const petit = extreme((l) => l.superficie, -1);
  const vide = extreme((l) => l.habitants / l.superficie, -1);
  const hausse = extreme(evolution, 1);
  const baisses = departements.filter((l) => l.habitants < l.en_2014);
  return [
    { id: 'le-plus-grand', valeur: `${nombre(grand.superficie)}${INSECABLE}km²`, texte: `${grand.nom}, le plus grand département. ${petit.nom}, le plus petit, en fait ${nombre(petit.superficie)}.`, ...limites },
    { id: 'le-moins-serre', valeur: `${nombre(DENSITE.valeur(vide))} au km²`, texte: `habitants à ${vide.nom}, le département où l'on a le plus de place.`, ...recensement },
    { id: 'la-plus-forte-hausse', valeur: EVOLUTION.ecrire(EVOLUTION.valeur(hausse)), texte: `${hausse.nom}, le département qui a le plus grandi de 2014 à 2021.`, ...recensement },
    { id: 'ils-baissent', valeur: `${baisses.length} départements`, texte: `Ils comptent moins d'habitants en 2021 qu'en 2014${INSECABLE}: ${baisses.map((l) => l.nom).join(', ')}.`, ...recensement },
  ];
}
