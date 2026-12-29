import { useState } from 'react';
import { chezToiDans, useChezToi } from '../../app/useChezToi';
import { useParametre } from '../../app/useParametre';
import { INSECABLE } from '../../contenu/format';
import type { Ecoles as Donnees } from '../../data/types';
import { anneeScolaire, classerRegions, elevesParClasse, NIVEAUX, type NiveauCompare } from '../../domaines/ecoles';
import { taux } from '../../domaines/education';
import { nombre } from '../../domaines/outils';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Courbe } from '../../ui/Courbe';
import marche from '../Marche/Marche.module.css';
import { NotreCalcul } from '../NotreCalcul';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { lireNombre, Quantite } from '../Quantite';
import styles from './Education.module.css';

const MILLION = 1_000_000;
/** En millions d'élèves. Chaque niveau a son échelle : la maternelle serait plate à côté du primaire. */
const ECHELLES = { maternelle: [0, 0.2, 0.4], primaire: [0, 3, 6], secondaire: [0, 2, 4] } as const;
const REGION_PAR_DEFAUT = 'abidjan';
/** Presque aucune école n'en a : elle reste dans la recherche et le catalogue. */
const TROP_RARE = 'Une salle multimédia';

function Rentree({ annees, depart }: Donnees & { depart: string | null }) {
  const { liste } = annees;
  const debut = liste[0]!.annee;
  const fin = liste.at(-1)!.annee;
  const [saisie, setSaisie] = useState(depart ?? String(fin));
  const lue = lireNombre(saisie, fin);
  const valable = lue !== null && lue >= debut;
  const rentree = valable ? lue : fin;
  const session = liste[rentree - debut]!;
  return (
    <Bloc3D id="rentree" fond="#6d3a83" encre="#ffffff" flex="1 1 100%" rang={0}>
      <div className={population.age}>
        <h2>Combien d'élèves{INSECABLE}?</h2>
        <Quantite nom="Rentrée" valeur={saisie} max={fin} changer={setSaisie} />
      </div>
      <div aria-live="polite">
        <p className={marche.resume}>
          {valable
            ? `Année scolaire ${anneeScolaire(rentree)}. Les courbes comptent en millions d'élèves, chacune avec son échelle.`
            : `Écris une année entre ${debut} et ${fin}. En attendant, voici ${fin}.`}
        </p>
        <div className={`${population.courbes} ${styles.trois} ${styles.rentree}`}>
          {NIVEAUX.map(({ id, nom, classes }) => {
            const n = session[id];
            const reperes = ECHELLES[id];
            return (
              <div key={id} className={styles.examen}>
                <h3>
                  {nom} <b>{nombre(n.eleves)}</b>
                </h3>
                <p>{classes}</p>
                <Courbe valeurs={liste.map((a) => a[id].eleves / MILLION)} debut={debut} annee={rentree} annees={[2010, 2015, 2020]} min={0} max={reperes[2]} reperes={reperes} choisir={(a) => setSaisie(String(a))} />
                <dl>
                  <div>
                    <dt>{id === 'secondaire' ? 'Établissements' : 'Écoles'}</dt>
                    <dd>{n.ecoles === null ? 'n.d.' : nombre(n.ecoles)}</dd>
                  </div>
                  <div>
                    <dt>Enseignants</dt>
                    <dd>{nombre(n.enseignants)}</dd>
                  </div>
                  <div>
                    <dt>Filles</dt>
                    <dd>{n.filles === null ? 'n.d.' : taux((100 * n.filles) / n.eleves)}</dd>
                  </div>
                  <div>
                    <dt>Élèves par enseignant</dt>
                    <dd>{nombre(n.eleves / n.enseignants)}</dd>
                  </div>
                </dl>
              </div>
            );
          })}
        </div>
      </div>
      <Preuve p={annees} />
    </Bloc3D>
  );
}

