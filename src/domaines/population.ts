/** Le recensement : une liste à plat pour la recherche et le catalogue, et de quoi le lire par âge, par région et par ville. */
import { INSECABLE } from '../contenu/format';
import type { AnneePopulation, GroupeAge, Population, PreuvePrix, RegionPeuplee } from '../data/types';
import type { Donnee } from './catalogue';
import { nombre, somme } from './outils';
import { normaliser } from './recherche';

export const partFine = (part: number): string => `${nombre(part * 100, 1)}${INSECABLE}%`;

export const nomAge = ({ de, a }: Pick<GroupeAge, 'de' | 'a'>): string => (a === null ? `${de}${INSECABLE}ans et plus` : `${de} à ${a}${INSECABLE}ans`);

/** Les habitants dont l'âge va de `de` à `a` compris. Les bornes suivent les groupes de cinq ans. */
export const entre = (groupes: readonly GroupeAge[], de: number, a = Infinity): number =>
  groupes.filter((g) => g.de >= de && (g.a ?? Infinity) <= a).reduce((t, g) => t + g.total, 0);

export const groupeDe = (groupes: readonly GroupeAge[], age: number): GroupeAge => groupes.findLast((g) => g.de <= age)!;

export const auKilometre = (r: RegionPeuplee): number => r.habitants / r.superficie;

/** Bébés nés dans l'année, à la centaine près : ce n'est qu'une estimation. */
export const bebes = (a: AnneePopulation): number => Math.round((a.habitants * a.natalite) / 1e5) * 100;

/** 4 → « 4,0 » : dans une colonne, toutes les valeurs gardent leur décimale. */
export const dixieme = (n: number): string => n.toFixed(1).replace('.', ',');

/** 4,38 → « 4,4 fois » */
export const fois = (n: number): string => `${nombre(n, 1)}${INSECABLE}fois`;

/** Les villes dont le nom contient la demande, de la plus peuplée à la moins peuplée. */
export function trouverVilles(villes: Population['villes']['liste'], demande: string) {
  const cherche = normaliser(demande);
  if (!cherche) return villes;
  const trouvees = villes.filter((v) => normaliser(v.nom).includes(cherche));
  // « Man » : la ville qui porte exactement ce nom passe avant Mankono.
  return [...trouvees.filter((v) => normaliser(v.nom) === cherche), ...trouvees.filter((v) => normaliser(v.nom) !== cherche)];
}

/** « 1998-03-04 » → 3, pour mercredi. null tant que la date n'est pas complète. */
export function jourDeNaissance(date: string): number | null {
  const [annee, mois, jour] = date.split('-').map(Number);
  if (!annee || annee < 1900 || !mois || !jour) return null;
  return new Date(Date.UTC(annee, mois - 1, jour)).getUTCDay();
}

export interface ChiffrePopulation {
  id: string;
  nom: string;
  valeur: string;
  detail: string;
  mots: string;
  /** L'endroit de la page qui le montre. */
  lien: string;
  sorte: Donnee['sorte'];
  /** L'année du chiffre, si ce n'est pas celle de la preuve. */
  date?: string;
  preuve: PreuvePrix;
}

