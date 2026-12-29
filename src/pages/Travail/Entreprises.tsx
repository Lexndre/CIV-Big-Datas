import { use } from 'react';
import { chezToiDans, useChezToi } from '../../app/useChezToi';
import { useParametre } from '../../app/useParametre';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { Travail as Donnees } from '../../data/types';
import { motsDeLaPage } from '../../domaines/demenagements';
import { taux } from '../../domaines/education';
import { nombre } from '../../domaines/outils';
import { classerRegions, creationsParAn, MOTS, totalDe } from '../../domaines/travail';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Lignes } from '../annees';
import economie from '../Economie/Economie.module.css';
import education from '../Education/Education.module.css';
import marche from '../Marche/Marche.module.css';
import { PageSujet, Rangee } from '../PageSujet';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { sourcesDesEntreprises } from '../sources';
import styles from './Travail.module.css';

let lecture: Promise<Donnees> | null = null;
const lire = () => (lecture ??= charger('travail'));

const REGION_PAR_DEFAUT = 'abidjan';

function LesEntreprises({ entreprises }: Donnees) {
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
  const chezMoi = useChezToi();
  const [choix, choisir] = useParametre('region');
  const region = regions.find((r) => r.id === choix) ?? chezToiDans(chezMoi, regions) ?? regions.find((r) => r.id === REGION_PAR_DEFAUT)!;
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

export default function Entreprises() {
  const travail = use(lire());
  return (
    <PageSujet
      id="entreprises"
      titre={`Combien d'entreprises, et où${INSECABLE}?`}
      phrase={"Ce qu'elles font, où elles sont, combien naissent chaque année, et ce qui les freine."}
      sommaire={[
        ['entreprises', 'Le pays'],
        ['creations', 'Les nouvelles'],
        ['secteurs', 'Les secteurs'],
        ['region', 'Ta région'],
        ['obstacles', 'Ce qui freine'],
        ['mots', 'Les mots compliqués'],
      ]}
      voisines={['travail', 'economie', 'commerce-exterieur']}
      mots={motsDeLaPage('/entreprises', '/travail', MOTS)}
      methode={
        <>
          <p>
            <b>Les entreprises</b>{INSECABLE}: le recensement de 2024. Il ne compte ni les champs, ni les vendeurs ambulants, ni les gbakas et taxis non déclarés, ni les ventes en ligne, ni ceux qui travaillent sans local. C'est pourquoi il trouve bien moins d'emplois que l'enquête.
          </p>
          <p>
            <b>Les entreprises créées</b>{INSECABLE}: les bilans du CEPICI, le guichet où l'on enregistre une entreprise, lus dans la presse. Pour 2025, d'autres journaux écrivent {travail.creations.autres_bilans.map((n) => nombre(n)).join(' ou ')}. Pour 2024, nous n'avons pas de chiffre sûr. La fiche garde la note D.
          </p>
        </>
      }
      sources={sourcesDesEntreprises(travail)}
    >
      <Rangee>
        <LesEntreprises {...travail} />
        <Creations {...travail} />
      </Rangee>
      <Rangee>
        <Secteurs {...travail} />
        <Activites {...travail} />
      </Rangee>
      <Rangee>
        <Regions {...travail} />
      </Rangee>
      <Rangee>
        <Obstacles {...travail} />
      </Rangee>
    </PageSujet>
  );
}
