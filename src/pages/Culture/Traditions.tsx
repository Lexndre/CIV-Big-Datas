import { use, useState } from 'react';
import { useLocation } from 'react-router';
import { useParametre } from '../../app/useParametre';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { VieCulturelle, VieCulturelle as Donnees } from '../../data/types';
import { aujourdhui, dansJours, jourEnClair, joursFeries, MOTS, nomDuClub, nomDuMetal, PARCOURS, prochain, raconter } from '../../domaines/culture';
import { motsDeLaPage } from '../../domaines/demenagements';
import { Bloc3D } from '../../ui/Bloc3D';
import { useAnnee } from '../annees';
import economie from '../Economie/Economie.module.css';
import marche from '../Marche/Marche.module.css';
import { Mots } from '../Mots';
import { PageSujet, Rangee } from '../PageSujet';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import { Quantite } from '../Quantite';
import { sourcesDesTraditions } from '../sources';
import styles from './Culture.module.css';
import { Choix, Faits } from './Faits';
import { propre } from './propre';

let lecture: Promise<Donnees> | null = null;

const lire = () => (lecture ??= charger('culture'));

/** Des années qui racontent quelque chose, pour ceux qui n'ont pas d'idée. */
const A_ESSAYER = [1960, 1983, 1992, 2015, 2024];

function Annee({ culture, depart }: { culture: Donnees; depart: string | null }) {
  const debut = culture.histoire.capitales[0]!.depuis;
  const fin = culture.championnat.debut_serie + culture.championnat.champions.length - 1;
  const { saisie, setSaisie, annee, consigne } = useAnnee(debut, fin, depart, 1960);
  const { histoire, championnat, can: coupe, mondial: monde, coupes: africaines, medailles: jeux } = culture;
  const sources = [...new Map([histoire, championnat, coupe, monde, africaines, jeux].flatMap((p) => p.sources).map((s) => [s.adresse, s])).values()];
  const { capitale, date, champion, can, mondial, coupes, medailles } = raconter(culture, annee);
  return (
    <Bloc3D id="annee" fond="#1f57a4" encre="#ffffff" flex="1 1 400px" rang={0}>
      <div className={population.age}>
        <h2>L'année de ton choix</h2>
        <Quantite nom="Année" valeur={saisie} max={fin} changer={setSaisie} />
      </div>
      <Choix nom="Des années à essayer" options={A_ESSAYER.map((a) => ({ id: String(a), nom: String(a) }))} choisi={saisie} choisir={setSaisie} />
      <div className={styles.edition} style={{ flex: 1 }} aria-live="polite">
        {consigne && <p>{consigne}</p>}
        <p className={styles.evenement}>
          {date.nom}
        </p>
        <p className={styles.suite}>
          <b>{date.annee === annee ? date.quand : `Juste avant ${annee}, en ${date.annee}`}.</b> {date.texte}
        </p>
        <Faits
          lignes={[
            ['La capitale', capitale],
            ['Le champion de football', champion ?? 'Pas encore de championnat'],
            ['Les Éléphants à la CAN', can ? PARCOURS[can.resultat].long : 'Pas de CAN'],
            ...(mondial ? [['À la Coupe du monde', PARCOURS[mondial.resultat].long] as const] : []),
            ...coupes.map((c) => [c.coupe, nomDuClub(culture, c.club)] as const),
            ...medailles.map((m) => [`Jeux ${m.jeux}, ${m.sport.toLowerCase()}`, nomDuMetal(m.metal)] as const),
          ]}
        />
      </div>
      <Preuve p={{ ...culture.histoire, sources }} />
    </Bloc3D>
  );
}

function Feries({ culture }: { culture: Donnees }) {
  const ce_jour = aujourdhui();
  const jours = joursFeries(culture);
  const suivant = prochain(jours, ce_jour);
  const annees = [...new Set(jours.map((j) => j.date.slice(0, 4)))];
  const [demande, choisir] = useParametre('jours');
  const annee = annees.find((a) => a === demande) ?? suivant?.date.slice(0, 4) ?? annees.at(-1)!;
  return (
    <Bloc3D id="feries" fond="#f5b32a" encre="#2b1a2e" flex="1.35 1 440px" rang={1}>
      <h2>Le prochain jour férié</h2>
      {suivant ? (
        <>
          <strong className={styles.compte}>{dansJours(suivant.dans)}</strong>
          <p className={styles.suite}>
            <b>{suivant.fetes.map((f) => f.nom).join(' et ')}</b>, {jourEnClair(suivant.date)}
            {suivant.fetes.some((f) => f.lune) && ', à trois jours près'}
          </p>
        </>
      ) : (
        <p>n.d. Notre calendrier s'arrête en {annees.at(-1)}.</p>
      )}
      <Choix nom="Choisis une année" options={annees.map((a) => ({ id: a, nom: a }))} choisi={annee} choisir={choisir} clair />
      <ul className={styles.jours} aria-label={`Jours fériés de ${annee}`}>
        {jours
          .filter((j) => j.date.startsWith(annee))
          .map((j) => (
            <li key={j.id} className={j.date === suivant?.date ? styles.venir : undefined}>
              <b>
                {j.nom}
                {j.lune && ' *'}
                {j.lundi && ' **'}
              </b>
              {jourEnClair(j.date, false)}
            </li>
          ))}
      </ul>
      <p>
        * La lune décide{INSECABLE}: compte trois jours de plus ou de moins.
        {jours.some((j) => j.lundi && j.date.startsWith(annee)) && ' ** Le lundi est chômé aussi.'}
      </p>
      <Preuve p={culture.feries} />
    </Bloc3D>
  );
}

