import { INSECABLE } from '../../contenu/format';
import type { VieCulturelle } from '../../data/types';
import { enPart, francs, nombre } from '../../domaines/outils';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import economie from '../Economie/Economie.module.css';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { Faits } from './Faits';

const propre = (texte: string) => texte.replaceAll('« ', `«${INSECABLE}`).replaceAll(' »', `${INSECABLE}»`).replaceAll(' ?', `${INSECABLE}?`);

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

const Nouchi = ({ nouchi: n }: VieCulturelle) => (
  <Bloc3D id="nouchi" fond="#0f7a4c" encre="#ffffff" flex="1 1 360px" rang={1}>
    <h2>Le nouchi</h2>
    <p>
      Le parler né dans les quartiers d'Abidjan. On en trouve une trace dès {n.trace}. C'était un code entre jeunes, il est aujourd'hui dans les chansons, les publicités et les films.
    </p>
    <dl className={economie.mots} style={{ columns: 'auto', flex: 1 }}>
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

const Noms = ({ noms }: VieCulturelle) => (
  <Bloc3D id="noms" fond="#6d3a83" encre="#ffffff" flex="1 1 100%" rang={0}>
    <h2>D'où viennent les noms des quartiers{INSECABLE}?</h2>
    <dl className={economie.mots}>
      {noms.lieux.map((l) => (
        <div key={l.id}>
          <dt>{l.nom}</dt>
          <dd>{propre(l.texte)}</dd>
        </div>
      ))}
      <div>
        <dt>Koumassi et Marcory</dt>
        <dd>n.d. Tu connais l'histoire{INSECABLE}? Raconte-la-nous.</dd>
      </div>
    </dl>
    <Preuve p={noms} />
  </Bloc3D>
);

export const Ecrans = (culture: VieCulturelle) => (
  <section id="parler" className={population.evolution}>
    <h2>Le cinéma, les mots et les noms</h2>
    <div className={prix.caisses}>
      <Cinema {...culture} />
      <Nouchi {...culture} />
    </div>
    <div className={prix.caisses}>
      <Noms {...culture} />
    </div>
  </section>
);
