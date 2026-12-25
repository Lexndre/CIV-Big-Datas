/** Le recensement : une liste à plat pour la recherche et le catalogue, et de quoi le lire par âge, par région et par ville. */
import { INSECABLE } from '../contenu/format';
import type { GroupeAge, Population, PreuvePrix, RegionPeuplee } from '../data/types';
import { nombre } from './outils';
import { normaliser } from './recherche';

export const partFine = (part: number): string => `${nombre(part * 100, 1)}${INSECABLE}%`;

export const nomAge = ({ de, a }: Pick<GroupeAge, 'de' | 'a'>): string => (a === null ? `${de}${INSECABLE}ans et plus` : `${de} à ${a}${INSECABLE}ans`);

/** Les habitants dont l'âge va de `de` à `a` compris. Les bornes suivent les groupes de cinq ans. */
export const entre = (groupes: readonly GroupeAge[], de: number, a = Infinity): number =>
  groupes.filter((g) => g.de >= de && (g.a ?? Infinity) <= a).reduce((t, g) => t + g.total, 0);

export const groupeDe = (groupes: readonly GroupeAge[], age: number): GroupeAge => groupes.findLast((g) => g.de <= age)!;

export const auKilometre = (r: RegionPeuplee): number => r.habitants / r.superficie;

/** Les villes dont le nom contient la demande, de la plus peuplée à la moins peuplée. */
export function trouverVilles(villes: Population['villes']['liste'], demande: string) {
  const cherche = normaliser(demande);
  if (!cherche) return villes;
  const trouvees = villes.filter((v) => normaliser(v.nom).includes(cherche));
  // « Man » : la ville qui porte exactement ce nom passe avant Mankono.
  return [...trouvees.filter((v) => normaliser(v.nom) === cherche), ...trouvees.filter((v) => normaliser(v.nom) !== cherche)];
}

export interface ChiffrePopulation {
  id: string;
  nom: string;
  valeur: string;
  detail: string;
  mots: string;
  /** L'endroit de la page qui le montre. */
  lien: string;
  /** Une sous-préfecture parmi 510. */
  petit: boolean;
  preuve: PreuvePrix;
}

export function listePopulation({ pays, ages, regions, villes }: Population): ChiffrePopulation[] {
  const national = (id: string, nom: string, valeur: string, detail: string, mots = ''): ChiffrePopulation => ({ id: `pays-${id}`, nom, valeur, detail, mots, lien: '#pays', petit: false, preuve: pays });
  const noms = new Map(regions.liste.map((r) => [r.id, r]));
  return [
    national('habitants', "Côte d'Ivoire", nombre(pays.habitants), 'habitants', 'pays total'),
    national('hommes', 'Hommes', nombre(pays.hommes), "en Côte d'Ivoire", 'sexe homme garçon'),
    national('femmes', 'Femmes', nombre(pays.femmes), "en Côte d'Ivoire", 'sexe femme fille'),
    national('menages', 'Ménages', nombre(pays.menages), "en Côte d'Ivoire", 'foyer famille'),
    national('taille', 'Taille des ménages', nombre(pays.taille, 1), 'personnes par ménage en moyenne', 'foyer famille'),
    national('ville', 'Habitants en ville', partFine(pays.en_ville / pays.habitants), 'de la population', 'urbain urbanisation'),
    national('densite', 'Densité du pays', nombre(pays.densite), 'habitants au km²'),
    ...ages.groupes.map((g): ChiffrePopulation => ({ id: `age-${g.de}`, nom: nomAge(g), valeur: nombre(g.total), detail: `habitants, ${partFine(g.total / pays.habitants)} de la population`, mots: 'âge jeune', lien: '#ages', petit: false, preuve: ages })),
    ...regions.liste.flatMap((r): ChiffrePopulation[] => {
      const commun = { mots: `région ${r.autonome ? 'district' : ''} ${r.chef_lieu}`, lien: `?region=${r.id}#region`, petit: false, preuve: regions };
      const ou = r.autonome ? `District d'${r.nom}`.replace("d'Y", 'de Y') : `Région ${r.nom}`;
      return [
        { id: `region-${r.id}`, nom: ou, valeur: nombre(r.habitants), detail: 'habitants', ...commun },
        { id: `menages-${r.id}`, nom: `Ménages, ${r.nom}`, valeur: nombre(r.taille, 1), detail: 'personnes par ménage en moyenne', ...commun },
        { id: `enfants-${r.id}`, nom: `Moins de 15 ans, ${r.nom}`, valeur: partFine(r.moins_15 / r.habitants), detail: 'des habitants', ...commun },
      ];
    }),
    ...villes.liste.map((v): ChiffrePopulation => ({
      id: `ville-${v.region}-${normaliser(v.nom).replaceAll(' ', '-')}`,
      nom: v.nom,
      valeur: nombre(v.habitants),
      detail: `habitants, avec les villages autour (${noms.get(v.region)!.nom})`,
      mots: 'ville village sous-préfecture',
      lien: `?ville=${encodeURIComponent(v.nom)}#villes`,
      petit: true,
      preuve: villes,
    })),
  ];
}
