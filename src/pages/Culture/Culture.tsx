import { use, useState, type ReactNode } from 'react';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { useParametre } from '../../app/useParametre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { VieCulturelle as Donnees } from '../../data/types';
import { BASES, MOTS, PARCOURS, aujourdhui, dansJours, direBilan, direFinale, joue, jourEnClair, joursFeries, nomDuClub, nomDuMetal, prochain, raconter, titresDe } from '../../domaines/culture';
import { nombre, somme } from '../../domaines/outils';
import { Bloc3D } from '../../ui/Bloc3D';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import agriculture from '../Agriculture/Agriculture.module.css';
import economie from '../Economie/Economie.module.css';
import education from '../Education/Education.module.css';
import { ListeSources } from '../ListeSources';
import marche from '../Marche/Marche.module.css';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { Quantite } from '../Quantite';
import { useAnnee } from '../annees';
import communs from '../pratique.module.css';
import { sourcesDeLaCulture } from '../sources';
import styles from './Culture.module.css';

let lecture: Promise<Donnees> | null = null;
const lire = () => (lecture ??= charger('culture'));

/** Des années qui racontent quelque chose, pour ceux qui n'ont pas d'idée. */
const A_ESSAYER = [1960, 1983, 1992, 2015, 2024];

/** Les espaces avant « : » et les guillemets ne se coupent pas. */
const propre = (texte: string) => texte.replaceAll(/ ([:%»])/g, `${INSECABLE}$1`).replaceAll('« ', `«${INSECABLE}`);

interface ChoixProps<T extends string> {
  nom: string;
  options: readonly { id: T; nom: string }[];
  choisi: string;
  choisir: (id: T) => void;
  /** Sur un fond clair. */
  clair?: boolean;
}

const Choix = <T extends string>({ nom, options, choisi, choisir, clair }: ChoixProps<T>) => (
  <div className={`${clair ? education.choix : agriculture.choix} ${styles.boutons}`} style={{ flexWrap: 'wrap' }} role="group" aria-label={nom}>
    {options.map((o) => (
      <button key={o.id} type="button" aria-pressed={o.id === choisi} onClick={() => choisir(o.id)}>
        {o.nom}
      </button>
    ))}
  </div>
);

const Faits = ({ lignes }: { lignes: readonly (readonly [nom: string, valeur: ReactNode])[] }) => (
  <dl className={styles.faits}>
    {lignes.map(([nom, valeur], i) => (
      <div key={`${nom}-${i}`}>
        <dt>{nom}</dt>
        <dd>{valeur}</dd>
      </div>
    ))}
  </dl>
);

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

const PODIUM = ['finalistes', 'troisiemes', 'quatriemes'];

function Can({ can }: Donnees) {
  const [demande, choisir] = useParametre('can');
  const e = can.editions.find((x) => String(x.annee) === demande) ?? can.editions.find((x) => x.annee === 1992)!;
  const jouees = can.editions.filter(joue);
  const total = (cle: 'gagnes' | 'nuls' | 'perdus') => somme(jouees, (x) => x.bilan![cle]);
  const couleur = (x: typeof e) => (x.resultat === 'champions' ? styles.champions : PODIUM.includes(x.resultat) ? styles.podium : joue(x) ? undefined : styles.absent);
  return (
    <Bloc3D id="can" fond="#6d3a83" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Les Éléphants à la Coupe d'Afrique</h2>
      <p className={marche.resume}>
        {jouees.filter((x) => x.resultat === 'champions').length} titres en {jouees.length} participations, et {total('gagnes')} matchs gagnés sur {total('gagnes') + total('nuls') + total('perdus')}. Touche une année.
      </p>
      <div className={styles.can}>
        <ol className={styles.editions}>
          {can.editions.map((x) => (
            <li key={x.annee}>
              <button type="button" className={couleur(x)} aria-pressed={x === e} aria-label={`${x.annee}, ${PARCOURS[x.resultat].long.toLowerCase()}`} onClick={() => choisir(String(x.annee))}>
                {x.annee}
                <b>{PARCOURS[x.resultat].court}</b>
              </button>
            </li>
          ))}
        </ol>
        <div className={styles.edition} aria-live="polite">
          <h3>
            CAN {e.annee}, {e.ou}
          </h3>
          <strong className={styles.compte}>{PARCOURS[e.resultat].long}</strong>
          <Faits
            lignes={
              e.bilan
                ? [
                    ['Matchs joués', nombre(e.bilan.gagnes + e.bilan.nuls + e.bilan.perdus)],
                    ['Résultats', direBilan(e.bilan)],
                    ['Buts marqués', nombre(e.bilan.pour)],
                    ['Buts reçus', nombre(e.bilan.contre)],
                    ...(e.finale ? [['Finale', direFinale(e.finale)] as const] : []),
                    ...(e.finie !== e.annee ? [['Finale jouée en', String(e.finie)] as const] : []),
                  ]
                : [['Matchs joués', "Aucun, l'équipe n'était pas au tournoi"]]
            }
          />
        </div>
      </div>
      <Preuve p={can} />
    </Bloc3D>
  );
}

