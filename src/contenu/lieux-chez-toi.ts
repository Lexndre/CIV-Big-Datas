/**
 * Les lieux de « Chez toi » : les 13 communes d'Abidjan et les 32 autres régions.
 * `cles` : les noms sous lesquels les pages connaissent ce lieu, du plus précis au plus large (région, chef-lieu, marché suivi, district).
 */
export interface LieuChezToi {
  id: string;
  nom: string;
  sorte: 'commune' | 'region';
  /** Le chef-lieu d'une région : on connaît souvent mieux sa ville. */
  ville?: string;
  cles: readonly string[];
}

export const LIEUX_CHEZ_TOI: readonly LieuChezToi[] = [
  { id: 'abobo', nom: 'Abobo', sorte: 'commune', cles: ['abobo', 'abidjan'] },
  { id: 'adjame', nom: 'Adjamé', sorte: 'commune', cles: ['adjame', 'abidjan'] },
  { id: 'anyama', nom: 'Anyama', sorte: 'commune', cles: ['anyama', 'abidjan'] },
  { id: 'attecoube', nom: 'Attécoubé', sorte: 'commune', cles: ['attecoube', 'abidjan'] },
  { id: 'bingerville', nom: 'Bingerville', sorte: 'commune', cles: ['bingerville', 'abidjan'] },
  { id: 'cocody', nom: 'Cocody', sorte: 'commune', cles: ['cocody', 'abidjan'] },
  { id: 'koumassi', nom: 'Koumassi', sorte: 'commune', cles: ['koumassi', 'abidjan'] },
  { id: 'marcory', nom: 'Marcory', sorte: 'commune', cles: ['marcory', 'abidjan'] },
  { id: 'plateau', nom: 'Plateau', sorte: 'commune', cles: ['plateau', 'abidjan'] },
  { id: 'port-bouet', nom: 'Port-Bouët', sorte: 'commune', cles: ['port-bouet', 'abidjan'] },
  { id: 'songon', nom: 'Songon', sorte: 'commune', cles: ['songon', 'abidjan'] },
  { id: 'treichville', nom: 'Treichville', sorte: 'commune', cles: ['treichville', 'abidjan'] },
  { id: 'yopougon', nom: 'Yopougon', sorte: 'commune', cles: ['yopougon', 'abidjan'] },
  { id: 'agneby-tiassa', nom: 'Agnéby-Tiassa', sorte: 'region', ville: 'Agboville', cles: ['agneby-tiassa', 'agboville', 'lagunes'] },
  { id: 'bafing', nom: 'Bafing', sorte: 'region', ville: 'Touba', cles: ['bafing', 'touba', 'woroba'] },
  { id: 'bagoue', nom: 'Bagoué', sorte: 'region', ville: 'Boundiali', cles: ['bagoue', 'boundiali', 'savanes'] },
  { id: 'belier', nom: 'Bélier', sorte: 'region', ville: 'Toumodi', cles: ['belier', 'toumodi', 'lacs'] },
  { id: 'bere', nom: 'Béré', sorte: 'region', ville: 'Mankono', cles: ['bere', 'mankono', 'woroba'] },
  { id: 'bounkani', nom: 'Bounkani', sorte: 'region', ville: 'Bouna', cles: ['bounkani', 'bouna', 'zanzan'] },
  { id: 'cavally', nom: 'Cavally', sorte: 'region', ville: 'Guiglo', cles: ['cavally', 'guiglo', 'montagnes'] },
  { id: 'folon', nom: 'Folon', sorte: 'region', ville: 'Minignan', cles: ['folon', 'minignan', 'denguele'] },
  { id: 'gbeke', nom: 'Gbêkê', sorte: 'region', ville: 'Bouaké', cles: ['gbeke', 'bouake', 'bouake-1', 'vallee-du-bandama'] },
  { id: 'gbokle', nom: 'Gbôklé', sorte: 'region', ville: 'Sassandra', cles: ['gbokle', 'sassandra', 'bas-sassandra'] },
  { id: 'goh', nom: 'Gôh', sorte: 'region', ville: 'Gagnoa', cles: ['goh', 'gagnoa', 'goh-djiboua'] },
  { id: 'gontougo', nom: 'Gontougo', sorte: 'region', ville: 'Bondoukou', cles: ['gontougo', 'bondoukou', 'zanzan'] },
  { id: 'grands-ponts', nom: 'Grands-Ponts', sorte: 'region', ville: 'Dabou', cles: ['grands-ponts', 'dabou', 'lagunes'] },
  { id: 'guemon', nom: 'Guémon', sorte: 'region', ville: 'Duékoué', cles: ['guemon', 'duekoue', 'montagnes'] },
  { id: 'hambol', nom: 'Hambol', sorte: 'region', ville: 'Katiola', cles: ['hambol', 'katiola', 'vallee-du-bandama'] },
  { id: 'haut-sassandra', nom: 'Haut-Sassandra', sorte: 'region', ville: 'Daloa', cles: ['haut-sassandra', 'daloa', 'sassandra-marahoue'] },
  { id: 'iffou', nom: 'Iffou', sorte: 'region', ville: 'Daoukro', cles: ['iffou', 'daoukro', 'lacs'] },
  { id: 'indenie-djuablin', nom: 'Indénié-Djuablin', sorte: 'region', ville: 'Abengourou', cles: ['indenie-djuablin', 'abengourou', 'comoe'] },
  { id: 'kabadougou', nom: 'Kabadougou', sorte: 'region', ville: 'Odienné', cles: ['kabadougou', 'odienne', 'denguele'] },
  { id: 'la-me', nom: 'La Mé', sorte: 'region', ville: 'Adzopé', cles: ['la-me', 'adzope', 'lagunes'] },
  { id: 'loh-djiboua', nom: 'Lôh-Djiboua', sorte: 'region', ville: 'Divo', cles: ['loh-djiboua', 'divo', 'goh-djiboua'] },
  { id: 'marahoue', nom: 'Marahoué', sorte: 'region', ville: 'Bouaflé', cles: ['marahoue', 'bouafle', 'sassandra-marahoue'] },
  { id: 'moronou', nom: 'Moronou', sorte: 'region', ville: 'Bongouanou', cles: ['moronou', 'bongouanou', 'lacs'] },
  { id: 'n-zi', nom: "N'Zi", sorte: 'region', ville: 'Dimbokro', cles: ['n-zi', 'dimbokro', 'lacs'] },
  { id: 'nawa', nom: 'Nawa', sorte: 'region', ville: 'Soubré', cles: ['nawa', 'soubre', 'meagui', 'bas-sassandra'] },
  { id: 'poro', nom: 'Poro', sorte: 'region', ville: 'Korhogo', cles: ['poro', 'korhogo', 'savanes'] },
  { id: 'san-pedro', nom: 'San-Pédro', sorte: 'region', ville: 'San-Pédro', cles: ['san-pedro', 'bas-sassandra'] },
  { id: 'sud-comoe', nom: 'Sud-Comoé', sorte: 'region', ville: 'Aboisso', cles: ['sud-comoe', 'aboisso', 'comoe'] },
  { id: 'tchologo', nom: 'Tchologo', sorte: 'region', ville: 'Ferkessédougou', cles: ['tchologo', 'ferkessedougou', 'ouangolodougou', 'savanes'] },
  { id: 'tonkpi', nom: 'Tonkpi', sorte: 'region', ville: 'Man', cles: ['tonkpi', 'man', 'montagnes'] },
  { id: 'worodougou', nom: 'Worodougou', sorte: 'region', ville: 'Séguéla', cles: ['worodougou', 'seguela', 'woroba'] },
  { id: 'yamoussoukro', nom: 'Yamoussoukro', sorte: 'region', ville: 'Yamoussoukro', cles: ['yamoussoukro'] },
];

export const cheminDuLieu = (l: LieuChezToi): string => (l.sorte === 'commune' ? `/abidjan/${l.id}` : `/carte/${l.id}`);

/** Des pages qui connaissent toutes les communes, ou toutes les régions : elles s'ouvrent sur le lieu choisi. */
export const PAGES_DU_COIN: Record<LieuChezToi['sorte'], readonly (readonly [nom: string, lien: string])[]> = {
  commune: [
    ['Tout à pied', '/quartier#a-pied'],
    ['Les écoles', '/education#region'],
    ["Ce qu'il y a à la maison", '/logement#foyers'],
    ['Les entreprises', '/entreprises#region'],
  ],
  region: [
    ['Les habitants', '/population#region'],
    ['Les écoles', '/education#region'],
    ["Ce qu'il y a à la maison", '/logement#foyers'],
    ['Les entreprises', '/entreprises#region'],
  ],
};
