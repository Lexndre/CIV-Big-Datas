import type { PrixOfficiels } from '../../data/types';
import { francs } from '../../domaines/outils';
import { Bloc3D } from '../../ui/Bloc3D';
import { Preuve } from '../Preuve';
import { Periode } from './Periode';
import styles from './Prix.module.css';

/** Le montant de la loi, et celui d'avant. */
export const Montant = ({ smig }: Pick<PrixOfficiels, 'smig'>) => (
  <Bloc3D id="montant" fond="#0f7a4c" encre="#ffffff" flex="1 1 250px" rang={2}>
    <h2>Le SMIG aujourd'hui</h2>
    <Periode p={smig} />
    <p className={styles.salaire}>
      <strong>{francs(smig.montant)}</strong> par mois
    </p>
    <p>
      C'est le salaire minimum. Avant, il était de {francs(smig.avant)}. Dans certains métiers, une convention collective donne plus.
    </p>
    <Preuve p={smig} />
  </Bloc3D>
);
