import { INSECABLE } from '../../contenu/format';
import type { VieCulturelle } from '../../data/types';
import { Bloc3D } from '../../ui/Bloc3D';
import economie from '../Economie/Economie.module.css';
import { Preuve } from '../Preuve';
import { propre } from './propre';

export const Nouchi = ({ nouchi: n }: VieCulturelle) => (
  <Bloc3D id="nouchi" fond="#0f7a4c" encre="#ffffff" flex="1 1 100%" rang={1}>
    <h2>Le nouchi</h2>
    <p>
      Le parler né dans les quartiers d'Abidjan. On en trouve une trace dès {n.trace}. C'était un code entre jeunes, il est aujourd'hui dans les chansons, les publicités et les films.
    </p>
    <dl className={economie.mots}>
      {n.mots.map((m) => (
        <div key={m.nom}>
          <dt>{propre(m.nom)}</dt>
          <dd>{m.sens}</dd>
        </div>
      ))}
    </dl>
    <p>D'où vient le mot nouchi{INSECABLE}? Du dioula ou du soussou, les chercheurs ne sont pas d'accord.</p>
    <Preuve p={n} />
  </Bloc3D>
);
