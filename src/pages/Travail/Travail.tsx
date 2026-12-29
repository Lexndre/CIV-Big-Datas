import { use, useState } from 'react';
import { useSearchParams } from 'react-router';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { PrixOfficiels, Travail as Donnees } from '../../data/types';
import { motsDeLaPage } from '../../domaines/demenagements';
import { taux } from '../../domaines/education';
import { francs, nombre } from '../../domaines/outils';
import { METIERS, MOTS } from '../../domaines/travail';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Courbe } from '../../ui/Courbe';
import { Lignes, useAnnee } from '../annees';
import economie from '../Economie/Economie.module.css';
import education from '../Education/Education.module.css';
import marche from '../Marche/Marche.module.css';
import { Mots } from '../Mots';
import { PageSujet, Partie, Rangee } from '../PageSujet';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { lireNombre, Quantite } from '../Quantite';
import { sourcesDuTravail } from '../sources';
import { LaPaie } from './Paie';
import styles from './Travail.module.css';

type Smig = PrixOfficiels['smig'];

let lecture: Promise<{ travail: Donnees; smig: Smig }> | null = null;

const lire = () => (lecture ??= Promise.all([charger('travail'), charger('prix-officiels')]).then(([travail, { smig }]) => ({ travail, smig })));

const SALAIRE_MAX = 100_000_000;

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

export default function Travail() {
  const { travail, smig } = use(lire());
  const [params] = useSearchParams();
  const annee = params.get('annee');
  return (
    <PageSujet
      id="travail"
      titre={`Qui travaille, et pour combien${INSECABLE}?`}
      phrase={"L'emploi, le chômage, et les salaires du public et du privé."}
      sommaire={[
        ['emploi', "L'emploi"],
        ['chomage', 'Le chômage'],
        ['metiers', 'Les métiers'],
        ['paie', 'Les salaires'],
        ['ta-paie', 'Ta paie'],
        ['mots', 'Les mots compliqués'],
      ]}
      voisines={['entreprises', 'metiers', 'smig']}
      methode={
        <>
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
            <b>Le privé</b>{INSECABLE}: un article de presse de juin 2026 donne ces fourchettes sans dire combien de salaires il a vus. Elles sont notées D. Prends-les pour situer un secteur, pas pour demander un salaire précis.
          </p>
          <p>
            <b>Ce qu'on retire de ta paie</b>{INSECABLE}: la retraite et l'assurance maladie. Le patron paie en plus sa part de retraite, les allocations des familles, la maternité et les accidents du travail. Ces trois dernières se calculent sur 70{INSECABLE}000{INSECABLE}F au plus.
          </p>
          <p>
            <b>Ce qui manque</b>{INSECABLE}: les salaires du privé, que l'ANStat annonce pour un prochain bulletin, et les salaires par métier.
          </p>
        </>
      }
      sources={sourcesDuTravail(travail, smig)}
    >
      <Rangee>
        <Emploi {...travail} />
      </Rangee>
      <Rangee>
        <Chomage {...travail} />
        <Trimestres {...travail} />
      </Rangee>
      <Rangee>
        <Metiers key={annee} {...travail} depart={annee} />
      </Rangee>
      <Partie id="paie" titre="Les salaires">
        <Rangee>
          <Salaires {...travail} smig={smig} />
          <TonSalaire {...travail} smig={smig} />
        </Rangee>
        <LaPaie {...travail} />
      </Partie>
      <Rangee>
        <Mots mots={motsDeLaPage('/travail', '/travail', MOTS)} fond="#6d3a83" />
      </Rangee>
    </PageSujet>
  );
}
