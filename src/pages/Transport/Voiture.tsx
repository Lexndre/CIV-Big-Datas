import { use } from 'react';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { Transport } from '../../data/types';
import { francs } from '../../domaines/outils';
import { Bloc3D } from '../../ui/Bloc3D';
import { PageSujet, Rangee } from '../PageSujet';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { sourcesDeLaVoiture } from '../sources';
import styles from './Transport.module.css';

let lecture: Promise<Transport> | null = null;
const lire = () => (lecture ??= charger('transport'));

function Peages({ peages }: Pick<Transport, 'peages'>) {
  const nord = peages.routes[0]!;
  return (
    <Bloc3D id="peages" fond="#8a4f00" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Péages</h2>
      <p className={prix.periode}>
        Pour une voiture, à chaque poste. Sur l'autoroute du Nord, tu passes {nord.postes.length} postes jusqu'à Bouaké{INSECABLE}: {francs(nord.postes.length * nord.montant)} l'aller.
      </p>
      <ul className={styles.routes}>
        {peages.routes.map((r) => (
          <li key={r.id}>
            <span>
              <b>{r.nom}</b>
              <small>{r.postes.join(', ')}</small>
            </span>
            <strong>{francs(r.montant)}</strong>
          </li>
        ))}
      </ul>
      <Preuve p={peages} />
    </Bloc3D>
  );
}

export default function Voiture() {
  const { peages } = use(lire());
  return (
    <PageSujet
      id="voiture"
      titre={`Combien coûte une voiture ou une moto${INSECABLE}?`}
      phrase="Le permis, l'achat, les papiers, les péages, et l'état des routes."
      sommaire={[
        ['peages', 'Les péages'],
        ['permis', 'Le permis'],
        ['points', 'Les points'],
        ['achat', 'Acheter'],
        ['par-mois', 'Chaque mois'],
        ['moto', 'La moto'],
      ]}
      voisines={['lignes', 'transport', 'demarches']}
      methode={
        <p>
          <b>Péages</b>{INSECABLE}: les prix viennent des annonces du ministère, reprises par la presse. Celui du 3e pont date de son ouverture. Les camions et les cars paient plus cher.
        </p>
      }
      sources={sourcesDeLaVoiture(peages)}
    >
      <Rangee>
        <Peages peages={peages} />
      </Rangee>
    </PageSujet>
  );
}
