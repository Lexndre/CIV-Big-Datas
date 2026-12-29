import { use, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { useParametre } from '../../app/useParametre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { PrixOfficiels, Travail as Donnees } from '../../data/types';
import { taux } from '../../domaines/education';
import { francs, nombre } from '../../domaines/outils';
import { METIERS, MOTS, classerRegions, creationsParAn, totalDe } from '../../domaines/travail';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Courbe } from '../../ui/Courbe';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import economie from '../Economie/Economie.module.css';
import education from '../Education/Education.module.css';
import { ListeSources } from '../ListeSources';
import marche from '../Marche/Marche.module.css';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { Quantite, lireNombre } from '../Quantite';
import { Lignes, useAnnee } from '../annees';
import communs from '../pratique.module.css';
import { sourcesDuTravail } from '../sources';
import { LaPaie } from './Paie';
import styles from './Travail.module.css';

type Smig = PrixOfficiels['smig'];

let lecture: Promise<{ travail: Donnees; smig: Smig }> | null = null;
const lire = () => (lecture ??= Promise.all([charger('travail'), charger('prix-officiels')]).then(([travail, { smig }]) => ({ travail, smig })));

const SALAIRE_MAX = 100_000_000;
const REGION_PAR_DEFAUT = 'abidjan';
const COLONNES = `${population.courbes} ${education.trois} ${education.rentree}`;
const TROIS_LISTES = `${education.trois} ${styles.titres}`;

function Emploi({ emploi }: Donnees) {
  const [hommes, femmes] = emploi.sexes;
  return (
    <Bloc3D id="emploi" fond="#1f57a4" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Qui travaille{INSECABLE}?</h2>
      <div className={population.total}>
        <GrosChiffre taille={54}>{`${nombre(emploi.personnes, 1)}${INSECABLE}millions`}</GrosChiffre>
        <p className={prix.periode}>
          de personnes ont un emploi. C'est {nombre(emploi.part)} personnes sur 100 à partir de 16 ans{INSECABLE}: {nombre(hommes!.part)} chez les hommes, {nombre(femmes!.part)} chez les femmes.
        </p>
      </div>
      <div className={TROIS_LISTES}>
        <div>
          <h3>À quel âge</h3>
          <p>Sur 100 personnes de cet âge</p>
          <Parts titre="À quel âge" lignes={emploi.ages} max={100} ecrire={nombre} />
        </div>
        <div>
          <h3>Dans quoi</h3>
          <p>Sur 100 personnes qui travaillent</p>
          <Parts titre="Dans quoi" lignes={emploi.branches} max={100} ecrire={nombre} />
        </div>
        <div>
          <h3>Comment</h3>
          <p>Sur 100 aussi, plusieurs réponses possibles</p>
          <Parts
            titre="Comment"
            lignes={[
              { nom: 'Emploi informel', part: emploi.informel },
              { nom: 'À son compte', part: emploi.statuts[0]!.part },
              { nom: 'Salarié', part: emploi.salaries },
              { nom: 'Plusieurs emplois', part: emploi.deux_emplois },
            ]}
            max={100}
            ecrire={nombre}
          />
        </div>
      </div>
      <Preuve p={emploi} />
    </Bloc3D>
  );
}

function Chomage({ chomage }: Donnees) {
  const { elargi, groupes } = chomage;
  const max = Math.max(...groupes.map((g) => g.taux));
  const lignes = groupes.map((g) => ({ nom: g.nom, part: g.taux }));
  return (
    <Bloc3D id="chomage" fond="#b8350f" encre="#ffffff" flex="1 1 400px" rang={1}>
      <h2>Qui cherche sans trouver{INSECABLE}?</h2>
      <div className={population.total}>
        <GrosChiffre taille={54}>{taux(chomage.taux)}</GrosChiffre>
        <p className={prix.periode}>
          de chômage, à {nombre(chomage.marge, 1)} point près. C'est peu, car une heure payée dans la semaine suffit pour ne plus être compté.
        </p>
      </div>
      <p>
        Certains veulent travailler mais ne cherchent pas, ou ne sont pas libres dans les quinze jours. Avec eux, on arrive à {taux(elargi.ensemble)}{INSECABLE}: {taux(elargi.hommes)} chez les hommes, {taux(elargi.femmes)} chez les femmes.
      </p>
      <Parts titre="Chômage par groupe" lignes={lignes} max={max} ecrire={taux} />
      <Preuve p={chomage} />
    </Bloc3D>
  );
}

