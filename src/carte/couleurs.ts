/** Une couleur franche par commune : deux voisines ne se ressemblent jamais. */
const COULEURS: Record<string, string> = {
  Abobo: '#f79f5e',
  Adjamé: '#f5d34f',
  Anyama: '#b9d56b',
  Attécoubé: '#a68cd8',
  Bingerville: '#ee8dbb',
  Cocody: '#63c0a8',
  Koumassi: '#e8806d',
  Marcory: '#f0bd4a',
  Plateau: '#d9666f',
  'Port-Bouët': '#c3a5e3',
  Songon: '#cfa078',
  Treichville: '#93c44f',
  Yopougon: '#84a7e6',
};

const canaux = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const eclaircir = (hex: string, part: number) =>
  `#${canaux(hex)
    .map((c) => Math.round(c + (255 - c) * part).toString(16).padStart(2, '0'))
    .join('')}`;

/** Quatre nuances de la même couleur séparent les quartiers voisins. */
export const NUANCES = [0, 0.2, 0.38, 0.52] as const;
const FOND = 0.72;

export const couleur = (commune: string): string => COULEURS[commune] ?? '#cfa078';
/** La commune là où aucun quartier n'est placé. */
export const couleurFond = (commune: string): string => eclaircir(couleur(commune), FOND);
export const couleurQuartier = (commune: string, nuance: number): string => eclaircir(couleur(commune), NUANCES[nuance] ?? 0);
