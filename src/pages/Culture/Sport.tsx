import { use } from 'react';
import { useParametre } from '../../app/useParametre';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { VieCulturelle as Donnees } from '../../data/types';
import { direBilan, direFinale, joue, MOTS, nomDuMetal, PARCOURS, titresDe } from '../../domaines/culture';
import { motsDeLaPage } from '../../domaines/demenagements';
import { nombre, somme } from '../../domaines/outils';
import { Bloc3D } from '../../ui/Bloc3D';
import marche from '../Marche/Marche.module.css';
import { Mots } from '../Mots';
import { PageSujet, Rangee } from '../PageSujet';
import { Parts } from '../Parts';
import { Preuve } from '../Preuve';
import { sourcesDuSport } from '../sources';
import styles from './Culture.module.css';
import { Choix, Faits } from './Faits';

let lecture: Promise<Donnees> | null = null;

const lire = () => (lecture ??= charger('culture'));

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

export default function Sport() {
  const culture = use(lire());
  return (
    <PageSujet
      id="sport"
      titre={"Qu'ont gagné les Éléphants, et les autres" + `${INSECABLE}?`}
      phrase={"Le foot, les médailles, les clubs et les stades du pays."}
      sommaire={[
        ['can', "La Coupe d'Afrique"],
        ['mondial', 'La Coupe du monde'],
        ['medailles', 'Les médailles'],
        ['clubs', 'Les clubs'],
        ['stades', 'Les stades'],
        ['mots', 'Les mots compliqués'],
      ]}
      voisines={['traditions', 'musique', 'villes']}
      methode={
        <>
          <p>
            <b>Les noms de personnes</b>{INSECABLE}: cette page n'en donne pas, ni joueurs ni dirigeants. Seuls restent les noms que portent des stades.
          </p>
          <p>
            <b>Les Éléphants</b>{INSECABLE}: une CAN porte parfois l'année d'avant. La CAN 2023 s'est finie en février 2024, et la CAN 2025 en janvier 2026. Un match décidé aux tirs au but compte comme un nul.
          </p>
          <p>
            <b>Les champions de Côte d'Ivoire</b>{INSECABLE}: deux listes faites chacune de leur côté donnent le même club pour les 67 années. En 2020, le championnat s'est arrêté avec le covid, et le premier a été déclaré champion.
          </p>
          <p>
            <b>La fiabilité</b>{INSECABLE}: une grande part de cette page vient de Wikipédia. C'est un bon début, pas une preuve. Nous la comparerons aux documents des fédérations. Il manque encore les autres championnats.
          </p>
        </>
      }
      sources={sourcesDuSport(culture)}
    >
      <Rangee>
        <Can {...culture} />
      </Rangee>
      <Rangee>
        <Mondial {...culture} />
        <Medailles {...culture} />
      </Rangee>
      <Rangee>
        <Clubs {...culture} />
      </Rangee>
      <Rangee>
        <Sports {...culture} />
        <Stades {...culture} />
      </Rangee>
      <Rangee>
        <Mots mots={motsDeLaPage('/sport', '/culture', MOTS)} fond="#8f2a4a" />
      </Rangee>
    </PageSujet>
  );
}
