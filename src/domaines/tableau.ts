import { INSECABLE, formater } from '../contenu/format';
import { nombre, pourcent, somme } from './outils';
import type { Forme } from './types';

export interface Classe {
  nom: string;
  nombre: number;
}

/** Range des valeurs dans des classes de même largeur : 1-10, 11-20… */
export function classes(valeurs: readonly number[], pas: number): Classe[] {
  const rang = (v: number) => Math.max(0, Math.ceil(v / pas) - 1);
  const total = Math.max(-1, ...valeurs.map(rang)) + 1;
  return Array.from({ length: total }, (_, i) => ({
    nom: `${i * pas + 1}-${(i + 1) * pas}`,
    nombre: valeurs.filter((v) => rang(v) === i).length,
  }));
}

export interface Tableau {
  entetes: readonly string[];
  lignes: readonly (readonly string[])[];
}

/** La même information que le graphique, en lignes et colonnes. */
export function tableau(forme: Forme): Tableau {
  switch (forme.type) {
    case 'barres': {
      const { legende } = forme;
      return legende
        ? {
            entetes: ['Nom', ...legende.map((l) => l.nom), 'Total'],
            lignes: forme.lignes.map((l) => [l.nom, ...l.parts.map((p) => nombre(p.valeur)), l.libelle]),
          }
        : { entetes: ['Nom', 'Valeur'], lignes: forme.lignes.map((l) => [l.nom, l.libelle]) };
    }
    case 'camembert':
      return {
        entetes: ['Cercle', 'Part', 'Nombre', 'Pourcentage'],
        lignes: forme.cercles.flatMap((c) => {
          const total = somme(c.parts, (p) => p.valeur);
          return c.parts.map((p) => [c.titre, p.nom, nombre(p.valeur), pourcent(p.valeur / total)]);
        }),
      };
    case 'histogramme':
      return {
        entetes: [forme.axe, `Nombre de ${forme.quoi}`],
        lignes: classes(forme.valeurs, forme.pas).map((c) => [`${c.nom} ${forme.unite}`, nombre(c.nombre)]),
      };
    case 'colonnes':
      return {
        entetes: ['Année', 'Valeur'],
        lignes: forme.points.map((p) => [p.nom, avecUnite(p.valeur, forme.unite)]),
      };
  }
}

export const avecUnite = (n: number | null, unite?: string): string => (n === null || !unite ? formater(n) : `${formater(n)}${INSECABLE}${unite}`);
