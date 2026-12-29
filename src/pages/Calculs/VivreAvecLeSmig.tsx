import { use } from 'react';
import { useSearchParams } from 'react-router';
import { ouvrirPays, type Pays } from '../../carte/pays';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { Population, PrixOfficiels } from '../../data/types';
import { francs } from '../../domaines/outils';
import type { BasesDuTemps } from '../../domaines/temps';
import { PageSujet, Rangee } from '../PageSujet';
import { Montant } from '../Prix/Montant';
import { sourcesDuSmig } from '../sources';
import { Smig } from './Smig';
import { Temps } from './Temps';
import { Villes } from './Villes';

type Tout = BasesDuTemps & { smig: PrixOfficiels['smig']; population: Population; pays: Pays };

let lecture: Promise<Tout> | null = null;
const lire = () => (lecture ??= Promise.all([charger('prix-officiels'), charger('budget-du-mois'), charger('prix-marche'), charger('transport'), charger('logement'), charger('demarches'), charger('population'), ouvrirPays()]).then(([tarifs, budget, m, transport, logement, demarches, population, pays]) => ({ smig: tarifs.smig, prix: tarifs, budget, marche: m, transport, logement, demarches, population, pays })));

export default function VivreAvecLeSmig() {
  const bases = use(lire());
  const [params] = useSearchParams();
  const ville = params.get('ville');
  return (
    <PageSujet
      id="smig"
      titre={`Vivre avec le SMIG, c'est possible${INSECABLE}?`}
      phrase={"Ce qui reste à la fin du mois, ce que valent tes heures, et ce que ça change d'une ville à l'autre."}
      sommaire={[
        ['mois', 'La fin du mois'],
        ['paie', 'La paie'],
        ['marmite', 'La marmite'],
        ['temps', 'En heures de travail'],
        ['villes', 'Dans ta ville'],
        ['montant', 'Le montant'],
      ]}
      voisines={['cout-de-la-vie', 'travail', 'logement']}
      methode={
        <>
          <p>
            <b>Le SMIG</b>{INSECABLE}: il vient du décret de décembre 2022. Le minimum des travailleurs agricoles, le SMAG, est à part{INSECABLE}: nous n'avons trouvé aucun montant sûr.
          </p>
          <p>
            <b>La paie au SMIG</b>{INSECABLE}: la retraite et la CMU sont retenues, l'impôt ne commence qu'au-dessus de {francs(bases.budget.paie.sans_impot)}. La prime de transport d'Abidjan vient de la presse, qui cite un syndicat et des employeurs{INSECABLE}: nous n'avons pas trouvé le texte officiel. Ailleurs, elle est plus basse.
          </p>
          <p>
            <b>La marmite</b>{INSECABLE}: les quantités viennent des bilans de la FAO, bébés et villages compris, arrondies pour un mois. Le riz y est compté avec son enveloppe{INSECABLE}: nous gardons les deux tiers. L'igname n'a pas de prix dans notre bulletin, donc elle prend celui de la banane plantain, et la viande celui du bœuf. Pain, huile et oignon sont nos exemples.
          </p>
          <p>
            <b>Les charges</b>{INSECABLE}: le tarif social du courant jusqu'à 100{INSECABLE}kWh par mois, le prix de l'eau sans assainissement, la bouteille de gaz de 6{INSECABLE}kg et le ticket de bus ordinaire. Les loyers viennent d'annonces, pas de relevés. Le premier mois coûte bien plus, avec l'avance et la caution.
          </p>
          <p>
            <b>Les heures de travail</b>{INSECABLE}: aucun texte ne fixe un SMIG de l'heure. Nous partons des {bases.budget.duree.semaine} heures par semaine de la loi, pendant 52 semaines, partagées en 12 mois. Un jour compte {bases.budget.duree.jour} heures. Un gardien ou un employé de maison peut faire {bases.budget.duree.garde} heures pour la même paie. Un mois veut dire un mois de salaire entier.
          </p>
          <p>
            <b>Les prix de 2013</b>{INSECABLE}: ils viennent d'un relevé de presse à Abidjan en décembre 2013 et de textes officiels. Les marques et les variétés ne sont pas toujours les mêmes qu'aujourd'hui, surtout pour le riz et la tomate. L'huile d'aujourd'hui est au prix maximum, ramené au litre.
          </p>
          <p>
            <b>Les terrains</b>{INSECABLE}: le prix le plus bas des annonces, sans les frais ni les papiers. «{INSECABLE}Au plus{INSECABLE}» veut dire que nous n'avons trouvé que le prix le plus haut.
          </p>
          <p>
            <b>Ville par ville</b>{INSECABLE}: les mêmes quantités partout, avec les prix d'une seule semaine et d'une seule ville par région. Un marché mal fourni cette semaine-là suffit à faire bouger le total, comme le manioc à Bouaké. On ne mange pas non plus la même chose partout{INSECABLE}: ce calcul compare des prix, pas des habitudes. Nous prenons le riz le moins cher du marché. Le pain et l'huile sont comptés au même prix partout.
          </p>
        </>
      }
      sources={sourcesDuSmig(bases)}
    >
      <Smig {...bases} />
      <Temps {...bases} />
      <Villes key={`ville-${ville}`} {...bases} depart={ville} />
      <Rangee>
        <Montant {...bases} />
      </Rangee>
    </PageSujet>
  );
}
