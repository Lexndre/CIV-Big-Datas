import { describe, expect, it } from 'vitest';
import { chezToiDans, nomChezToi } from '../../src/app/useChezToi';
import { LIEUX_CHEZ_TOI } from '../../src/contenu/lieux-chez-toi';
import { charger } from '../../src/data/chargement';

const lieu = (id: string) => LIEUX_CHEZ_TOI.find((l) => l.id === id)!;

describe('chez toi', () => {
  it('propose toutes les régions et toutes les communes', async () => {
    const [{ regions }, { communes }] = await Promise.all([charger('population'), charger('a-pied')]);
    expect(LIEUX_CHEZ_TOI.filter((l) => l.sorte === 'region').map((l) => l.id).toSorted()).toEqual(regions.liste.map((r) => r.id).filter((id) => id !== 'abidjan').toSorted());
    expect(LIEUX_CHEZ_TOI.filter((l) => l.sorte === 'commune').map((l) => l.nom).toSorted()).toEqual(communes.map((c) => c.nom).toSorted());
  });

  it('tient ses promesses : les pages proposées connaissent tous les lieux', async () => {
    const [ecoles, travail, logement, aPied] = await Promise.all([charger('ecoles'), charger('travail'), charger('logement'), charger('a-pied')]);
    for (const l of LIEUX_CHEZ_TOI) {
      for (const liste of [ecoles.regions.liste, travail.entreprises.regions, logement.foyers.lieux] as { id: string; nom: string }[][]) expect(chezToiDans(l, liste), l.nom).toBeDefined();
      if (l.sorte === 'commune') expect(chezToiDans(l, aPied.communes)?.nom).toBe(l.nom);
    }
  });

  it('prend le nom le plus précis, et rien si la page ne connaît pas le lieu', () => {
    const liste = [{ nom: 'Abidjan' }, { nom: 'Cocody' }];
    expect(chezToiDans(lieu('cocody'), liste)?.nom).toBe('Cocody');
    expect(chezToiDans(lieu('songon'), liste)?.nom).toBe('Abidjan');
    expect(chezToiDans(lieu('poro'), liste)).toBeUndefined();
    expect(chezToiDans(null, liste)).toBeUndefined();
    expect(nomChezToi(lieu('gbeke'), ['Bouaké'])).toBe('Bouaké');
  });
});
