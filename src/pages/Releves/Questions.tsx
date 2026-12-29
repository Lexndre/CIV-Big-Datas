import { use, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { nomChezToi, useChezToi } from '../../app/useChezToi';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { FicheDeReleve, Questionnaires, Releves } from '../../data/types';
import { nombre } from '../../domaines/outils';
import { choixDe, PASSER, relireReponses, reponsesEnFichier, type Reponse } from '../../domaines/questions';
import { CHEMIN_QUESTIONS } from '../../domaines/registre';
import { Bloc3D } from '../../ui/Bloc3D';
import { Entete } from '../Accueil/Entete';
import communs from '../pratique.module.css';
import prix from '../Prix/Prix.module.css';
import fiches from './Fiche.module.css';
import { usePageGardee } from './horsReseau';
import styles from './Questions.module.css';
import { aujourdhui, enregistrerFichier, envoyer, garder, lireGardes } from './telephone';

interface Matiere extends Questionnaires {
  lieux: FicheDeReleve;
  regles: Releves['regles'];
}

let lecture: Promise<Matiere> | null = null;
const lire = () => (lecture ??= Promise.all([charger('questionnaires'), charger('fiche'), charger('releves')]).then(([q, lieux, { regles }]) => ({ ...q, lieux, regles })));

const CLE = 'reponses';

/** Où en est la personne. `etape` : -1 avant les questions, puis le numéro de la question. */
interface Cours {
  questionnaire: string;
  etape: number;
  age: string;
  reponses: Record<string, string>;
}

export default function Questions() {
  const { questionnaires, ages, lieux, regles } = use(lire());
  const [gardees, setGardees] = useState(() => lireGardes(CLE, relireReponses));
  const chezMoi = useChezToi();
  const [commune, setCommune] = useState(() => gardees.at(-1)?.commune ?? nomChezToi(chezMoi, [...lieux.communes.map((c) => c.nom), ...lieux.villes]));
  const [accord, setAccord] = useState(false);
  const [cours, setCours] = useState<Cours | null>(null);
  const [message, setMessage] = useState('');
  const [effacer, setEffacer] = useState(false);
  const prete = usePageGardee(CHEMIN_QUESTIONS);
  const titre = useRef<HTMLHeadingElement>(null);

  const place = cours && `${cours.questionnaire}/${cours.etape}`;
  const avant = useRef(place);
  // À chaque nouvelle question, le clavier et la lecture à voix haute repartent du titre.
  useEffect(() => {
    if (avant.current !== place) titre.current?.focus();
    avant.current = place;
  }, [place]);

  // Le second appui d'un double appui tomberait sur la question suivante : les boutons attendent un instant.
  const [prets, setPrets] = useState(place);
  useEffect(() => {
    const attente = setTimeout(() => setPrets(place), 400);
    return () => clearTimeout(attente);
  }, [place]);

  const actuel = questionnaires.find((q) => q.id === cours?.questionnaire);
  const question = cours && actuel?.questions[cours.etape];

  const commencer = (questionnaire: string) => {
    setAccord(false);
    setMessage('');
    setCours({ questionnaire, etape: -1, age: '', reponses: {} });
  };

  const repondre = (reponse: string) => {
    if (!cours || !actuel || !question) return;
    const reponses = { ...cours.reponses, [question.id]: reponse };
    if (cours.etape < actuel.questions.length - 1) return setCours({ ...cours, reponses, etape: cours.etape + 1 });
    const nouvelle: Reponse = { id: Math.random().toString(36).slice(2), questionnaire: cours.questionnaire, commune, age: cours.age, mois: aujourdhui().slice(0, 7), reponses };
    const liste = [...lireGardes(CLE, relireReponses), nouvelle];
    const garde = garder(CLE, liste);
    setGardees(garde ? liste : [...gardees, nouvelle]);
    setMessage(garde ? `Merci${INSECABLE}! Tes réponses sont gardées dans ce téléphone.` : `Merci${INSECABLE}! Ce téléphone refuse de garder les réponses${INSECABLE}: envoie-les avant de fermer la page.`);
    setCours(null);
  };

  const nomDuFichier = `reponses-${aujourdhui().slice(0, 7)}.csv`;
  const contenu = () => reponsesEnFichier(gardees, { questionnaires });

  return (
    <Cadre pleinEcran>
      <title>{`Nos questionnaires · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Nos questionnaires</h1>
            <p role="status" className={prete ? fiches.prete : undefined}>
              {prete ? 'Prêts, même sans réseau' : "Garde cette page ouverte s'il n'y a pas de réseau"}
            </p>
          </div>
          <div className={prix.caisses}>
            <Bloc3D id="questions" fond="#6d3a83" encre="#ffffff" flex="1.5 1 480px" rang={0}>
              <fieldset className={styles.etape} disabled={prets !== place}>
                {!cours || !actuel ? (
                  <>
                    <h2 ref={titre} tabIndex={-1}>
                      Choisis un sujet
                    </h2>
                    <p role="status" className={styles.merci}>
                      {message}
                    </p>
                    <ul className={styles.sujets}>
                      {questionnaires.map((q) => (
                        <li key={q.id}>
                          <button type="button" onClick={() => commencer(q.id)}>
                            <b>{q.nom}</b>
                            <span>{q.detail}</span>
                            <small>{q.questions.length} questions</small>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : !question ? (
                  <form
                    className={styles.depart}
                    onSubmit={(e) => {
                      e.preventDefault();
                      setCours({ ...cours, etape: 0 });
                    }}
                  >
                    <h2 ref={titre} tabIndex={-1}>
                      {actuel.nom}
                    </h2>
                    <p>{actuel.detail}. Personne ne te demandera ton nom.</p>
                    <div className={fiches.fiche}>
                      <div className={fiches.case}>
                        <label htmlFor="commune">Tu habites où{INSECABLE}?</label>
                        <select id="commune" required value={commune} onChange={(e) => setCommune(e.target.value)}>
                          <option value="">Choisis</option>
                          <optgroup label="District d'Abidjan">
                            {lieux.communes.map((c) => (
                              <option key={c.nom}>{c.nom}</option>
                            ))}
                          </optgroup>
                          <optgroup label="Autres villes">
                            {lieux.villes.map((v) => (
                              <option key={v}>{v}</option>
                            ))}
                          </optgroup>
                        </select>
                      </div>
                      <div className={fiches.case}>
                        <label htmlFor="age">Tu as quel âge{INSECABLE}?</label>
                        <select id="age" required value={cours.age} onChange={(e) => setCours({ ...cours, age: e.target.value })}>
                          <option value="">Choisis</option>
                          {[...ages, PASSER].map((a) => (
                            <option key={a}>{a}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <label className={styles.accord}>
                      <input type="checkbox" required checked={accord} onChange={(e) => setAccord(e.target.checked)} />
                      <span>J'ai 18 ans ou plus, et je suis d'accord pour répondre. Je peux arrêter quand je veux.</span>
                    </label>
                    <div className={styles.bas}>
                      <button type="submit" className={styles.principal}>
                        Commencer
                      </button>
                      <button type="button" onClick={() => setCours(null)}>
                        Changer de sujet
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <p className={styles.numero}>
                      {actuel.nom}, question {cours.etape + 1} sur {actuel.questions.length}
                    </p>
                    <div className={styles.barre} aria-hidden="true">
                      <i style={{ transform: `scaleX(${(cours.etape + 1) / actuel.questions.length})` }} />
                    </div>
                    <h2 ref={titre} tabIndex={-1} className={styles.question}>
                      {question.question}
                    </h2>
                    {question.aide && <p className={styles.aide}>{question.aide}</p>}
                    <ul className={styles.choix}>
                      {choixDe(question).map((c) => (
                        <li key={c}>
                          <button type="button" aria-pressed={cours.reponses[question.id] === c} onClick={() => repondre(c)}>
                            {c}
                          </button>
                        </li>
                      ))}
                    </ul>
                    <div className={styles.bas}>
                      <button type="button" onClick={() => repondre(PASSER)}>
                        {PASSER}
                      </button>
                      <button type="button" onClick={() => setCours({ ...cours, etape: cours.etape - 1 })}>
                        Retour
                      </button>
                      <button type="button" onClick={() => setCours(null)}>
                        Tout arrêter
                      </button>
                    </div>
                  </>
                )}
              </fieldset>
            </Bloc3D>
            <Bloc3D id="reponses" fond="#2b1a2e" encre="#ffffff" flex="1 1 340px" rang={1}>
              <h2>Dans ce téléphone</h2>
              <ul className={styles.comptes}>
                {questionnaires.map((q) => {
                  const n = gardees.filter((r) => r.questionnaire === q.id).length;
                  return (
                    <li key={q.id}>
                      <span>{q.nom}</span>
                      <b>
                        {nombre(n)} sur {regles.reponses.mots}
                      </b>
                      <i aria-hidden="true">
                        <i style={{ transform: `scaleX(${Math.min(1, n / regles.reponses.mots)})` }} />
                      </i>
                    </li>
                  );
                })}
              </ul>
              <p>
                Il faut {regles.reponses.mots} réponses pour publier quelque chose, et {regles.reponses.pourcentage} pour un pourcentage. On les compte tous téléphones réunis.
              </p>
              {gardees.length > 0 && (
                <div className={fiches.actions}>
                  <button type="button" className={fiches.principal} onClick={() => void envoyer(nomDuFichier, contenu(), 'Réponses aux questionnaires')}>
                    Envoyer les réponses
                  </button>
                  <button type="button" onClick={() => enregistrerFichier(nomDuFichier, contenu())}>
                    Télécharger
                  </button>
                  <button
                    type="button"
                    className={effacer ? fiches.danger : undefined}
                    onClick={() => {
                      if (effacer) {
                        garder(CLE, []);
                        setGardees([]);
                        setMessage('Tout est effacé.');
                      }
                      setEffacer(!effacer);
                    }}
                  >
                    {effacer ? 'Oui, tout effacer' : 'Tout effacer'}
                  </button>
                </div>
              )}
              <p>Rien ne part vers le site. Tu envoies toi-même le fichier, à la personne de ton choix.</p>
            </Bloc3D>
          </div>
          <div className={prix.caisses}>
            <Bloc3D id="toutes" fond="#0f7a4c" encre="#ffffff" flex="1.5 1 480px" rang={2}>
              <h2>Lis tout avant de répondre</h2>
              <div className={styles.toutes}>
                {questionnaires.map((q) => (
                  <details key={q.id}>
                    <summary>{q.nom}</summary>
                    <ol>
                      {q.questions.map((x) => (
                        <li key={x.id}>
                          <b>{x.question}</b> {choixDe(x).join(' · ')}
                        </li>
                      ))}
                    </ol>
                  </details>
                ))}
              </div>
              <p>À chaque question, on peut choisir «{INSECABLE}{PASSER}{INSECABLE}».</p>
            </Bloc3D>
            <Bloc3D id="secret" fond="#b8350f" encre="#ffffff" flex="1 1 340px" rang={3}>
              <h2>Ce qui reste secret</h2>
              <ul className={styles.secret}>
                <li>Aucune case pour écrire{INSECABLE}: personne ne peut y mettre un nom.</li>
                <li>L'argent par tranches, l'âge aussi. Du jour, on ne garde que le mois.</li>
                <li>Les personnes sont mélangées dans le fichier.</li>
                <li>Un groupe de moins de {regles.reponses.groupe} personnes n'est jamais détaillé.</li>
              </ul>
              <p>
                <Link to="/releves#reponses" className={fiches.lien}>
                  Voir toutes nos règles
                </Link>
              </p>
            </Bloc3D>
          </div>
        </div>
      </main>
    </Cadre>
  );
}