const Trimestres = ({ periodes }: Donnees) => (
  <Bloc3D id="trimestres" fond="#1b6f80" encre="#ffffff" flex="1.2 1 400px" rang={2}>
    <h2>Ça va mieux ou moins bien{INSECABLE}?</h2>
    <p className={marche.resume}>D'un trimestre à l'autre, le chômage bouge trop peu pour conclure. Compare plutôt avec les mêmes mois de l'année d'avant.</p>
    <table className={styles.trimestres}>
      <thead>
        <tr>
          <th scope="col">Période</th>
          <th scope="col">Au travail</th>
          <th scope="col">Chômage</th>
        </tr>
      </thead>
      <tbody>
        {periodes.liste.toReversed().map((p) => (
          <tr key={p.date}>
            <th scope="row">{p.nom}</th>
            <td>{taux(p.emploi)}</td>
            <td>{taux(p.chomage)}</td>
          </tr>
        ))}
      </tbody>
    </table>
    <Preuve p={periodes} />
  </Bloc3D>
);

function Metiers({ metiers, depart }: Donnees & { depart: string | null }) {
  const debut = metiers.debut_serie;
  const fin = debut + metiers.agriculture.length - 1;
  const { saisie, setSaisie, annee, consigne } = useAnnee(debut, fin, depart);
  const axe = { debut, annee, annees: [1995, 2005, 2015, 2025], choisir: (n: number) => setSaisie(String(n)), min: 0, max: 60, reperes: [0, 30, 60] };
  return (
    <Bloc3D id="metiers" fond="#6d3a83" encre="#ffffff" flex="1 1 100%" rang={0}>
      <div className={population.age}>
        <h2>Les métiers changent-ils{INSECABLE}?</h2>
        <Quantite nom="Année" valeur={saisie} max={fin} changer={setSaisie} />
      </div>
      <div aria-live="polite">
        <p className={marche.resume}>{consigne ?? `Sur 100 personnes qui travaillaient en ${annee}. Touche une courbe pour changer d'année.`}</p>
        <div className={COLONNES}>
          {METIERS.map(({ id, nom, detail }) => (
            <div key={id} className={education.examen}>
              <h3>
                {nom} <b>{nombre(metiers[id][annee - debut]!)}</b>
              </h3>
              <p>{detail}</p>
              <Courbe {...axe} valeurs={metiers[id]} />
              <Lignes
                lignes={[
                  [`En ${debut}`, nombre(metiers[id][0]!)],
                  [`En ${fin}`, nombre(metiers[id].at(-1)!)],
                ]}
              />
            </div>
          ))}
        </div>
      </div>
      <Preuve p={metiers} />
    </Bloc3D>
  );
}

function Salaires({ salaires, smig }: Donnees & { smig: Smig }) {
  const lignes = [
    ...salaires.categories.map((c) => ({ nom: `Fonctionnaire, catégorie ${c.nom}`, part: c.montant })),
    { nom: 'Le plus petit salaire de fonctionnaire', part: salaires.minimum },
    { nom: 'Le SMIG, dans le privé', part: smig.montant },
  ];
  return (
    <Bloc3D id="salaires" fond="#0f7a4c" encre="#ffffff" flex="1.6 1 480px" rang={0}>
      <h2>Par mois, avant les retenues</h2>
      <p className={marche.resume}>
        Un fonctionnaire gagne {francs(salaires.moyen)} en moyenne. La moitié gagne moins de {francs(salaires.median)}.
      </p>
      <Parts titre="Salaires par mois" lignes={lignes} max={lignes[0]!.part} ecrire={francs} />
      <p>L'État ne publie pas les salaires du privé. Des estimations sont plus bas.</p>
      <Preuve p={salaires} />
    </Bloc3D>
  );
}

