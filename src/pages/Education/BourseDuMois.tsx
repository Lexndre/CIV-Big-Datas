import type { CoutDeLaVie } from '../../data/types';
import { preuveDuCalcul } from '../../domaines/calculs';
import { francs } from '../../domaines/outils';
import { bourseDuMois } from '../../domaines/vies';
import { Bloc3D } from '../../ui/Bloc3D';
import { Faits } from '../Culture/Faits';
import { NotreCalcul } from '../NotreCalcul';

export function BourseDuMois({ cout }: { cout: CoutDeLaVie }) {
  const { etudes, chambre } = cout;
  return (
    <Bloc3D id="bourse" fond="#1f57a4" encre="#ffffff" flex="1 1 340px" rang={3}>
      <h2>La bourse, par mois</h2>
      <Faits
        lignes={[
          ...etudes.bourses.map((b) => [<>{b.nom}<small>{francs(b.par_an)} par an</small></>, francs(bourseDuMois(b.par_an))] as const),
          [<>Une chambre en cité<small>À deux ou seul, prix de 2013</small></>, `${francs(chambre.double)} ou ${francs(chambre.seule)}`],
        ]}
      />
      <p>Tout le monde n'a pas la bourse. Il existe aussi un secours de {francs(etudes.secours)} par an, sur dossier.</p>
      <NotreCalcul p={preuveDuCalcul(etudes, chambre)}>La bourse d'un an ÷ 12. Elle est payée tous les trois mois.</NotreCalcul>
    </Bloc3D>
  );
}
