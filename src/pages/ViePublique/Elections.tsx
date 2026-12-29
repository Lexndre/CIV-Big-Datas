import { use, useMemo, useState } from 'react';
import { useParametre } from '../../app/useParametre';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { Assemblee as Annee, ViePublique as Donnees } from '../../data/types';
import { enPart, nombre } from '../../domaines/outils';
import { hemicycle, lignesDeParticipation, majorite, MOTS, PARTIS, peutVoter, resultatsComplets, SIGLES, venus, VOTES } from '../../domaines/vie-publique';
import { Bloc3D } from '../../ui/Bloc3D';
import culture from '../Culture/Culture.module.css';
import { Choix, Faits } from '../Culture/Faits';
import famille from '../Famille/Famille.module.css';
import marche from '../Marche/Marche.module.css';
import { Mots } from '../Mots';
import { NotreCalcul } from '../NotreCalcul';
import { PageSujet, Partie, Rangee } from '../PageSujet';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import { lireNombre, Quantite } from '../Quantite';
import { sourcesDesElections } from '../sources';
import telephone from '../Telephone/Telephone.module.css';
import styles from './ViePublique.module.css';

let lecture: Promise<Donnees> | null = null;

const lire = () => (lecture ??= charger('vie-publique'));

function Presidentielles({ presidentielles }: Donnees) {
  const [demande, choisir] = useParametre('vote');
  const vote = presidentielles.votes.find((v) => v.id === demande) ?? presidentielles.votes[0]!;
  return (
    <Bloc3D id="presidentielles" fond="#1f57a4" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>La présidentielle, vote par vote</h2>
      <Choix nom="Choisis un vote" options={presidentielles.votes} choisi={vote.id} choisir={choisir} />
      <div className={telephone.deux} aria-live="polite">
        <div className={culture.edition}>
          <h3>Les voix, sur 100</h3>
          <Parts titre={`Présidentielle de ${vote.nom}, suffrages exprimés`} lignes={resultatsComplets(vote)} max={100} ecrire={(n) => `${nombre(n, 2)}${INSECABLE}%`} />
        </div>
        <div className={culture.edition}>
          <strong className={culture.compte}>{enPart(venus(vote))}</strong>
          <p className={telephone.unite}>des inscrits ont voté</p>
          <Faits
            lignes={[
              ['Inscrits', nombre(vote.inscrits)],
              ['Votants', nombre(vote.votants)],
              ['Pas venus', nombre(vote.inscrits - vote.votants)],
            ]}
          />
          {vote.note && <p>{vote.note}</p>}
        </div>
      </div>
      <p>Ici, tu lis le parti du candidat, jamais son nom.</p>
      <NotreCalcul p={presidentielles}>
        La participation{INSECABLE}: les votants ÷ les inscrits.
      </NotreCalcul>
    </Bloc3D>
  );
}

function Hemicycle({ annee }: { annee: Annee }) {
  const places = useMemo(() => hemicycle(annee), [annee]);
  const rayon = annee.total > 200 ? 2.7 : 3.2;
  return (
    <div className={styles.salle} aria-hidden="true">
      <svg viewBox="0 -2 200 107">
        {places.map((p, i) => {
          const couleur = PARTIS.find((x) => x.id === p.parti)!.couleur;
          return <circle key={i} cx={p.x} cy={p.y} r={couleur ? rayon : rayon - 0.4} fill={couleur ?? 'none'} stroke={couleur ? 'none' : '#ffffff'} strokeWidth="0.8" />;
        })}
        <text x="100" y="92" textAnchor="middle" fontSize="19" fontWeight="700" fill="#ffffff">
          {annee.total}
        </text>
        <text x="100" y="101" textAnchor="middle" fontSize="7" fill="#ffffff">
          sièges
        </text>
      </svg>
    </div>
  );
}