function TonSalaire({ salaires, smig }: Donnees & { smig: Smig }) {
  const [saisie, setSaisie] = useState('150000');
  const salaire = lireNombre(saisie, SALAIRE_MAX) || smig.montant;
  const manque = smig.montant - salaire;
  return (
    <Bloc3D id="ton-salaire" fond="#f5b32a" encre="#2b1a2e" flex="1 1 300px" rang={1}>
      <h2>Et toi{INSECABLE}?</h2>
      <div className={economie.valeur}>
        <Quantite nom="Ton salaire brut par mois" valeur={saisie} max={SALAIRE_MAX} changer={setSaisie} />
      </div>
      <div className={population.total} aria-live="polite">
        <GrosChiffre taille={54}>{manque > 0 ? `− ${francs(manque)}` : `${nombre(salaire / smig.montant, 1)} fois`}</GrosChiffre>
        <p className={prix.periode}>
          {manque > 0 ? `Il manque cette somme pour atteindre le SMIG, ${francs(smig.montant)} par mois.` : `le SMIG, avec ${francs(salaire)} par mois.`}
        </p>
      </div>
      <div className={`${education.examen} ${education.rentree} ${styles.remplir}`} aria-live="polite">
        <Lignes
          lignes={[
            ['En un an', francs(salaire * 12)],
            ["Face au salaire médian de l'État", `${nombre((salaire / salaires.median) * 100)}${INSECABLE}%`],
            ["Face au plus petit salaire de l'État", `${nombre((salaire / salaires.minimum) * 100)}${INSECABLE}%`],
          ]}
        />
      </div>
      <p>Rien n'est enregistré ni envoyé.</p>
      <Preuve p={smig} />
    </Bloc3D>
  );
}