function Regions(ecoles: Donnees) {
  const { regions } = ecoles;
  const { liste, groupes } = regions;
  const chezMoi = useChezToi();
  const [choix, choisir] = useParametre('region');
  const [niveau, setNiveau] = useState<NiveauCompare>('primaire');
  const region = liste.find((r) => r.id === choix) ?? chezToiDans(chezMoi, liste) ?? liste.find((r) => r.id === REGION_PAR_DEFAUT)!;
  const rangees = classerRegions(ecoles, niveau);
  const max = elevesParClasse(rangees[0]!, niveau);
  return (
    <>
      <Bloc3D id="region" fond="#b8350f" encre="#ffffff" flex="1 1 340px" rang={1}>
        <label className={marche.ville}>
          <span>Ta région</span>
          <select value={region.id} onChange={(e) => choisir(e.target.value)}>
            {liste.map((r) => (
              <option key={r.id} value={r.id}>
                {r.nom}
              </option>
            ))}
          </select>
        </label>
        <p className={marche.resume} aria-live="polite">
          Environ {nombre(region.fin_primaire)} enfants sur 100 vont jusqu'au CM2. Dans le pays, {nombre(groupes.fin_primaire)}.
        </p>
        <table className={`${population.reperes} ${styles.direction}`} aria-live="polite">
          <thead>
            <tr>
              <th scope="col">Niveau</th>
              <th scope="col">Écoles</th>
              <th scope="col">Filles</th>
              <th scope="col">Élèves</th>
            </tr>
          </thead>
          <tbody>
            {NIVEAUX.map(({ id, nom }) => {
              const n = region[id];
              return (
                <tr key={id}>
                  <th scope="row">
                    {nom}
                    {id !== 'maternelle' && <small>{elevesParClasse(region, id)} par classe</small>}
                  </th>
                  <td>{nombre(n.ecoles)}</td>
                  <td>{taux((100 * n.filles) / n.eleves)}</td>
                  <td>{nombre(n.eleves)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <NotreCalcul p={regions}>
          Par classe, au collège et au lycée{INSECABLE}: les élèves ÷ les classes.
        </NotreCalcul>
      </Bloc3D>
      <Bloc3D id="remplies" fond="#f5b32a" encre="#2b1a2e" flex="1.9 1 640px" rang={2}>
        <div className={styles.titre}>
          <h2 id="remplies-titre">Combien d'élèves par classe{INSECABLE}?</h2>
          <div className={styles.choix} role="group" aria-label="Niveau">
            {NIVEAUX.map(
              ({ id, nom }) =>
                id !== 'maternelle' && (
                  <button key={id} type="button" aria-pressed={id === niveau} onClick={() => setNiveau(id)}>
                    {nom}
                  </button>
                ),
            )}
          </div>
        </div>
        <p className={marche.resume}>
          Dans le pays{INSECABLE}: {niveau === 'primaire' ? groupes.primaire : nombre(ecoles.annees.liste.at(-1)!.secondaire.eleves / groupes.secondaire)} élèves en moyenne.
        </p>
        <ol className={`${population.rang} ${styles.rang}`} aria-labelledby="remplies-titre">
          {rangees.map((r) => {
            const n = elevesParClasse(r, niveau);
            return (
              <li key={r.id} className={r === region ? population.ici : undefined}>
                <span>{r.nom}</span>
                <b>{n}</b>
                <i aria-hidden="true">
                  <i style={{ width: `${(n / max) * 100}%` }} />
                </i>
              </li>
            );
          })}
        </ol>
        {niveau === 'primaire' ? <Preuve p={regions} /> : <NotreCalcul p={regions}>Les élèves ÷ les classes.</NotreCalcul>}
      </Bloc3D>
    </>
  );
}

function Classes({ classes }: Donnees) {
  const max = Math.max(...classes.liste.map((c) => c.eleves));
  return (
    <Bloc3D id="classes" fond="#1b6f80" encre="#ffffff" flex="1.9 1 640px" rang={0}>
      <h2>Classe par classe</h2>
      <p className={marche.resume}>Le nombre d'élèves, de la petite section à la terminale. Il remonte en 3e et en terminale, les années d'examen, où l'on redouble plus.</p>
      <ol className={styles.classes}>
        {classes.liste.map((c) => (
          <li key={c.nom}>
            <span>{c.nom}</span>
            <b>{nombre(c.eleves)}</b>
            <i aria-hidden="true" style={{ width: `${(c.eleves / max) * 100}%` }} />
          </li>
        ))}
      </ol>
      <Preuve p={classes} />
    </Bloc3D>
  );
}

export function Lire({ lire }: Donnees) {
  const dernier = lire.liste.at(-1)!;
  return (
    <Bloc3D id="lire" fond="#1f57a4" encre="#ffffff" flex="1 1 340px" rang={1}>
      <h2>Qui sait lire et écrire{INSECABLE}?</h2>
      <div className={population.total}>
        <GrosChiffre taille={54}>{taux(dernier.ensemble)}</GrosChiffre>
        <p className={prix.periode}>
          des plus de 15{INSECABLE}ans en {dernier.annee}, et {taux(dernier.jeunes)} des 15 à 24{INSECABLE}ans
        </p>
      </div>
      <table className={`${population.reperes} ${styles.direction}`}>
        <thead>
          <tr>
            <th scope="col">Année</th>
            <th scope="col">Femmes</th>
            <th scope="col">Hommes</th>
            <th scope="col">Ensemble</th>
          </tr>
        </thead>
        <tbody>
          {lire.liste.map((l) => (
            <tr key={l.annee}>
              <th scope="row">{l.annee}</th>
              <td>{taux(l.femmes)}</td>
              <td>{taux(l.hommes)}</td>
              <td>{taux(l.ensemble)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={marche.resume}>
        En 2024-2025, {nombre(lire.apprenants)} personnes apprennent à lire dans {nombre(lire.centres)} centres d'alphabétisation. Deux sur trois sont des femmes.
      </p>
      <Preuve p={lire} />
    </Bloc3D>
  );
}

const Batiments = ({ batiments }: Donnees) => (
  <Bloc3D id="batiments" fond="#8f2a4a" encre="#ffffff" flex="1 1 100%" rang={0}>
    <h2>Que trouve-t-on dans une école primaire{INSECABLE}?</h2>
    <p className={marche.resume}>Sur 100 écoles, au village et en ville.</p>
    <ul className={styles.batiments}>
      {batiments.liste
        .filter((b) => b.nom !== TROP_RARE)
        .map((b) => (
          <li key={b.nom}>
            <h3>{b.nom}</h3>
            {(['village', 'ville'] as const).map((ou) => (
              <p key={ou}>
                <span>{ou === 'village' ? 'Village' : 'Ville'}</span>
                <i aria-hidden="true">
                  <i className={styles[ou]} style={{ width: `${b[ou]}%` }} />
                </i>
                <b>{nombre(b[ou])}</b>
              </p>
            ))}
          </li>
        ))}
    </ul>
    <Preuve p={batiments} />
  </Bloc3D>
);

export const Ecoles = ({ depart, ...donnees }: Donnees & { depart: string | null }) => (
  <section id="ecoles" className={`${population.evolution} ${styles.ecoles}`}>
    <h2>Écoles, élèves et enseignants</h2>
    <div className={prix.caisses}>
      <Rentree key={depart} {...donnees} depart={depart} />
    </div>
    <div className={`${prix.caisses} ${population.remplies}`}>
      <Regions {...donnees} />
    </div>
    <div className={prix.caisses}>
      <Classes {...donnees} />
      <Batiments {...donnees} />
    </div>
  </section>
);
