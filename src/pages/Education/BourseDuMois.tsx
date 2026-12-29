import type { CoutDeLaVie, Education } from '../../data/types';
import { preuveDuCalcul } from '../../domaines/calculs';
import { francs } from '../../domaines/outils';
import { bourseDuMois } from '../../domaines/vies';
import { Bloc3D } from '../../ui/Bloc3D';
import { Faits } from '../Culture/Faits';
import { NotreCalcul } from '../NotreCalcul';

export function BourseDuMois({ cout: { chambre }, universite }: { cout: CoutDeLaVie; universite: Education['universite'] }) {
  return (
    <Bloc3D id="bourse" fond="#1f57a4" encre="#ffffff" flex="1 1 340px" rang={3}>
      <h2>La bourse, par mois</h2>
      <Faits
        lignes={[
          ...universite.niveaux.map((n) => [<>{n.nom}<small>{francs(n.bourse)} par an</small></>, francs(bourseDuMois(n.bourse))] as const),
          [<>Une chambre en cité<small>À deux ou seul, prix de 2013</small></>, `${francs(chambre.double)} ou ${francs(chambre.seule)}`],
        ]}
      />
      <p>Tout le monde n'a pas la bourse. Il existe aussi un secours de {francs(universite.secours)} par an, sur dossier.</p>
      <NotreCalcul p={preuveDuCalcul(universite, chambre)}>La bourse d'un an ÷ 12. Elle est payée tous les trois mois.</NotreCalcul>
    </Bloc3D>
  );
}
