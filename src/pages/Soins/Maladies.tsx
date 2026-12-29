import { use } from 'react';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { SeSoigner } from '../../data/types';
import { entre } from '../../domaines/famille';
import { francs } from '../../domaines/outils';
import { ouvrirSerie, SERIES } from '../../domaines/fiches';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Faits } from '../Culture/Faits';
import famille from '../Famille/Famille.module.css';
import { PageSujet, Rangee } from '../PageSujet';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { sourcesDesMaladies } from '../sources';
import { PaluEnfants, PaluPays, Vaccins } from './Prevention';

const SERIE = SERIES.find((s) => s.id === 'maladies')!;

let lecture: Promise<SeSoigner> | null = null;

const lire = () => (lecture ??= charger('se-soigner'));

const Palu = ({ s: { palu } }: { s: SeSoigner }) => (
  <Bloc3D id="palu" fond="#b8350f" encre="#ffffff" flex="1 0 auto" rang={1}>
    <h2>Un palu soigné</h2>
    <div className={population.total}>
      <GrosChiffre taille={44}>{entre(palu.episode)}</GrosChiffre>
      <p className={prix.periode}>par palu, selon des femmes enceintes et des parents.</p>
    </div>
    <Faits
      lignes={[
        ['Une femme enceinte arrête de travailler', `${palu.jours.femmes} jours`],
        ['Un parent, quand son enfant est malade', `${palu.jours.enfants} jours`],
        ["Le transport jusqu'au centre", `${francs(palu.transport.femmes)} à ${francs(palu.transport.enfants)}`],
      ]}
    />
    <p>Le test et le traitement sont pourtant gratuits pour les femmes enceintes et les enfants de moins de 5 ans.</p>
    <Preuve p={palu} />
  </Bloc3D>
);

const Tests = ({ s: { tests } }: { s: SeSoigner }) => (
  <Bloc3D id="tests" fond="#f5b32a" encre="#2b1a2e" flex="1 0 auto" rang={2}>
    <h2>Un test à la pharmacie</h2>
    <Faits lignes={tests.liste.map((t) => [`${t.nom}, ${t.minutes}${INSECABLE}min`, entre(t.prix)] as const)} />
    <p>Un test dit si quelque chose ne va pas. Il ne remplace pas le docteur.</p>
    <Preuve p={tests} />
  </Bloc3D>
);

export default function Maladies() {
  const s = use(lire());
  const fiches = use(ouvrirSerie(SERIE));
  return (
    <PageSujet
      id="maladies"
      titre={`C'est quelle maladie${INSECABLE}?`}
      phrase={"Les signes, comment l'éviter, quand aller vite à l'hôpital. Et ce que coûte un palu."}
      sommaire={[
        ['fiches', 'Maladie par maladie'],
        ['palu', 'Le palu'],
        ['tests', 'Les tests'],
        ['palu-enfants', 'Les enfants'],
        ['vaccins', 'Les vaccins'],
      ]}
      voisines={['soins', 'pharmacies', 'sante']}
      methode={
        <>
          <p>
            <b>Le palu</b>{INSECABLE}: des groupes de discussion dans {s.palu.regions} régions, le Bafing, le Cavally et le Moronou. Ce sont des montants racontés, pas des factures.
          </p>
          <p>
            <b>Le palu des enfants et les vaccins</b>{INSECABLE}: l'enquête santé de 2021, district par district. Les vaccins de base protègent contre la tuberculose, la polio, la rougeole et trois autres maladies. «{INSECABLE}Tous les vaccins prévus{INSECABLE}» en compte davantage. Dans un petit district, peu d'enfants ont été vus{INSECABLE}: prends-le comme un ordre de grandeur.
          </p>
        </>
      }
      fiches={[SERIE, fiches]}
      sources={sourcesDesMaladies(s)}
    >
      <Rangee>
        <PaluEnfants s={s} />
        <div className={famille.pile}>
          <Palu s={s} />
          <Tests s={s} />
          <PaluPays s={s} />
        </div>
      </Rangee>
      <Rangee>
        <Vaccins s={s} />
      </Rangee>
    </PageSujet>
  );
}
