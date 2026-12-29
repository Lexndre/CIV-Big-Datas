import type { NosTrajets, Releves, TempsDeTrajet } from '../../data/types';

export interface BasesDuTrajet {
  temps: TempsDeTrajet;
  nos: NosTrajets;
  regles: Releves['regles'];
}