function Mondial({ mondial }: Donnees) {
  const [demande, choisir] = useParametre('mondial');
  const e = mondial.editions.find((x) => String(x.annee) === demande) ?? mondial.editions.at(-1)!;
  const dire = (score: string) => {
    const [nous, eux] = score.split('-').map(Number);
    return `${nous! > eux! ? 'Gagné' : nous === eux ? 'Nul' : 'Perdu'} ${score}`;
  };
  return (
    <Bloc3D id="mondial" fond="#0f7a4c" encre="#ffffff" flex="1 1 360px" rang={1}>
      <h2>À la Coupe du monde</h2>
      <Choix nom="Choisis une Coupe du monde" options={mondial.editions.map((x) => ({ id: String(x.annee), nom: String(x.annee) }))} choisi={String(e.annee)} choisir={choisir} />
      <div className={styles.edition} style={{ flex: 1 }} aria-live="polite">
        <p className={styles.evenement}>{PARCOURS[e.resultat].long}</p>
        <p className={styles.suite}>
          {e.ou[0]!.toUpperCase()}
          {e.ou.slice(1)}
        </p>
        <Faits lignes={e.matchs.map((m) => [m.contre, dire(m.score)])} />
      </div>
      <Preuve p={mondial} />
    </Bloc3D>
  );
}

const JEUX = [
  { id: 'olympiques', nom: 'Jeux olympiques' },
  { id: 'paralympiques', nom: 'Jeux paralympiques' },
] as const;

function Medailles({ medailles }: Donnees) {
  const [demande, choisir] = useParametre('jeux');
  const jeux = JEUX.find((j) => j.id === demande) ?? JEUX[0];
  const liste = medailles.liste.filter((m) => m.jeux === jeux.id);
  return (
    <Bloc3D id="medailles" fond="#b8350f" encre="#ffffff" flex="1.2 1 400px" rang={2}>
      <h2>{liste.length} médailles</h2>
      <Choix nom="Choisis les Jeux" options={JEUX} choisi={jeux.id} choisir={choisir} />
      <div className={styles.edition} style={{ flex: 1 }} aria-live="polite">
        <Faits
          lignes={liste.map((m) => [
            `${m.ville} ${m.annee}`,
            <>
              {nomDuMetal(m.metal)}
              <small>
                {m.sport}, {m.epreuve}
              </small>
            </>,
          ])}
        />
      </div>
      <Preuve p={medailles} />
    </Bloc3D>
  );
}

