import { Link } from 'react-router';
import { INSECABLE } from '../../contenu/format';
import type { ViePublique as Donnees } from '../../data/types';
import { nombre } from '../../domaines/outils';
import { Bloc3D } from '../../ui/Bloc3D';
import { Faits } from '../Culture/Faits';
import marche from '../Marche/Marche.module.css';
import { Parts } from '../Parts';
import { Preuve } from '../Preuve';
import telephone from '../Telephone/Telephone.module.css';

export const Naissances = ({ naissances }: Donnees) => (
  <Bloc3D id="naissances" fond="#8f2a4a" encre="#ffffff" flex="1 1 100%" rang={0}>
    <h2>Avoir un acte de naissance</h2>
    <p className={marche.resume}>Sur 100 enfants de moins de 5 ans, combien sont déclarés</p>
    <Parts titre="Enfants déclarés, sur 100" lignes={naissances.annees.map((a) => ({ nom: String(a.annee), part: a.part }))} max={100} ecrire={(n) => nombre(n)} />
    <Faits
      lignes={[
        ['En ville, en 2016', nombre(naissances.ville)],
        ['Au village, en 2016', nombre(naissances.village)],
      ]}
    />
    <p>
      <Link className={telephone.lien} to="#acte-declarer">
        Quels papiers faut-il{INSECABLE}?
      </Link>
    </p>
    <Preuve p={naissances} />
  </Bloc3D>
);