function Assemblee({ assemblee }: Donnees) {
  const [demande, choisir] = useParametre('assemblee');
  const annee = assemblee.annees.find((a) => String(a.annee) === demande) ?? assemblee.annees[0]!;
  return (
    <Bloc3D id="assemblee" fond="#2b1a2e" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Qui siège à l'Assemblée nationale{INSECABLE}?</h2>
      <p className={marche.resume}>Un rond, c'est un député. Choisis l'année du vote.</p>
      <Choix nom="Choisis une année" options={assemblee.annees.map((a) => ({ id: String(a.annee), nom: String(a.annee) }))} choisi={String(annee.annee)} choisir={choisir} />
      <div className={telephone.deux}>
        <Hemicycle annee={annee} />
        <div className={culture.edition} aria-live="polite">
          <h3>Après le vote de {annee.annee}</h3>
          <dl className={styles.partis}>
            {annee.sieges.map((s) => {
              const parti = PARTIS.find((p) => p.id === s.parti)!;
              return (
                <div key={s.parti} className={parti.couleur ? undefined : styles.vide}>
                  <i aria-hidden="true" style={{ background: parti.couleur ?? 'none' }} />
                  <dt>{parti.nom}</dt>
                  <dd>{s.sieges}</dd>
                </div>
              );
            })}
          </dl>
          <p>
            Pour avoir la majorité, il faut {majorite(annee.total)} sièges sur {annee.total}. {annee.note}
          </p>
        </div>
      </div>
      <Preuve p={assemblee} />
    </Bloc3D>
  );
}

function Participation(vie: Donnees) {
  const [demande, choisir] = useParametre('sorte');
  const sorte = VOTES.find((v) => v.id === demande) ?? VOTES[0];
  const { oui } = vie.participation;
  return (
    <Bloc3D id="participation" fond="#0f7a4c" encre="#ffffff" flex="1.3 1 440px" rang={0}>
      <h2>Qui vient voter{INSECABLE}?</h2>
      <p className={marche.resume}>Sur 100 inscrits, combien ont voté</p>
      <Choix nom="Choisis une sorte de vote" options={VOTES} choisi={sorte.id} choisir={choisir} />
      <Parts titre={`Participation, ${sorte.nom}`} lignes={lignesDeParticipation(vie, sorte.id)} max={100} ecrire={(n) => nombre(n)} />
      {sorte.id === 'referendums' && (
        <p>
          Le oui a gagné les deux fois{INSECABLE}: {oui.map((o) => `${enPart(o.oui)} en ${o.annee}`).join(', ')}.
        </p>
      )}
      {sorte.id === 'presidentielles' ? <NotreCalcul p={vie.participation}>Les votants ÷ les inscrits.</NotreCalcul> : <Preuve p={vie.participation} />}
    </Bloc3D>
  );
}

const ORDRES = [
  { id: 'venus', nom: 'Ceux qui ont voté' },
  { id: 'premier', nom: 'Le score du premier' },
] as const;

function Departements({ departements: d }: Donnees) {
  const [demande, choisir] = useParametre('departements');
  const ordre = ORDRES.find((o) => o.id === demande) ?? ORDRES[0];
  const lignes = d.liste.toSorted((a, b) => b[ordre.id] - a[ordre.id]).map((l) => ({ nom: l.nom, detail: l.region, part: l[ordre.id] }));
  const moitie = Math.ceil(lignes.length / 2);
  const [haut, bas] = [lignes[0]!, lignes.at(-1)!];
  return (
    <Bloc3D id="departements" fond="#1b6f80" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>D'un département à l'autre, en 2025</h2>
      <Choix nom="Que comparer" options={ORDRES} choisi={ordre.id} choisir={choisir} />
      <p className={marche.resume} aria-live="polite">
        {ordre.id === 'venus' ? 'Sur 100 inscrits, combien ont voté' : 'Sur 100 voix, combien pour le candidat arrivé en tête'}
        {INSECABLE}: {nombre(haut.part)} à {haut.nom}, {nombre(bas.part)} à {bas.nom}.
      </p>
      <div className={famille.deux}>
        {[lignes.slice(0, moitie), lignes.slice(moitie)].map((moities, i) => (
          <div key={i}>
            <Parts titre={`${ordre.nom}, ${i ? 'la suite' : 'les plus hauts'}`} lignes={moities} max={100} ecrire={(n) => nombre(n, 1)} />
          </div>
        ))}
      </div>
      <p>
        {d.liste.length} départements sur 111{INSECABLE}: ceux dont l'annonce donnait les deux chiffres. Les autres{INSECABLE}: n.d.
      </p>
      <Preuve p={d} />
    </Bloc3D>
  );
}