const GENRES = [
  { id: 'tous', nom: 'Tout' },
  { id: 'lieu', nom: 'Les lieux' },
  { id: 'savoir', nom: 'Les savoir-faire' },
] as const;

function Patrimoine({ patrimoine }: Donnees) {
  const [genre, setGenre] = useState<(typeof GENRES)[number]['id']>('tous');
  const biens = patrimoine.biens.filter((b) => genre === 'tous' || b.genre === genre);
  return (
    <Bloc3D id="patrimoine" fond="#f5b32a" encre="#2b1a2e" flex="1 1 100%" rang={0}>
      <h2>Ce que le monde nous envie</h2>
      <p className={marche.resume}>
        {patrimoine.biens.filter((b) => b.genre === 'lieu').length} lieux et {patrimoine.biens.filter((b) => b.genre === 'savoir').length} savoir-faire inscrits par l'UNESCO.
      </p>
      <Choix nom="Choisis une sorte" options={GENRES} choisi={genre} choisir={setGenre} clair />
      <dl className={economie.mots}>
        {biens.map((b) => (
          <div key={b.id} id={b.id}>
            <dt>{b.nom}</dt>
            <dd>
              <span className={styles.ou}>
                {b.ou}, inscrit en {b.annee}
              </span>
              {propre(b.texte)}
            </dd>
          </div>
        ))}
      </dl>
      <Preuve p={patrimoine} />
    </Bloc3D>
  );
}

const Fetes = ({ fetes }: Donnees) => (
  <Bloc3D id="fetes" fond="#6d3a83" encre="#ffffff" flex="1 1 100%" rang={0}>
    <h2>Fêtes et festivals</h2>
    <dl className={economie.mots}>
      {fetes.liste.map((f) => (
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
    <Preuve p={fetes} />
  </Bloc3D>
);

const Dates = ({ histoire }: Donnees) => (
  <Bloc3D id="dates" fond="#0f7a4c" encre="#ffffff" flex="1 1 100%" rang={0}>
    <h2>
      {histoire.dates.length} dates, de {histoire.dates[0]!.annee} à {histoire.dates.at(-1)!.annee}
    </h2>
    <dl className={economie.mots}>
      {histoire.dates.map((d) => (
        <div key={d.id}>
          <dt>{d.quand}</dt>
          <dd>
            <span className={styles.ou}>{d.nom}</span>
            {d.texte}
          </dd>
        </div>
      ))}
    </dl>
    <Preuve p={histoire} />
  </Bloc3D>
);

const Noms = ({ noms }: VieCulturelle) => (
  <Bloc3D id="noms" fond="#1f57a4" encre="#ffffff" flex="1 1 100%" rang={0}>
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

export default function Traditions() {
  // Un lien vers un bien (#zaouli) montre de nouveau toute la liste, même filtrée.
  const { hash } = useLocation();
  const culture = use(lire());
  const [annee] = useParametre('annee');
  return (
    <PageSujet
      id="traditions"
      titre={`Qu'est-ce qu'on fête, et depuis quand${INSECABLE}?`}
      phrase={"Les jours fériés, les fêtes de région, le patrimoine, les noms des quartiers et les grandes dates."}
      sommaire={[
        ['feries', 'Les jours fériés'],
        ['patrimoine', 'Le patrimoine'],
        ['fetes', 'Les fêtes'],
        ['noms', 'Les noms des quartiers'],
        ['dates', "L'histoire"],
        ['mots', 'Les mots compliqués'],
      ]}
      voisines={['peuples', 'musique', 'nature']}
      methode={
        <>
          <p>
            <b>Les jours fériés</b>{INSECABLE}: la loi fixe quatorze jours. Quatre suivent la lune, et leur date n'est sûre que peu de temps avant. Nous donnons la date prévue, à trois jours près. L'État peut ajouter un jour, comme le 12 février 2024, après la victoire à la CAN.
          </p>
          <p>
            <b>Les noms</b>{INSECABLE}: ce sont des histoires racontées, et il en existe plusieurs pour un même lieu. Notées D. Corrige-nous si ta famille en connaît une autre.
          </p>
          <p>
            <b>Les capitales</b>{INSECABLE}: les sources hésitent d'un an ou plus. Bingerville remplace Grand-Bassam en 1896, 1899 ou 1900, et Abidjan remplace Bingerville en 1933 ou 1934. Nous gardons 1900 et 1934.
          </p>
          <p>
            <b>Le mont Nimba</b>{INSECABLE}: la partie de la Guinée est inscrite depuis 1981, la partie ivoirienne depuis 1982.
          </p>
          <p>
            <b>La fiabilité</b>{INSECABLE}: une grande part de cette page vient de Wikipédia. C'est un bon début, pas une preuve. Nous la comparerons aux documents du ministère de la Culture.
          </p>
          <p>
            <b>Ce qui manque</b>{INSECABLE}: beaucoup de fêtes de village, et l'histoire de Koumassi et de Marcory. Ta région en a une{INSECABLE}? Dis-le-nous.
          </p>
        </>
      }
      sources={sourcesDesTraditions(culture)}
    >
      <Rangee>
        <Annee key={annee} culture={culture} depart={annee} />
        <Feries culture={culture} />
      </Rangee>
      <Rangee>
        <Patrimoine key={hash} {...culture} />
      </Rangee>
      <Rangee>
        <Fetes {...culture} />
      </Rangee>
      <Rangee>
        <Noms {...culture} />
      </Rangee>
      <Rangee>
        <Dates {...culture} />
      </Rangee>
      <Rangee>
        <Mots mots={motsDeLaPage('/traditions', '/culture', MOTS)} fond="#8f2a4a" />
      </Rangee>
    </PageSujet>
  );
}