function Entreprises({ entreprises }: Donnees) {
  const { total, formelles, emplois, ventes, femmes, jeunes } = entreprises;
  const balances = [
    { nom: 'Les entreprises', detail: `${nombre(total)} en tout`, formelles, informelles: total - formelles },
    { nom: 'Les emplois', detail: `${nombre(totalDe(emplois))} dans ces entreprises`, ...emplois },
    { nom: 'Les ventes', detail: `${nombre(totalDe(ventes))} milliards de francs par an`, ...ventes },
  ];
  return (
    <Bloc3D id="entreprises" fond="#8f2a4a" encre="#ffffff" flex="1.9 1 520px" rang={0}>
      <h2>Beaucoup de petites, peu de grandes</h2>
      <p className={marche.resume}>
        Une entreprise formelle est enregistrée et tient une vraie comptabilité. Elles sont rares, mais presque toutes les ventes passent par elles.
      </p>
      <ul className={economie.legende}>
        <li>
          <i className={economie.agriculture} aria-hidden="true" /> Formelles
        </li>
        <li>
          <i className={economie.services} aria-hidden="true" /> Informelles
        </li>
      </ul>
      <ul className={styles.balances}>
        {balances.map((b) => {
          const part = (b.formelles / totalDe(b)) * 100;
          return (
            <li key={b.nom}>
              {b.nom} <small>{b.detail}</small>
              <div className={economie.pile}>
                <span className={economie.agriculture} style={{ flex: part }}>
                  <span className={economie.cache}>Formelles, sur 100{INSECABLE}: </span>
                  {nombre(part)}
                </span>
                <span className={economie.services} style={{ flex: 100 - part }}>
                  <span className={economie.cache}>Informelles, sur 100{INSECABLE}: </span>
                  {nombre(100 - part)}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
      <p>
        Sur 100 entreprises qui ont répondu, {nombre(femmes)} sont dirigées par une femme et {nombre(jeunes)} par quelqu'un de 40 ans ou moins.
      </p>
      <Preuve p={entreprises} />
    </Bloc3D>
  );
}

function Creations(travail: Donnees) {
  const annees = creationsParAn(travail).toReversed();
  const derniere = annees[0]!;
  const max = Math.max(...annees.map((a) => a.nombre ?? 0));
  return (
    <Bloc3D id="creations" fond="#1f57a4" encre="#ffffff" flex="1 1 300px" rang={1}>
      <h2>Combien se créent par an{INSECABLE}?</h2>
      <div className={population.total}>
        <GrosChiffre taille={54}>{nombre(derniere.nombre!)}</GrosChiffre>
        <p className={prix.periode}>entreprises enregistrées en {derniere.annee}, soit {nombre(derniere.nombre! / 365)} par jour.</p>
      </div>
      <Parts titre="Entreprises créées par an" lignes={annees.map((a) => ({ nom: String(a.annee), part: a.nombre ?? 0 }))} max={max} ecrire={(n) => (n ? nombre(n) : 'n.d.')} />
      <Preuve p={travail.creations} />
    </Bloc3D>
  );
}

function Secteurs({ entreprises }: Donnees) {
  const { secteurs } = entreprises;
  const max = secteurs[0]!.entreprises;
  return (
    <Bloc3D id="secteurs" fond="#f5b32a" encre="#2b1a2e" flex="1.3 1 520px" rang={0}>
      <h2 id="secteurs-titre">Que font les entreprises{INSECABLE}?</h2>
      <p className={marche.resume}>Leur nombre par secteur. Le commerce en compte plus que tous les autres réunis.</p>
      <ol className={`${population.rang} ${styles.secteurs}`} aria-labelledby="secteurs-titre">
        {secteurs.map((s) => (
          <li key={s.nom}>
            <span>{s.nom}</span>
            <b>{nombre(s.entreprises)}</b>
            <i aria-hidden="true">
              <i style={{ width: `${(s.entreprises / max) * 100}%` }} />
            </i>
          </li>
        ))}
      </ol>
      <Preuve p={entreprises} />
    </Bloc3D>
  );
}

const Activites = ({ entreprises }: Donnees) => (
  <Bloc3D id="activites" fond="#0f7a4c" encre="#ffffff" flex="1 1 400px" rang={1}>
    <h2>Les dix petites activités les plus courantes</h2>
    <p className={marche.resume}>Entreprises informelles, avec leurs ventes par mois. Ce n'est pas le bénéfice.</p>
    <table className={styles.trimestres}>
      <thead>
        <tr>
          <th scope="col">Activité</th>
          <th scope="col">Nombre</th>
          <th scope="col">Ventes en F</th>
        </tr>
      </thead>
      <tbody>
        {entreprises.activites.map((a) => (
          <tr key={a.nom}>
            <th scope="row">{a.nom}</th>
            <td>{nombre(a.entreprises)}</td>
            <td>{nombre(a.ventes_mois)}</td>
          </tr>
        ))}
      </tbody>
    </table>
    <Preuve p={entreprises} />
  </Bloc3D>
);

function Regions(travail: Donnees) {
  const { entreprises } = travail;
  const { regions } = entreprises;
  const [choix, choisir] = useParametre('region');
  const region = regions.find((r) => r.id === choix) ?? regions.find((r) => r.id === REGION_PAR_DEFAUT)!;
  const rangees = classerRegions(travail);
  const max = rangees[0]!.pour_mille;
  const total = totalDe(region);
  return (
    <>
      <Bloc3D id="region" fond="#1b6f80" encre="#ffffff" flex="1 1 340px" rang={0}>
        <label className={marche.ville}>
          <span>Ta région</span>
          <select value={region.id} onChange={(e) => choisir(e.target.value)}>
            {regions
              .toSorted((a, b) => a.nom.localeCompare(b.nom, 'fr'))
              .map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nom}
                </option>
              ))}
          </select>
        </label>
        <div className={population.total} aria-live="polite">
          <GrosChiffre taille={54}>{nombre(total)}</GrosChiffre>
          <p className={prix.periode}>
            entreprises, soit {taux((total / entreprises.total) * 100)} de celles du pays.
          </p>
        </div>
        <div className={`${education.examen} ${education.rentree} ${styles.remplir}`} aria-live="polite">
          <Lignes
            lignes={[
              ['Formelles', nombre(region.formelles)],
              ['Informelles', nombre(region.informelles)],
              [`Pour 1${INSECABLE}000 habitants`, nombre(region.pour_mille)],
              ['Rang dans le pays', `${rangees.filter((r) => r.pour_mille > region.pour_mille).length + 1} sur ${rangees.length}`],
            ]}
          />
        </div>
        <Preuve p={entreprises} />
      </Bloc3D>
      <Bloc3D id="densite" fond="#f5b32a" encre="#2b1a2e" flex="1.9 1 640px" rang={1}>
        <h2 id="densite-titre">Combien pour 1{INSECABLE}000 habitants{INSECABLE}?</h2>
        <ol className={`${population.rang} ${education.rang}`} aria-labelledby="densite-titre">
          {rangees.map((r) => (
            <li key={r.id} className={r === region ? population.ici : undefined}>
              <span>{r.nom}</span>
              <b>{r.pour_mille}</b>
              <i aria-hidden="true">
                <i style={{ width: `${(r.pour_mille / max) * 100}%` }} />
              </i>
            </li>
          ))}
        </ol>
      </Bloc3D>
    </>
  );
}

const Obstacles = ({ entreprises }: Donnees) => (
  <Bloc3D id="obstacles" fond="#b8350f" encre="#ffffff" flex="1 1 100%" rang={0}>
    <h2>Qu'est-ce qui les bloque{INSECABLE}?</h2>
    <p className={marche.resume}>Sur 100 entreprises, combien citent chaque problème. Elles pouvaient en citer plusieurs.</p>
    <div className={`${styles.deux} ${styles.titres}`}>
      <div>
        <h3>Entreprises formelles</h3>
        <Parts titre="Entreprises formelles" lignes={entreprises.obstacles.formelles} max={100} ecrire={nombre} />
      </div>
      <div>
        <h3>Entreprises informelles</h3>
        <Parts titre="Entreprises informelles" lignes={entreprises.obstacles.informelles} max={100} ecrire={nombre} />
      </div>
    </div>
    <Preuve p={entreprises} />
  </Bloc3D>
);

const Mots = () => (
  <Bloc3D id="mots" fond="#6d3a83" encre="#ffffff" flex="1 1 100%" rang={0}>
    <h2>Les mots compliqués</h2>
    <dl className={economie.mots}>
      {MOTS.map((m) => (
        <div key={m.id} id={m.id}>
          <dt>{m.nom}</dt>
          <dd>{m.texte.replace(' :', `${INSECABLE}:`)}</dd>
        </div>
      ))}
    </dl>
  </Bloc3D>
);

export default function Travail() {
  const { travail, smig } = use(lire());
  const [params] = useSearchParams();
  const annee = params.get('annee');
  useAncre();
  return (
    <Cadre pleinEcran>
      <title>{`Travail · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Le travail</h1>
            <p>L'emploi, les salaires et les entreprises.</p>
            <p className={population.sauts}>
              <a href="#paie">Les salaires</a>
              <a href="#les-entreprises">Les entreprises</a>
              <a href="#mots">Les mots compliqués</a>
            </p>
          </div>
          <div className={prix.caisses}>
            <Emploi {...travail} />
          </div>
          <div className={prix.caisses}>
            <Chomage {...travail} />
            <Trimestres {...travail} />
          </div>
          <div className={prix.caisses}>
            <Metiers key={annee} {...travail} depart={annee} />
          </div>
          <section id="paie" className={population.evolution}>
            <h2>Les salaires</h2>
            <div className={prix.caisses}>
              <Salaires {...travail} smig={smig} />
              <TonSalaire {...travail} smig={smig} />
            </div>
            <LaPaie {...travail} />
          </section>
          <section id="les-entreprises" className={population.evolution}>
            <h2>Les entreprises</h2>
            <div className={prix.caisses}>
              <Entreprises {...travail} />
              <Creations {...travail} />
            </div>
            <div className={prix.caisses}>
              <Secteurs {...travail} />
              <Activites {...travail} />
            </div>
            <div className={prix.caisses}>
              <Regions {...travail} />
            </div>
            <div className={prix.caisses}>
              <Obstacles {...travail} />
            </div>
          </section>
          <div className={prix.caisses}>
            <Mots />
          </div>
        </div>

        <div className={communs.fond}>
          <section id="methode" className={communs.section}>
            <h2>Méthode et sources</h2>
            <div className={communs.explications}>
              <p>
                <b>L'emploi et le chômage</b>{INSECABLE}: l'enquête de l'ANStat, l'agence des statistiques, menée chaque trimestre auprès d'un échantillon de ménages. Les chiffres du haut de la page vont de {travail.emploi.periode}. Par âge et par lieu, moins de gens répondent, donc la marge d'erreur est plus grande.
              </p>
              <p>
                <b>Deux chiffres du chômage</b>{INSECABLE}: tu liras parfois {taux(travail.metiers.chomage_bit)} au lieu de {taux(travail.chomage.taux)}. C'est le calcul du Bureau international du travail pour 2025, fait pour comparer les pays. Nous gardons l'enquête menée dans le pays.
              </p>
              <p>
                <b>Avant 2025</b>{INSECABLE}: les enquêtes de 2013-2014 et de 2019 n'interrogeaient pas les gens de la même façon. Ne lis pas une tendance entre elles et les trimestres récents.
              </p>
              <p>
                <b>Les métiers depuis {travail.metiers.debut_serie}</b>{INSECABLE}: des estimations du Bureau international du travail, publiées par la Banque mondiale. Il calcule les années sans enquête. L'ANStat trouve un peu moins d'agriculteurs que lui.
              </p>
              <p>
                <b>Les fonctionnaires</b>{INSECABLE}: les fiches de paie de l'État. Le compte réunit le salaire de base et les indemnités de transport, de logement et de résidence. Les autres primes n'y sont pas. Magistrats, préfets, diplomates, policiers et greffiers sont laissés de côté.
              </p>
              <p>
                <b>Les entreprises</b>{INSECABLE}: le recensement de 2024. Il ne compte ni les champs, ni les vendeurs ambulants, ni les gbakas et taxis non déclarés, ni les ventes en ligne, ni ceux qui travaillent sans local. C'est pourquoi il trouve bien moins d'emplois que l'enquête.
              </p>
              <p>
                <b>Les entreprises créées</b>{INSECABLE}: les bilans du CEPICI, le guichet où l'on enregistre une entreprise, lus dans la presse. Pour 2025, d'autres journaux écrivent {travail.creations.autres_bilans.map((n) => nombre(n)).join(' ou ')}. Pour 2024, nous n'avons pas de chiffre sûr. La fiche garde la note D.
              </p>
              <p>
                <b>Le privé</b>{INSECABLE}: un article de presse de juin 2026 donne ces fourchettes sans dire combien de salaires il a vus. Elles sont notées D. Prends-les pour situer un secteur, pas pour demander un salaire précis.
              </p>
              <p>
                <b>Ce qu'on retire de ta paie</b>{INSECABLE}: la retraite et l'assurance maladie. Le patron paie en plus sa part de retraite, les allocations des familles, la maternité et les accidents du travail. Ces trois dernières se calculent sur 70{INSECABLE}000{INSECABLE}F au plus.
              </p>
              <p>
                <b>Ce qui manque</b>{INSECABLE}: les salaires du privé, que l'ANStat annonce pour un prochain bulletin, et les salaires par métier. Projet indépendant, sans lien avec les services cités.
              </p>
            </div>
            <ListeSources sources={sourcesDuTravail(travail, smig)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
