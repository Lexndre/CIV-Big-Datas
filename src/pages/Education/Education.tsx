import { use, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { useParametre } from '../../app/useParametre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { Education as Donnees } from '../../data/types';
import { EXAMENS, classer, taux, toutesLesSessions, type IdExamen } from '../../domaines/education';
import { nombre } from '../../domaines/outils';
import { Bloc3D } from '../../ui/Bloc3D';
import { Courbe } from '../../ui/Courbe';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import { ListeSources } from '../ListeSources';
import marche from '../Marche/Marche.module.css';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { Quantite, lireNombre } from '../Quantite';
import communs from '../pratique.module.css';
import { sourcesDeLEducation } from '../sources';
import { Apres } from './Apres';
import { Ecoles } from './Ecoles';
import styles from './Education.module.css';

const preparer = async () => ({ education: await charger('education'), ecoles: await charger('ecoles') });
let lecture: ReturnType<typeof preparer> | null = null;
const lire = () => (lecture ??= preparer());

const DIRECTION_PAR_DEFAUT = 'abidjan-1';

function Annee({ depart, ...education }: Donnees & { depart: string | null }) {
  const sessions = toutesLesSessions(education);
  const debut = sessions[0]!.annee;
  const fin = sessions.at(-1)!.annee;
  const [saisie, setSaisie] = useState(depart ?? String(fin));
  const lue = lireNombre(saisie, fin);
  const valable = lue !== null && lue >= debut;
  const annee = valable ? lue : fin;
  const session = sessions[annee - debut]!;
  return (
    <Bloc3D id="annee" fond="#1f57a4" encre="#ffffff" flex="1 1 100%" rang={0}>
      <div className={population.age}>
        <h2>L'année de ton examen</h2>
        <Quantite nom="Année" valeur={saisie} max={fin} changer={setSaisie} />
      </div>
      <div aria-live="polite">
        <p className={marche.resume}>
          {!valable
            ? `Écris une année entre ${debut} et ${fin}. En attendant, voici ${fin}.`
            : (session.note ?? `Sur 100 élèves présents en ${annee}, combien ont réussi${INSECABLE}? Touche une courbe pour changer d'année.`)}
        </p>
        <div className={`${population.courbes} ${styles.trois}`}>
          {EXAMENS.map(({ id, nom, fin: moment }) => {
            const r = session[id];
            return (
              <div key={id} className={styles.examen}>
                <h3>
                  {nom} <b>{r ? taux(r.taux) : 'n.d.'}</b>
                </h3>
                <p>{moment}</p>
                <Courbe valeurs={sessions.map((s) => s[id]?.taux ?? null)} debut={debut} annee={annee} annees={[1960, 1980, 2000, 2020]} min={0} max={100} reperes={[0, 50, 100]} choisir={(a) => setSaisie(String(a))} />
                <dl>
                  <div>
                    <dt>Filles</dt>
                    <dd>{r?.filles ? taux(r.filles) : 'n.d.'}</dd>
                  </div>
                  <div>
                    <dt>Garçons</dt>
                    <dd>{r?.garcons ? taux(r.garcons) : 'n.d.'}</dd>
                  </div>
                  <div>
                    <dt>Admis</dt>
                    <dd>{r?.admis ? nombre(r.admis) : 'n.d.'}</dd>
                  </div>
                  <div>
                    <dt>Présents</dt>
                    <dd>{r?.presents ? nombre(r.presents) : 'n.d.'}</dd>
                  </div>
                </dl>
              </div>
            );
          })}
        </div>
      </div>
      <Preuve p={annee < education.sessions.liste[0]!.annee ? education.anciennes : education.sessions} />
    </Bloc3D>
  );
}

function Directions(education: Donnees) {
  const { directions } = education;
  const [choix, choisir] = useParametre('direction');
  const [examen, setExamen] = useState<IdExamen>('bac');
  const { liste } = directions;
  const direction = liste.find((d) => d.id === choix) ?? liste.find((d) => d.id === DIRECTION_PAR_DEFAUT)!;
  const rangees = classer(education, examen);
  return (
    <>
      <Bloc3D id="direction" fond="#0f7a4c" encre="#ffffff" flex="1 1 340px" rang={1}>
        <label className={marche.ville}>
          <span>Ta direction régionale</span>
          <select value={direction.id} onChange={(e) => choisir(e.target.value)}>
            {liste.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nom}
              </option>
            ))}
          </select>
        </label>
        <p className={marche.resume}>Taux de réussite en {directions.annee}.</p>
        <table className={`${population.reperes} ${styles.direction}`} aria-live="polite">
          <thead>
            <tr>
              <th scope="col">Examen</th>
              <th scope="col">Filles</th>
              <th scope="col">Garçons</th>
              <th scope="col">Ensemble</th>
            </tr>
          </thead>
          <tbody>
            {EXAMENS.map(({ id, nom }) => {
              const r = direction[id];
              const rang = classer(education, id).indexOf(direction) + 1;
              return (
                <tr key={id}>
                  <th scope="row">
                    {nom}
                    <small>
                      {rang === 1 ? '1re' : `${rang}e`} sur {liste.length}
                    </small>
                    <small>{nombre(r.admis!)} admis</small>
                  </th>
                  <td>{taux(r.filles!)}</td>
                  <td>{taux(r.garcons!)}</td>
                  <td>{taux(r.taux)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <Preuve p={directions} />
      </Bloc3D>
      <Bloc3D id="directions" fond="#f5b32a" encre="#2b1a2e" flex="1.9 1 640px" rang={2}>
        <div className={styles.titre}>
          <h2 id="directions-titre">Où réussit-on le plus{INSECABLE}?</h2>
          <div className={styles.choix} role="group" aria-label="Examen">
            {EXAMENS.map(({ id, nom }) => (
              <button key={id} type="button" aria-pressed={id === examen} onClick={() => setExamen(id)}>
                {nom}
              </button>
            ))}
          </div>
        </div>
        <ol className={`${population.rang} ${styles.rang}`} aria-labelledby="directions-titre">
          {rangees.map((d) => (
            <li key={d.id} className={d === direction ? population.ici : undefined}>
              <span>{d.nom}</span>
              <b>{taux(d[examen].taux)}</b>
              <i aria-hidden="true">
                <i style={{ width: `${d[examen].taux}%` }} />
              </i>
            </li>
          ))}
        </ol>
      </Bloc3D>
    </>
  );
}

export default function Education() {
  const { education: donnees, ecoles } = use(lire());
  const [params] = useSearchParams();
  const annee = params.get('annee');
  useAncre();
  return (
    <Cadre pleinEcran>
      <title>{`Éducation · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>L'école, du CP1 au bac</h1>
            <p>Les résultats aux examens depuis 1960.</p>
            <p className={population.sauts}>
              <a href="#ecoles">Écoles, élèves et enseignants</a>
              <a href="#region">Ta région</a>
              <a href="#apres">Université et bourses</a>
            </p>
          </div>
          <div className={prix.caisses}>
            <Annee key={annee} {...donnees} depart={annee} />
          </div>
          <div className={`${prix.caisses} ${population.remplies}`}>
            <Directions {...donnees} />
          </div>
          <Ecoles {...ecoles} depart={params.get('rentree')} />
          <Apres {...donnees} />
        </div>

        <div className={communs.fond}>
          <section id="methode" className={communs.section}>
            <h2>Méthode et sources</h2>
            <div className={communs.explications}>
              <p>
                <b>Taux de réussite</b>{INSECABLE}: le nombre d'admis divisé par le nombre d'élèves présents à l'examen. Ceux qui se sont inscrits sans venir ne comptent pas.
              </p>
              <p>
                <b>Depuis 2013</b>{INSECABLE}: les chiffres viennent des brochures du ministère de l'Éducation nationale, et de la presse pour 2019, 2024 et 2026. Nous avons refait la division chaque fois que les admis et les présents sont connus. Tout remonte au même ministère, donc la fiche garde la note C.
              </p>
              <p>
                <b>De 1960 à 2012</b>{INSECABLE}: une liste publiée par la presse en 2012, d'après le ministère. Nous n'avons pas retrouvé le document d'origine. Pour le bac, les listes de presse ne s'accordent pas en 1970, 2010, 2011 et 2012. Prends ces années comme un ordre de grandeur.
              </p>
              <p>
                <b>En 2011 et 2012</b>{INSECABLE}: les chiffres du CEPE et du BEPC ont été annoncés avant la fin de toutes les délibérations, ou diffèrent d'un article à l'autre.
              </p>
              <p>
                <b>Filles et garçons en 2023</b>{INSECABLE}: le résumé du ministère les a échangés. Nous suivons son tableau détaillé, que la presse confirme.
              </p>
              <p>
                <b>Comparer les années</b>{INSECABLE}: les épreuves et les règles changent. Un taux qui monte ne dit pas à lui seul que le niveau monte.
              </p>
              <p>
                <b>Directions régionales</b>{INSECABLE}: le ministère partage le pays en {donnees.directions.liste.length} directions, qui ne suivent pas toujours les régions. Abidjan en compte quatre et Bouaké deux.
              </p>
              <p>
                <b>Écoles, élèves, enseignants</b>{INSECABLE}: le comptage du ministère, chaque année, dans les écoles publiques, privées et communautaires. L'enseignement technique, les écoles islamiques et l'université n'y sont pas. Quand une brochure corrige la précédente, nous gardons la correction. Le nombre d'écoles de 2019 nous manque.
              </p>
              <p>
                <b>Comparer les rentrées</b>{INSECABLE}: certains bonds viennent du comptage. Les enseignants du collège et du lycée passent de 31{INSECABLE}109 à 57{INSECABLE}065 en un an, en 2012, puis redescendent. La maternelle compte bien plus d'écoles communautaires à partir de 2019.
              </p>
              <p>
                <b>Élèves par classe</b>{INSECABLE}: une classe est un groupe d'élèves qui suit les mêmes cours. Deux classes peuvent se partager une salle. Nous calculons ce nombre pour le collège et le lycée{INSECABLE}; pour le primaire, il vient du ministère.
              </p>
              <p>
                <b>Aller jusqu'au CM2</b>{INSECABLE}: les nouveaux élèves de CM2 pour 100 enfants de 11{INSECABLE}ans. Le nombre d'enfants est estimé à partir du recensement de 2021{INSECABLE}: prends ce taux comme un ordre de grandeur, surtout dans une petite région.
              </p>
              <p>
                <b>L'université</b>{INSECABLE}: les frais viennent d'un guide de 2026, qui suit le barème du ministère. La presse et un ancien barème donnent d'autres montants pour ceux que l'État n'a pas orientés, et pour les étrangers. Les bourses viennent d'un guide de 2025. Vérifie auprès de ton université avant de payer.
              </p>
              <p>
                <b>Le technique</b>{INSECABLE}: l'annuaire du ministère pour 2024-2025, présenté en août 2026. Le détail par région n'est pas encore en ligne.
              </p>
              <p>
                <b>Savoir lire et écrire</b>{INSECABLE}: d'après les recensements de 1988, 1998 et 2021. Projet indépendant, sans lien avec les services cités.
              </p>
            </div>
            <ListeSources sources={sourcesDeLEducation(donnees, ecoles)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
