import { use, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { useParametre } from '../../app/useParametre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { Assemblee as Annee, Classement, ViePublique as Donnees } from '../../data/types';
import { derniereAnnee } from '../../domaines/nature';
import { enPart, nombre } from '../../domaines/outils';
import { MOTS, PARTIS, SIGLES, VOTES, hemicycle, lignesDeParticipation, majorite, peutVoter, resultatsComplets, venus } from '../../domaines/vie-publique';
import { Bloc3D } from '../../ui/Bloc3D';
import { Courbe } from '../../ui/Courbe';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import culture from '../Culture/Culture.module.css';
import { Choix, Faits } from '../Culture/Faits';
import economie from '../Economie/Economie.module.css';
import famille from '../Famille/Famille.module.css';
import { ListeSources } from '../ListeSources';
import marche from '../Marche/Marche.module.css';
import { NotreCalcul } from '../NotreCalcul';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { Quantite, lireNombre } from '../Quantite';
import telephone from '../Telephone/Telephone.module.css';
import { useAnnee } from '../annees';
import communs from '../pratique.module.css';
import { sourcesDeLaViePublique } from '../sources';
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

function Qui({ qui }: Donnees) {
  const [demande, choisir] = useParametre('sujet');
  const sujet = qui.sujets.find((s) => s.id === demande) ?? qui.sujets[0]!;
  return (
    <Bloc3D id="qui" fond="#f5b32a" encre="#2b1a2e" flex="1 1 100%" rang={0}>
      <h2>Qui s'occupe de quoi{INSECABLE}?</h2>
      <p className={marche.resume}>Touche un sujet. La réponse est celle de la loi.</p>
      <div className={telephone.deux}>
        <ul className={telephone.lieux} aria-label="Sujets">
          {qui.sujets.map((s) => (
            <li key={s.id}>
              <button type="button" aria-pressed={s.id === sujet.id} onClick={() => choisir(s.id)}>
                <span>{s.nom}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className={culture.edition}>
          <div aria-live="polite">
            <h3>{sujet.nom}</h3>
            <strong className={styles.reponse}>C'est {sujet.qui}</strong>
            <p className={telephone.unite}>{sujet.detail}</p>
          </div>
          <p>
            Le conseil municipal a de {qui.conseil_min} à {qui.conseil_max} élus, selon la taille de la commune. Ils choisissent le maire. Ils se réunissent au moins tous les trois mois, et tu peux venir écouter.
          </p>
        </div>
      </div>
      <Preuve p={qui} />
    </Bloc3D>
  );
}

function Locaux({ locaux }: Donnees) {
  const [demande, choisir] = useParametre('niveau');
  const niveau = locaux.niveaux.find((n) => n.id === demande) ?? locaux.niveaux[0]!;
  return (
    <Bloc3D id="locaux" fond="#1b6f80" encre="#ffffff" flex="1.3 1 440px" rang={0}>
      <h2>Qui dirige près de chez toi{INSECABLE}?</h2>
      <p className={marche.resume}>Après les votes de septembre 2023</p>
      <Choix nom="Choisis un niveau" options={locaux.niveaux} choisi={niveau.id} choisir={choisir} />
      <Parts titre={`${niveau.nom}, sur ${niveau.total}`} lignes={niveau.lignes.map((l) => ({ nom: l.avant === null ? l.nom : `${l.nom} (${l.avant} en ${niveau.avant})`, part: l.part }))} max={niveau.total} ecrire={(n) => `${n} sur ${niveau.total}`} />
      <p>{niveau.note}</p>
      <Preuve p={locaux} />
    </Bloc3D>
  );
}

const Naissances = ({ naissances }: Donnees) => (
  <Bloc3D id="naissances" fond="#8f2a4a" encre="#ffffff" flex="1 1 340px" rang={1}>
    <h2>Avoir un acte de naissance</h2>
    <p className={marche.resume}>Sur 100 enfants de moins de 5 ans, combien sont déclarés</p>
    <Parts titre="Enfants déclarés, sur 100" lignes={naissances.annees.map((a) => ({ nom: String(a.annee), part: a.part }))} max={100} ecrire={(n) => nombre(n)} />
    <Faits
      lignes={[
        ['En ville, en 2016', nombre(naissances.ville)],
        ['Au village, en 2016', nombre(naissances.village)],
      ]}
    />
    <p>
      <Link className={telephone.lien} to="/demarches">
        Quels papiers faut-il{INSECABLE}?
      </Link>
    </p>
    <Preuve p={naissances} />
  </Bloc3D>
);

function Confiance({ confiance }: Donnees) {
  const [ou, choisir] = useState<'pays' | 'ville' | 'village'>('pays');
  return (
    <Bloc3D id="confiance" fond="#1f57a4" encre="#ffffff" flex="1.3 1 440px" rang={0}>
      <h2>À qui les gens font-ils confiance{INSECABLE}?</h2>
      <p className={marche.resume}>Sur 100 adultes interrogés en janvier 2024</p>
      <Choix
        nom="Choisis où"
        options={[
          { id: 'pays', nom: 'Tout le pays' },
          { id: 'ville', nom: 'En ville' },
          { id: 'village', nom: 'Au village' },
        ]}
        choisi={ou}
        choisir={(id) => choisir(id as typeof ou)}
      />
      <Parts titre="Confiance, sur 100 adultes" lignes={confiance.institutions.map((i) => ({ nom: i.nom, part: i[ou] }))} max={100} ecrire={(n) => nombre(n)} />
      <Preuve p={confiance} />
    </Bloc3D>
  );
}

const rangDe = (c: Classement, avant: string) => (
  <>
    {c.rang}e sur {c.pays} pays
    <small>
      {c.avant_rang}e en {avant}
    </small>
  </>
);

const Ailleurs = ({ confiance, corruption, presse }: Donnees) => (
  <Bloc3D id="ailleurs" fond="#2b1a2e" encre="#ffffff" flex="1 1 380px" rang={1}>
    <h2>Libertés et honnêteté</h2>
    <Faits
      lignes={[
        ["Se sentent libres de dire ce qu'ils pensent", `${nombre(confiance.libre_parler)} sur 100`],
        ['Se sentent libres de choisir leur vote', `${nombre(confiance.libre_voter)} sur 100`],
        ['Sont satisfaits de la démocratie', `${nombre(confiance.satisfaits)} sur 100`],
        ['Trouvent que les députés les écoutent', `${nombre(confiance.ecoute)} sur 100`],
      ]}
    />
    <p>Des organisations comparent aussi les pays entre eux. Plus la note est haute, mieux c'est.</p>
    <Faits
      lignes={[
        [
          `Lutte contre la corruption, ${corruption.debut}`,
          <>
            {corruption.note} sur 100
            <small>{corruption.avant_note} en 2024</small>
          </>,
        ],
        ['Son rang', rangDe(corruption, '2024')],
        [
          `Liberté de la presse, ${presse.debut}`,
          <>
            {nombre(presse.note, 1)} sur 100
            <small>{nombre(presse.avant_note, 1)} en 2025</small>
          </>,
        ],
        ['Son rang', rangDe(presse, '2025')],
      ]}
    />
    <Preuve p={{ ...presse, fiabilite: 'C', sources: [...confiance.sources, ...corruption.sources, ...presse.sources] }} />
  </Bloc3D>
);

function Femmes({ femmes }: Donnees) {
  const fin = derniereAnnee(femmes);
  const { saisie, setSaisie, annee, consigne } = useAnnee(femmes.debut_serie, fin, null);
  const i = annee - femmes.debut_serie;
  const ecrire = (n: number | null | undefined) => (n == null ? 'n.d.' : nombre(n, 1));
  return (
    <Bloc3D id="femmes" fond="#0f7a4c" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Les femmes à l'Assemblée</h2>
      <div className={telephone.deux}>
        <div className={`${telephone.courbe} ${styles.courbe}`}>
          <p>
            Femmes sur 100 députés, de {femmes.debut_serie} à {fin}
          </p>
          <p className={telephone.legende}>
            <span>Côte d'Ivoire</span>
            <span>Monde</span>
          </p>
          <Courbe valeurs={femmes.valeurs} autre={femmes.monde} debut={femmes.debut_serie} annee={annee} min={0} max={30} reperes={[0, 10, 20, 30]} annees={[2000, 2010, 2020]} choisir={(x) => setSaisie(String(x))} />
        </div>
        <div className={culture.edition}>
          <div className={population.age}>
            <Quantite nom="Année" valeur={saisie} max={fin} changer={setSaisie} />
          </div>
          <div className={culture.edition} style={{ flex: 1 }} aria-live="polite">
            {consigne && <p>{consigne}</p>}
            <strong className={culture.compte}>{ecrire(femmes.valeurs[i])}</strong>
            <p className={telephone.unite}>femmes sur 100 députés</p>
            <Faits
              lignes={[
                ['Le monde, la même année', ecrire(femmes.monde[i])],
                ['En avril 2026', `${femmes.elues} femmes sur ${femmes.sieges} sièges`],
              ]}
            />
            <p>Depuis 2019, une loi demande au moins {femmes.candidates} femmes sur 100 candidats.</p>
          </div>
        </div>
      </div>
      <Preuve p={femmes} />
    </Bloc3D>
  );
}

const Mots = () => (
  <Bloc3D id="mots" fond="#b8350f" encre="#ffffff" flex="1 1 100%" rang={0}>
    <h2>Les mots compliqués</h2>
    <dl className={economie.mots}>
      {MOTS.map((m) => (
        <div key={m.id} id={m.id}>
          <dt>{m.nom}</dt>
          <dd>{m.texte}</dd>
        </div>
      ))}
    </dl>
  </Bloc3D>
);

export default function ViePublique() {
  const vie = use(lire());
  useAncre();
  return (
    <Cadre pleinEcran>
      <title>{`Vie publique et élections · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Vie publique et élections</h1>
            <p>Qui vote, qui décide, et de quoi.</p>
            <p className={population.sauts}>
              <a href="#voter">Voter</a>
              <a href="#pres">Près de chez toi</a>
              <a href="#gens">Ce que pensent les gens</a>
              <a href="#mots">Les mots compliqués</a>
            </p>
          </div>
          <div className={prix.caisses}>
            <Presidentielles {...vie} />
          </div>
          <div className={prix.caisses}>
            <Assemblee {...vie} />
          </div>
          <section id="voter" className={population.evolution}>
            <h2>Voter</h2>
            <div className={prix.caisses}>
              <Participation {...vie} />
              <Electeurs {...vie} />
            </div>
            <div className={prix.caisses}>
              <Departements {...vie} />
            </div>
            <div className={prix.caisses}>
              <Age {...vie} />
              <Organisation {...vie} />
            </div>
          </section>
          <section id="pres" className={population.evolution}>
            <h2>Près de chez toi</h2>
            <div className={prix.caisses}>
              <Qui {...vie} />
            </div>
            <div className={prix.caisses}>
              <Locaux {...vie} />
              <Naissances {...vie} />
            </div>
          </section>
          <section id="gens" className={population.evolution}>
            <h2>Ce que pensent les gens</h2>
            <div className={prix.caisses}>
              <Confiance {...vie} />
              <Ailleurs {...vie} />
            </div>
            <div className={prix.caisses}>
              <Femmes {...vie} />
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
                <b>Qui s'occupe de quoi</b>{INSECABLE}: c'est la loi de 2003. Elle confiait les lycées et les hôpitaux généraux aux départements. Depuis 2011, il n'y a plus que les régions et les communes{INSECABLE}: nous écrivons donc «{INSECABLE}la région{INSECABLE}». Dans la vie de tous les jours, l'État s'en charge encore souvent.
              </p>
              <p>
                <b>La confiance</b>{INSECABLE}: Afrobarometer a interrogé {nombre(vie.confiance.personnes)} adultes, à 3 points près. Nous additionnons ceux qui font confiance «{INSECABLE}partiellement{INSECABLE}» et «{INSECABLE}beaucoup{INSECABLE}». La question a été posée avant la fin de la Commission électorale.
              </p>
              <p>
                <b>Les classements</b>{INSECABLE}: la note de corruption vient de Transparency International, celle de la presse de Reporters sans frontières. Elles reposent surtout sur des avis d'experts et de journalistes.
              </p>
              <p>
                <b>Ce qui manque</b>{INSECABLE}: les résultats des autres départements et des communes, l'âge des électeurs, la participation aux législatives de 1995, les actes de naissance depuis 2016. Tu as un document{INSECABLE}? Dis-le-nous. Projet indépendant, sans lien avec un parti.
              </p>
            </div>
            <ListeSources sources={sourcesDeLaViePublique(vie)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
