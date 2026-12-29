import { use } from 'react';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { Lignes as Donnees, Transport } from '../../data/types';
import { PageSujet, Rangee } from '../PageSujet';
import { sourcesDesLignes } from '../sources';
import { ChercherLigne } from './ChercherLigne';
import { Cars, NumerosDeBus } from './Collectifs';

let lecture: Promise<[Donnees, Transport]> | null = null;
const lire = () => (lecture ??= Promise.all([charger('lignes'), charger('transport')]));

export default function Lignes() {
  const [fichier, transport] = use(lire());
  return (
    <PageSujet
      id="lignes"
      titre={`Quelle ligne, et de quelle gare${INSECABLE}?`}
      phrase="Les bus, les gbakas et les wôrô-wôrô d'Abidjan, les cars, le train, et ce qui se construit."
      sommaire={[
        ['chercher', 'Chercher ma ligne'],
        ['numeros-bus', 'Prix par numéro'],
        ['cars', 'Les cars'],
        ['bientot', 'Le métro et le BRT'],
        ['transportes', 'Combien de monde'],
      ]}
      voisines={['transport', 'temps-de-trajet', 'voiture']}
      methode={
        <>
          <p>
            <b>Prix par numéro de bus</b>{INSECABLE}: une personne qui prend ces lignes nous les a donnés en décembre 2026. C'est une seule source. Ils collent avec les tickets à 200, 300 et 500{INSECABLE}F de la SOTRA.
          </p>
          <p>
            <b>Cars</b>{INSECABLE}: nous lisons les billets en vente sur Yango Bus et les tarifs de la gare SBTA de Bouaké. D'autres compagnies existent. Pour San-Pédro et Man, nous donnons le plus bas et le plus haut trouvés sur deux sites de voyage. La durée est celle annoncée, souvent plus longue en vrai.
          </p>
        </>
      }
      sources={sourcesDesLignes(fichier, transport)}
    >
      <Rangee>
        <ChercherLigne fichier={fichier} numeros={transport.lignes_bus} />
      </Rangee>
      <Rangee>
        <NumerosDeBus numeros={transport.lignes_bus} />
        <Cars cars={transport.cars} cars_bouake={transport.cars_bouake} cars_estimes={transport.cars_estimes} />
      </Rangee>
    </PageSujet>
  );
}