const Electeurs = ({ electeurs }: Donnees) => (
  <Bloc3D id="electeurs" fond="#8f2a4a" encre="#ffffff" flex="1 1 360px" rang={1}>
    <h2>La liste électorale</h2>
    <strong className={culture.compte}>{nombre(electeurs.inscrits)}</strong>
    <p className={telephone.unite}>inscrits en juin 2025</p>
    <Faits
      lignes={[
        ['Femmes', nombre(electeurs.femmes)],
        ['Hommes', nombre(electeurs.hommes)],
        ["De plus que sur la liste d'avant", nombre(electeurs.nouveaux)],
        ['Lieux de vote', nombre(electeurs.lieux)],
        ['Bureaux de vote', nombre(electeurs.bureaux)],
        ['Inscrits par bureau', `environ ${nombre(electeurs.inscrits / electeurs.bureaux)}`],
      ]}
    />
    <p>L'âge des inscrits{INSECABLE}: n.d.</p>
    <Preuve p={electeurs} />
  </Bloc3D>
);

const REPONSES = { oui: 'Oui', anniversaire: 'Oui, si ton anniversaire est passé', non: 'Pas encore' };

function Age({ inscription, prochains }: Donnees) {
  const [saisie, setSaisie] = useState('2010');
  const naissance = lireNombre(saisie, 2026);
  const valable = naissance !== null && naissance >= 1900 ? naissance : null;
  return (
    <Bloc3D id="age" fond="#6d3a83" encre="#ffffff" flex="1 1 400px" rang={0}>
      <h2>Est-ce que tu pourras voter{INSECABLE}?</h2>
      <div className={`${population.age} ${styles.champ}`}>
        <Quantite nom="Ton année de naissance" valeur={saisie} max={2026} changer={setSaisie} />
      </div>
      <div aria-live="polite">
        <Faits lignes={prochains.votes.map((v) => [`${v.nom}, vers ${v.annee}`, valable === null ? 'n.d.' : REPONSES[peutVoter(valable, v.annee, inscription.age)]] as const)} />
      </div>
      <p>
        On vote à {inscription.age} ans, et seulement si on est inscrit. Pour t'inscrire, il fallait une de ces pièces en 2024{INSECABLE}:
      </p>
      <ul className={styles.pieces}>
        {inscription.pieces.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      <p>Aucune date officielle n'est donnée. Ces années suivent la durée des mandats, cinq ans.</p>
      <Preuve p={{ ...prochains, sources: [...prochains.sources, ...inscription.sources] }} />
    </Bloc3D>
  );
}

const Organisation = ({ organisation }: Donnees) => (
  <Bloc3D id="organisation" fond="#b8350f" encre="#ffffff" flex="1.1 1 420px" rang={1}>
    <h2>Qui organise les votes{INSECABLE}?</h2>
    <p className={marche.resume}>
      C'est en train de changer. La Commission électorale indépendante (CEI) a été dissoute le 6 mai 2026.
    </p>
    <Faits
      lignes={[
        ['Tenir la liste, ouvrir les bureaux', "l'administration, avec le ministère de l'Intérieur"],
        ['Compter les voix', 'une commission nationale de magistrats'],
        ['Donner le résultat final', 'le Conseil constitutionnel'],
        ['La mise à jour de la liste', 'suspendue pour le moment'],
      ]}
    />
    <p>C'est un projet de loi. Le gouvernement l'a adopté le 16 décembre 2026. Le Parlement doit encore le voter. Au même moment, les députés ont confirmé la fin de la CEI. Le droit de vote, l'âge et les conditions pour être candidat ne changent pas.</p>
    <Preuve p={organisation} />
  </Bloc3D>
);

export default function Elections() {
  const vie = use(lire());
  return (
    <PageSujet
      id="elections"
      titre={`Qui vote, et pour qui${INSECABLE}?`}
      phrase={"Les présidentielles, l'Assemblée, la participation, et ce qu'il faut pour voter."}
      sommaire={[
        ['presidentielles', 'Les présidentielles'],
        ['assemblee', "L'Assemblée"],
        ['participation', 'La participation'],
        ['departements', 'Par département'],
        ['age', 'Voter'],
        ['mots', 'Les mots compliqués'],
      ]}
      voisines={['qui-fait-quoi', 'demarches', 'population']}
      methode={
        <>
          <p>
            <b>Sans parti pris</b>{INSECABLE}: cette page donne des nombres, pas des avis. Elle ne cite aucun nom de personne, seulement les partis. L'ordre des places dans l'hémicycle ne veut rien dire.
          </p>
          <p>
            <b>Les sigles</b>{INSECABLE}: {SIGLES.map((s) => `${s.sigle}, ${s.nom}`).join('\u00a0; ')}. Le RDR et d'autres partis ont formé le RHDP. En 2015, il présentait déjà un candidat commun, soutenu aussi par le PDCI.
          </p>
          <p>
            <b>Les présidentielles</b>{INSECABLE}: les résultats sont lus sur Wikipédia, qui reprend les chiffres officiels. Celui de 2025 est recoupé dans la presse. Nous calculons la participation nous-mêmes. «{INSECABLE}Qui vient voter{INSECABLE}» commence en 1990, avec le retour de plusieurs partis. Pour 2020, «{INSECABLE}le reste{INSECABLE}» n'est pas expliqué par la source.
          </p>
          <p>
            <b>D'un département à l'autre</b>{INSECABLE}: les premiers résultats lus par la CEI les 26 et 27 octobre 2025, repris par l'Agence ivoirienne de presse. Ils sont provisoires, et le score à Dikodougou est une estimation de l'agence. Ces {vie.departements.liste.length} départements ne représentent pas tout le pays, où la moitié des inscrits a voté.
          </p>
          <p>
            <b>L'Assemblée</b>{INSECABLE}: nous comptons les sièges au lendemain du vote, puis après les votes refaits pour 2025. Pour 2011, une autre source donne 125 sièges au RDR et 8 à l'UDPCI. Des élus changent ensuite de parti.
          </p>
          <p>
            <b>Ce qui manque</b>{INSECABLE}: les résultats des autres départements et des communes, l'âge des électeurs et la participation aux législatives de 1995. Tu as un document{INSECABLE}? Dis-le-nous.
          </p>
        </>
      }
      sources={sourcesDesElections(vie)}
    >
      <Rangee>
        <Presidentielles {...vie} />
      </Rangee>
      <Rangee>
        <Assemblee {...vie} />
      </Rangee>
      <Partie id="voter" titre="Voter">
        <Rangee>
          <Participation {...vie} />
          <Electeurs {...vie} />
        </Rangee>
        <Rangee>
          <Departements {...vie} />
        </Rangee>
        <Rangee>
          <Age {...vie} />
          <Organisation {...vie} />
        </Rangee>
      </Partie>
      <Rangee>
        <Mots mots={MOTS} fond="#b8350f" />
      </Rangee>
    </PageSujet>
  );
}
