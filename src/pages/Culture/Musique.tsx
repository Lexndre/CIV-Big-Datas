import { useParametre } from '../../app/useParametre';
import { INSECABLE } from '../../contenu/format';
import type { Musique } from '../../data/types';
import { FAMILLES_DE_MUSIQUE, SORTES_DE_MAISON, direArtiste, droitsParCreateur } from '../../domaines/culture';
import { francs, nombre } from '../../domaines/outils';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import economie from '../Economie/Economie.module.css';
import famille from '../Famille/Famille.module.css';
import marche from '../Marche/Marche.module.css';
import { NotreCalcul } from '../NotreCalcul';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import styles from './Culture.module.css';
import { Choix, Faits } from './Faits';
import { propre } from './propre';

function Genres({ musiques, artistes }: Musique) {
  const [demande, choisir] = useParametre('musique');
  const choisie = FAMILLES_DE_MUSIQUE.find((f) => f.id === demande) ?? FAMILLES_DE_MUSIQUE.find((f) => f.id === 'zouglou')!;
  const liste = artistes.liste.filter((a) => a.famille === choisie.id);
  const pages = new Set(liste.map((a) => a.source));
  return (
    <Bloc3D id="musiques" fond="#1f57a4" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Les genres et leurs artistes</h2>
      <Choix nom="Choisis une musique" options={FAMILLES_DE_MUSIQUE} choisi={choisie.id} choisir={choisir} />
      <div aria-live="polite">
        {musiques.liste
          .filter((g) => g.famille === choisie.id)
          .map((g) => (
            <p key={g.id} className={styles.genre}>
              <b>{g.nom}</b>
              <span className={styles.ou}>
                {g.quand === 'n.d.' ? '' : `${g.quand}. `}
                {g.ou}.
              </span>
              {propre(g.texte)}
            </p>
          ))}
        <dl className={economie.mots}>
          {liste.map((a) => (
            <div key={a.id}>
              <dt>{a.nom}</dt>
              <dd>
                <span className={styles.ou}>{direArtiste(a)}.</span>
                {propre(a.texte)}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <Preuve p={{ ...artistes, sources: [...musiques.sources, ...artistes.sources.filter((s) => pages.has(s.adresse))] }} />
    </Bloc3D>
  );
}

const Frise = ({ frise }: Musique) => (
  <Bloc3D id="frise" fond="#f5b32a" encre="#2b1a2e" flex="1 1 100%" rang={0}>
    <h2>Les dates qui comptent</h2>
    <dl className={economie.mots}>
      {frise.dates.map((d) => (
        <div key={d.annee}>
          <dt>{d.annee}</dt>
          <dd>
            <span className={styles.ou}>{propre(d.nom)}.</span>
            {propre(d.texte)}
          </dd>
        </div>
      ))}
    </dl>
    <Preuve p={frise} />
  </Bloc3D>
);

const Concerts = ({ concerts: c }: Musique) => (
  <Bloc3D id="concerts" fond="#8f2a4a" encre="#ffffff" flex="1 1 100%" rang={0}>
    <h2>Les grands concerts</h2>
    <p className={marche.resume}>Himra est le premier artiste d'ici à remplir le stade d'Ébimpé et ses {nombre(c.jauge)} places.</p>
    <div className={famille.deux}>
      <div>
        <h3>Combien de monde{INSECABLE}?</h3>
        <Parts titre="Le public des grands concerts" lignes={c.liste.map((x) => ({ nom: `${x.nom}, ${x.quand.slice(-4)}`, part: x.personnes, detail: `${x.ou}, ${x.note}` }))} max={Math.max(...c.liste.map((x) => x.personnes))} ecrire={nombre} />
      </div>
      <div>
        <h3>L'affiche de la fin 2026, à Abidjan</h3>
        <Faits
          lignes={c.agenda.map((a) => [
            a.nom,
            <>
              {a.quand}
              <small>{a.ou}</small>
            </>,
          ])}
        />
      </div>
    </div>
    <p>Des chiffres dits par la presse, une étude ou l'artiste. Aucun n'est un comptage officiel.</p>
    <Preuve p={c} />
  </Bloc3D>
);

const Festivals = ({ festivals }: Musique) => (
  <Bloc3D id="festivals" fond="#0f7a4c" encre="#ffffff" flex="1.2 1 420px" rang={0}>
    <h2>Les festivals</h2>
    <dl className={economie.mots} style={{ columns: 'auto', flex: 1 }}>
      {festivals.liste.map((f) => (
        <div key={f.id} id={f.id}>
          <dt>{f.nom}</dt>
          <dd>
            <span className={styles.ou}>
              {f.ou}. {f.quand}.
            </span>
            {propre(f.texte)}
          </dd>
        </div>
      ))}
    </dl>
    <Preuve p={festivals} />
  </Bloc3D>
);

const Promoteurs = ({ promoteurs }: Musique) => {
  const lignes = (role: 'organise' | 'vend') => promoteurs.liste.filter((p) => p.role === role).map((p) => [p.nom, p.texte] as const);
  return (
    <Bloc3D id="promoteurs" fond="#2b1a2e" encre="#ffffff" flex="1 1 360px" rang={1}>
      <h2>Promoteurs et billets</h2>
      <h3 className={famille.titre}>Ils organisent</h3>
      <Faits lignes={lignes('organise')} />
      <h3 className={famille.titre}>Ils vendent les billets en ligne</h3>
      <Faits lignes={lignes('vend')} />
      <Preuve p={promoteurs} />
    </Bloc3D>
  );
};

const Primud = ({ primud: p }: Musique) => (
  <Bloc3D id="primud" fond="#6d3a83" encre="#ffffff" flex="1 1 100%" rang={0}>
    <h2>Les PRIMUD</h2>
    <p className={marche.resume}>Le prix des musiques urbaines, remis chaque année à Abidjan. Jusqu'en {p.ancien}, il s'appelait les Awards du coupé-décalé.</p>
    <div className={famille.deux}>
      <div>
        <h3>Le PRIMUD d'or, année par année</h3>
        <Faits lignes={[...p.ors].reverse().map((o) => [String(o.annee), o.nom])} />
      </div>
      <div>
        <h3>Les autres prix de {p.ors.at(-1)!.annee}</h3>
        <Faits lignes={p.palmares.map((x) => [x.prix, propre(x.nom)])} />
      </div>
    </div>
    <Preuve p={p} />
  </Bloc3D>
);

const Maisons = ({ maisons }: Musique) => (
  <Bloc3D id="maisons" fond="#1b6f80" encre="#ffffff" flex="1 1 100%" rang={0}>
    <h2>Labels et maisons de production</h2>
    <dl className={economie.mots}>
      {maisons.liste.map((m) => (
        <div key={m.id}>
          <dt>{m.nom}</dt>
          <dd>
            <span className={styles.ou}>
              {SORTES_DE_MAISON[m.sorte]}
              {m.depuis && `, depuis ${m.depuis}`}.
            </span>
            {propre(m.texte)}
          </dd>
        </div>
      ))}
    </dl>
    <Preuve p={maisons} />
  </Bloc3D>
);

const Droits = ({ droits: d }: Musique) => {
  const derniere = d.debut_serie + d.valeurs.length - 1;
  return (
    <Bloc3D id="droits" fond="#b8350f" encre="#ffffff" flex="1 1 400px" rang={0}>
      <h2>Les droits d'auteur</h2>
      <div className={population.total}>
        <GrosChiffre taille={56}>{nombre(d.valeurs.at(-1)!, 1)}</GrosChiffre>
        <p className={prix.periode}>milliards de francs versés en {derniere} par le BURIDA, le bureau des droits d'auteur. La musique, mais aussi le cinéma, le théâtre et les livres.</p>
      </div>
      <Parts titre="Les droits versés chaque année, en milliards de francs" lignes={d.valeurs.map((v, i) => ({ nom: String(d.debut_serie + i), part: v }))} max={Math.max(...d.valeurs)} ecrire={(v) => nombre(v, 2)} />
      <Faits
        lignes={[
          [`Créateurs payés en décembre ${derniere}`, nombre(d.decembre.createurs)],
          ['Dont des femmes', nombre(d.decembre.femmes)],
          ['Créateurs payés un an avant', nombre(d.decembre.avant)],
        ]}
      />
      <NotreCalcul p={d}>
        En moyenne, {francs(droitsParCreateur(d))} par personne en décembre{INSECABLE}: {nombre(d.decembre.montant / 1e9, 2)} milliards partagés entre {nombre(d.decembre.createurs)}. Beaucoup touchent bien moins, quelques-uns bien plus.
      </NotreCalcul>
    </Bloc3D>
  );
};

const Ecoutes = ({ ecoutes: e }: Musique) => (
  <Bloc3D id="ecoutes" fond="#4a3b56" encre="#ffffff" flex="1 1 400px" rang={1}>
    <h2>Les plus écoutés en ligne</h2>
    <p>Combien de personnes les écoutent en un mois sur Spotify, dans le monde entier.</p>
    <Parts titre="Les auditeurs par mois sur Spotify" lignes={e.liste.map((a) => ({ nom: a.nom, part: a.auditeurs }))} max={Math.max(...e.liste.map((a) => a.auditeurs))} ecrire={nombre} />
    <p>
      Pour gagner l'équivalent d'un SMIG, il faut environ {nombre(e.smig)} écoutes par mois. C'est l'estimation d'un site spécialisé, au prix moyen du monde. Il en faut plus quand on t'écoute surtout d'ici.
    </p>
    <Preuve p={e} />
  </Bloc3D>
);

export const SectionMusique = (m: Musique) => (
  <section id="musique" className={population.evolution}>
    <h2>La musique</h2>
    <div className={prix.caisses}>
      <Genres {...m} />
    </div>
    <div className={prix.caisses}>
      <Frise {...m} />
    </div>
    <div className={prix.caisses}>
      <Concerts {...m} />
    </div>
    <div className={prix.caisses}>
      <Festivals {...m} />
      <Promoteurs {...m} />
    </div>
    <div className={prix.caisses}>
      <Primud {...m} />
    </div>
    <div className={prix.caisses}>
      <Maisons {...m} />
    </div>
    <div className={prix.caisses}>
      <Droits {...m} />
      <Ecoutes {...m} />
    </div>
  </section>
);
