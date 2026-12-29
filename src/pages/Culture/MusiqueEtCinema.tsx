import { use } from 'react';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { VieCulturelle, VieCulturelle as Donnees } from '../../data/types';
import { enPart, francs, nombre } from '../../domaines/outils';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { PageSujet, Rangee } from '../PageSujet';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { sourcesDeLaMusique } from '../sources';
import { Faits } from './Faits';
import { SectionMusique } from './Musique';

let lecture: Promise<Donnees> | null = null;

const lire = () => (lecture ??= charger('culture'));

const Cinema = ({ cinema: c }: VieCulturelle) => (
  <Bloc3D id="cinema" fond="#2b1a2e" encre="#ffffff" flex="1.2 1 420px" rang={0}>
    <h2>Au cinéma</h2>
    <div className={population.total}>
      <GrosChiffre taille={56}>{nombre(c.entrees)}</GrosChiffre>
      <p className={prix.periode}>places vendues en {c.debut}, dans {c.salles} salles.</p>
    </div>
    <Parts titre="D'où viennent les films vus" lignes={c.origines} max={100} ecrire={enPart} />
    <h3>Ce qu'on préfère voir</h3>
    <Parts titre="Les genres de films vus" lignes={c.genres} max={100} ecrire={enPart} />
    <Faits
      lignes={[
        ['Le billet, en moyenne', `${francs(c.billet)}, contre ${francs(c.billet_avant)} un an avant`],
        ['Films passés en salle', `${c.films}, dont ${c.ivoiriens} ivoiriens`],
        ['Argent récolté', `presque ${nombre(c.recettes, 1)} milliard F`],
      ]}
    />
    <Preuve p={c} />
  </Bloc3D>
);

export default function MusiqueEtCinema() {
  const culture = use(lire());
  return (
    <PageSujet
      id="musique"
      titre={`Qui fait danser le pays${INSECABLE}?`}
      phrase={"Les genres, les artistes, les concerts, les festivals, et ce qu'on va voir au cinéma."}
      sommaire={[
        ['musiques', 'Les genres'],
        ['concerts', 'Les concerts'],
        ['festivals', 'Les festivals'],
        ['primud', 'Le PRIMUD'],
        ['maisons', 'Les maisons'],
        ['cinema', 'Le cinéma'],
      ]}
      voisines={['traditions', 'sport', 'telephone']}
      methode={
        <>
          <p>
            <b>Les noms de personnes</b>{INSECABLE}: les artistes, avec leur nom de scène et leurs œuvres. Rien de leur vie privée.
          </p>
          <p>
            <b>La musique</b>{INSECABLE}: la liste n'est pas un classement, et il manque du monde. Personne ne compte officiellement le public des concerts{INSECABLE}: ces chiffres viennent de la presse, d'une estimation ou des artistes eux-mêmes. Notés D. Les auditeurs de Spotify ne disent rien de la radio, des maquis ni des clés USB.
          </p>
          <p>
            <b>Le cinéma</b>{INSECABLE}: le bilan de l'office national du cinéma pour {culture.cinema.debut}, repris par un site spécialisé. Les genres ne font pas cent, car il ne donne que les quatre premiers.
          </p>
          <p>
            <b>Ce qui manque</b>{INSECABLE}: les livres, le théâtre et les tournages. Tu as un document{INSECABLE}? Dis-le-nous.
          </p>
        </>
      }
      sources={sourcesDeLaMusique(culture)}
    >
      <SectionMusique {...culture} />
      <Rangee>
        <Cinema {...culture} />
      </Rangee>
    </PageSujet>
  );
}