function Clubs(culture: Donnees) {
  const { championnat, coupes } = culture;
  const [demande, choisir] = useParametre('club');
  const clubs = championnat.clubs.map((c) => ({ ...c, titres: titresDe(culture, c.id) }));
  const club = clubs.find((c) => c.id === demande) ?? clubs[0]!;
  const siennes = coupes.liste.filter((c) => c.club === club.id);
  const max = clubs[0]!.titres.length;
  return (
    <Bloc3D id="clubs" fond="#1b6f80" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Les clubs champions de Côte d'Ivoire</h2>
      <p className={marche.resume}>
        {championnat.champions.length} championnats de football depuis {championnat.debut_serie}. Touche un club.
      </p>
      <div className={styles.clubs}>
        <ol className={styles.liste} aria-label="Titres par club">
          {clubs.map((c) => (
            <li key={c.id}>
              <button type="button" aria-pressed={c.id === club.id} onClick={() => choisir(c.id)}>
                <span>{c.nom}</span>
                <i aria-hidden="true" style={{ width: `${(c.titres.length / max) * 100}%` }} />
                <b>{c.titres.length}</b>
              </button>
            </li>
          ))}
        </ol>
        <div className={styles.edition} aria-live="polite">
          <h3>
            {club.nom}, {club.ville}
          </h3>
          <strong className={styles.compte}>
            {club.titres.length} titre{club.titres.length > 1 && 's'}
          </strong>
          <ul className={styles.annees} aria-label={`Années de titre de ${club.nom}`}>
            {club.titres.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
          <Faits lignes={siennes.length ? siennes.map((c) => [`${c.coupe}, Afrique`, String(c.annee)]) : [["Coupes d'Afrique", "Aucune pour l'instant"]]} />
          <Preuve p={coupes} />
        </div>
      </div>
      <Preuve p={championnat} />
    </Bloc3D>
  );
}

const Sports = ({ autres }: Donnees) => (
  <Bloc3D id="sports" fond="#8f2a4a" encre="#ffffff" flex="1.2 1 380px" rang={0}>
    <h2>Il n'y a pas que le foot des hommes</h2>
    <Faits
      lignes={autres.liste.map((a) => [
        a.nom,
        <>
          {a.titre}
          <small>{a.quand}</small>
        </>,
      ])}
    />
    <Preuve p={autres} />
  </Bloc3D>
);

const Stades = ({ stades }: Donnees) => (
  <Bloc3D id="stades" fond="#0f7a4c" encre="#ffffff" flex="1 1 380px" rang={1}>
    <h2>Les stades de la CAN 2023</h2>
    <p className={marche.resume}>Nombre de places</p>
    <Parts titre="Places par stade" lignes={stades.liste.map((s) => ({ nom: `${s.ville}, ${s.nom}`, part: s.places }))} max={stades.liste[0]!.places} ecrire={nombre} />
    <Preuve p={stades} />
  </Bloc3D>
);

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

function Plats({ plats }: Donnees) {
  const [demande, choisir] = useParametre('base');
  const base = BASES.find((b) => b.id === demande) ?? BASES[0];
  return (
    <Bloc3D id="plats" fond="#b8350f" encre="#ffffff" flex="1.3 1 420px" rang={0}>
      <h2>À table</h2>
      <Choix nom="Choisis une famille de plats" options={BASES} choisi={base.id} choisir={choisir} />
      <dl className={economie.mots} style={{ columns: 'auto', flex: 1 }} aria-live="polite">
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

const Musiques = ({ musiques }: Donnees) => (
  <Bloc3D id="musiques" fond="#1f57a4" encre="#ffffff" flex="1 1 360px" rang={1}>
    <h2>Deux musiques d'ici</h2>
    <dl className={economie.mots} style={{ columns: 'auto', flex: 1 }}>
      {musiques.liste.map((m) => (
        <div key={m.id}>
          <dt>{m.nom}</dt>
          <dd>
            <span className={styles.ou}>
              {m.quand}. {m.ou}.
            </span>
            {m.texte}
          </dd>
        </div>
      ))}
    </dl>
    <Preuve p={musiques} />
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

const Mots = () => (
  <Bloc3D id="mots" fond="#8f2a4a" encre="#ffffff" flex="1 1 100%" rang={0}>
    <h2>Les mots compliqués</h2>
    <dl className={economie.mots}>
      {MOTS.map((m) => (
        <div key={m.id} id={m.id}>
          <dt>{m.nom}</dt>
          <dd>{propre(m.texte)}</dd>
        </div>
      ))}
    </dl>
  </Bloc3D>
);

export default function Culture() {
  const culture = use(lire());
  const [annee] = useParametre('annee');
  useAncre();
  return (
    <Cadre pleinEcran>
      <title>{`Culture, sport et histoire · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Culture, sport et histoire</h1>
            <p>Ce qui se fête, se joue, se mange et se raconte.</p>
            <p className={population.sauts}>
              <a href="#sport">Le sport</a>
              <a href="#traditions">Fêtes, plats et patrimoine</a>
              <a href="#histoire">L'histoire</a>
              <a href="#mots">Les mots compliqués</a>
            </p>
          </div>
          <div className={prix.caisses}>
            <Annee key={annee} culture={culture} depart={annee} />
            <Feries culture={culture} />
          </div>
          <section id="sport" className={population.evolution}>
            <h2>Le sport</h2>
            <div className={prix.caisses}>
              <Can {...culture} />
            </div>
            <div className={prix.caisses}>
              <Mondial {...culture} />
              <Medailles {...culture} />
            </div>
            <div className={prix.caisses}>
              <Clubs {...culture} />
            </div>
            <div className={prix.caisses}>
              <Sports {...culture} />
              <Stades {...culture} />
            </div>
          </section>
          <section id="traditions" className={population.evolution}>
            <h2>Fêtes, plats et patrimoine</h2>
            <div className={prix.caisses}>
              <Patrimoine {...culture} />
            </div>
            <div className={prix.caisses}>
              <Fetes {...culture} />
            </div>
            <div className={prix.caisses}>
              <Plats {...culture} />
              <Musiques {...culture} />
            </div>
          </section>
          <section id="histoire" className={population.evolution}>
            <h2>L'histoire</h2>
            <div className={prix.caisses}>
              <Dates {...culture} />
            </div>
            <div className={prix.caisses}>
              <Mots />
            </div>
          </section>
        </div>

        <div className={communs.fond}>
          <section id="methode" className={communs.section}>
            <h2>Méthode et sources</h2>
            <div className={communs.explications}>
              <p>
                <b>Aucun nom de joueur, d'artiste ou de dirigeant</b>{INSECABLE}: c'est la règle du site. Les seuls noms de personnes sont ceux que portent des stades et des ponts.
              </p>
              <p>
                <b>Les jours fériés</b>{INSECABLE}: la loi fixe quatorze jours. Quatre suivent la lune, et leur date n'est sûre que peu de temps avant. Nous donnons la date prévue, à trois jours près. L'État peut ajouter un jour, comme le 12 février 2024, après la victoire à la CAN.
              </p>
              <p>
                <b>Les Éléphants</b>{INSECABLE}: une CAN porte parfois l'année d'avant. La CAN 2023 s'est finie en février 2024, et la CAN 2025 en janvier 2026. Un match décidé aux tirs au but compte comme un nul.
              </p>
              <p>
                <b>Les champions de Côte d'Ivoire</b>{INSECABLE}: deux listes faites chacune de leur côté donnent le même club pour les 67 années. En 2020, le championnat s'est arrêté avec le covid, et le premier a été déclaré champion.
              </p>
              <p>
                <b>Les capitales</b>{INSECABLE}: les sources hésitent d'un an ou plus. Bingerville remplace Grand-Bassam en 1896, 1899 ou 1900, et Abidjan remplace Bingerville en 1933 ou 1934. Nous gardons 1900 et 1934.
              </p>
              <p>
                <b>Le mont Nimba</b>{INSECABLE}: la partie de la Guinée est inscrite depuis 1981, la partie ivoirienne depuis 1982.
              </p>
              <p>
                <b>La fiabilité</b>{INSECABLE}: une grande part de cette page vient de Wikipédia. C'est un bon début, pas une preuve. Nous la comparerons aux documents des fédérations et du ministère de la Culture.
              </p>
              <p>
                <b>Ce qui manque</b>{INSECABLE}: le cinéma, les livres, l'origine des noms de quartiers, les autres championnats et beaucoup de fêtes de village. Ta région en a une{INSECABLE}? Dis-le-nous. Projet indépendant, sans lien avec les services cités.
              </p>
            </div>
            <ListeSources sources={sourcesDeLaCulture(culture)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
