import { useParametre } from '../../app/useParametre';
import type { VieCulturelle as Donnees } from '../../data/types';
import { BASES } from '../../domaines/culture';
import { Bloc3D } from '../../ui/Bloc3D';
import economie from '../Economie/Economie.module.css';
import { Preuve } from '../Preuve';
import { Choix } from './Faits';
import { propre } from './propre';

export function Plats({ plats }: Donnees) {
  const [demande, choisir] = useParametre('base');
  const base = BASES.find((b) => b.id === demande) ?? BASES[0];
  return (
    <Bloc3D id="plats-du-pays" fond="#b8350f" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>À table</h2>
      <Choix nom="Choisis une famille de plats" options={BASES} choisi={base.id} choisir={choisir} />
      <dl className={economie.mots} aria-live="polite">
        {plats.liste
          .filter((p) => p.base === base.id)
          .map((p) => (
            <div key={p.id}>
              <dt>{p.nom}</dt>
              <dd>{propre(p.texte)}</dd>
            </div>
          ))}
      </dl>
      <Preuve p={plats} />
    </Bloc3D>
  );
}