export function listePopulation({ pays, ages, regions, villes, croissance, reperes, annees, villes_seules, langues, prenoms, peuples, religions, nationalites }: Population): ChiffrePopulation[] {
  const religieux = somme(religions.liste, (r) => r.valeurs.at(-1));
  const national = (id: string, nom: string, valeur: string, detail: string, mots = ''): ChiffrePopulation => ({ id: `pays-${id}`, nom, valeur, detail, mots, lien: '#pays', sorte: 'Chiffre clé', preuve: pays });
  const de2024 = annees.liste.at(-1)!;
  const parAn = (a: AnneePopulation): ChiffrePopulation[] => {
    const commun = { lien: '#annee', sorte: a === de2024 ? ('Chiffre clé' as const) : ('Point de graphique' as const), date: String(a.annee), preuve: annees };
    return [
      { id: `vie-${a.annee}`, nom: `Espérance de vie en ${a.annee}`, valeur: `${nombre(a.vie, 1)}${INSECABLE}ans`, detail: "à la naissance, en Côte d'Ivoire", mots: 'mourir vivre âge', ...commun },
      { id: `enfants-par-femme-${a.annee}`, nom: `Enfants par femme en ${a.annee}`, valeur: nombre(a.enfants, 1), detail: 'en moyenne', mots: 'fécondité bébé naissance natalité', ...commun },
      { id: `naissances-${a.annee}`, nom: `Naissances en ${a.annee}`, valeur: `environ ${nombre(bebes(a))}`, detail: 'habitants × taux de natalité', mots: 'bébé natalité né', ...commun, sorte: 'Notre calcul' },
      { id: `avant-5-ans-${a.annee}`, nom: `Enfants morts avant 5 ans en ${a.annee}`, valeur: nombre(a.avant_5_ans), detail: `pour 1${INSECABLE}000 naissances`, mots: 'mortalité infantile décès bébé', ...commun },
    ];
  };
  const noms = new Map(regions.liste.map((r) => [r.id, r]));
  return [
    national('habitants', "Côte d'Ivoire", nombre(pays.habitants), 'habitants', 'pays total'),
    national('hommes', 'Hommes', nombre(pays.hommes), "en Côte d'Ivoire", 'sexe homme garçon'),
    national('femmes', 'Femmes', nombre(pays.femmes), "en Côte d'Ivoire", 'sexe femme fille'),
    national('menages', 'Ménages', nombre(pays.menages), "en Côte d'Ivoire", 'foyer famille'),
    national('taille', 'Taille des ménages', nombre(pays.taille, 1), 'personnes par ménage en moyenne', 'foyer famille'),
    national('ville', 'Habitants en ville', partFine(pays.en_ville / pays.habitants), 'de la population', 'urbain urbanisation'),
    national('densite', 'Densité du pays', nombre(pays.densite), 'habitants au km²'),
    ...ages.groupes.map((g): ChiffrePopulation => ({ id: `age-${g.de}`, nom: nomAge(g), valeur: nombre(g.total), detail: `habitants, ${partFine(g.total / pays.habitants)} de la population`, mots: 'âge jeune', lien: '#ages', sorte: 'Chiffre clé', preuve: ages })),
    ...regions.liste.flatMap((r): ChiffrePopulation[] => {
      const commun = { mots: `région ${r.autonome ? 'district' : ''} ${r.chef_lieu}`, lien: `?region=${r.id}#region`, sorte: 'Chiffre clé' as const, preuve: regions };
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
      sorte: 'Petite donnée',
      preuve: villes,
    })),
    ...parAn(de2024),
    ...croissance.projections.map((p): ChiffrePopulation => ({ id: `projection-${p.annee}`, nom: `Côte d'Ivoire en ${p.annee}`, valeur: nombre(p.habitants), detail: 'habitants, projection moyenne', mots: 'futur avenir croissance', lien: '#croissance', sorte: 'Estimation', preuve: croissance })),
    ...croissance.recensements.slice(0, -1).map((r): ChiffrePopulation => ({ id: `recensement-${r.annee}`, nom: `Côte d'Ivoire en ${r.annee}`, valeur: nombre(r.habitants), detail: 'habitants au recensement', mots: 'croissance', lien: '#croissance', sorte: 'Chiffre clé', date: String(r.annee), preuve: croissance })),
    ...reperes.indicateurs.flatMap((r) => r.valeurs.map((v, i): ChiffrePopulation => ({ id: `repere-${r.id}-${reperes.annees[i]}`, nom: `${r.nom}, recensement de ${reperes.annees[i]}`, valeur: nombre(v, 1), detail: r.unite, mots: 'natalité mortalité fécondité marier', lien: '#reperes', sorte: 'Chiffre clé', date: String(reperes.annees[i]), preuve: reperes }))),
    ...langues.liste.map((l): ChiffrePopulation => ({ id: `langue-${normaliser(l.nom)}`, nom: `${l.nom}, langue de la maison`, valeur: `${nombre(l.ensemble, 1)}${INSECABLE}%`, detail: `des adultes la parlent le plus chez eux, selon une enquête auprès de ${nombre(langues.personnes)} personnes`, mots: `langues parler ${l.mots}`, lien: '#langues', sorte: 'Estimation', preuve: langues })),
    ...peuples.liste.map((p): ChiffrePopulation => ({ id: `peuple-${p.id}`, nom: p.nom, valeur: nombre(p.en_2021), detail: `Ivoiriens de ce groupe (${p.exemples.join(', ')}…)`, mots: 'peuples ethnie groupe', lien: '#peuples', sorte: 'Chiffre clé', preuve: peuples })),
    ...religions.liste.map((r): ChiffrePopulation => ({ id: `religion-${r.id}`, nom: r.nom, valeur: partFine(r.valeurs.at(-1)! / religieux), detail: `des habitants, soit ${nombre(r.valeurs.at(-1)!)} personnes`, mots: `religion ${r.mots}`, lien: '#religions', sorte: 'Chiffre clé', preuve: religions })),
    { id: 'nationalites', nom: "Habitants d'une autre nationalité", valeur: nombre(nationalites.total), detail: `${partFine(nationalites.total / pays.habitants)} de la population`, mots: 'étrangers non ivoiriens immigration', lien: '#nationalites', sorte: 'Chiffre clé', preuve: nationalites },
    ...nationalites.liste.map((n): ChiffrePopulation => ({ id: `nationalite-${normaliser(n.nom).replaceAll(' ', '-')}`, nom: `Nationalité, ${n.nom}`, valeur: nombre(n.en_2021), detail: "habitants de la Côte d'Ivoire", mots: 'étrangers', lien: '#nationalites', sorte: 'Chiffre clé', preuve: nationalites })),
    ...prenoms.jours.map((j): ChiffrePopulation => ({ id: `prenom-${j.jour}`, nom: `Prénoms baoulé du ${j.jour}`, valeur: `${j.garcon}, ${j.fille}`, detail: 'pour un garçon, pour une fille', mots: 'prénom naissance jour', lien: '#prenoms', sorte: 'Petite donnée', preuve: prenoms })),
    ...villes_seules.liste.map((v, i): ChiffrePopulation => ({ id: `ville-seule-${i}`, nom: `${v.nom} en 2014, sans les villages`, valeur: nombre(v.en_2014), detail: v.en_1975 ? `habitants, contre ${nombre(v.en_1975)} en 1975` : 'habitants', mots: 'ville croissance', lien: '#croissance-villes', sorte: 'Petite donnée', preuve: villes_seules })),
    ...annees.liste.slice(0, -1).reverse().flatMap(parAn),
  ];
}
