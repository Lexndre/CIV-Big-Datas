import { use, useState } from 'react';
import { Link } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { PrixMarche, Releves as Donnees } from '../../data/types';
import { classer, semaine } from '../../domaines/marche';
import { dOu, enCours, nosPrix, type PrixANous } from '../../domaines/nos-prix';
import { aCommune, francs, nombre } from '../../domaines/outils';
import { MOTS, age, chance, juger, marge, milieu, moyenne, precision } from '../../domaines/releves';
import { CHEMIN_COUPURES, CHEMIN_FICHE, CHEMIN_QUESTIONS, CHEMIN_TRAJET } from '../../domaines/registre';
import { Bloc3D } from '../../ui/Bloc3D';
import { Marque } from '../../ui/Marque';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import economie from '../Economie/Economie.module.css';
import { ListeSources } from '../ListeSources';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import communs from '../pratique.module.css';
import { sourcesDesReleves } from '../sources';
import styles from './Releves.module.css';

type Regles = Donnees['regles'];
type Bulletin = PrixMarche['bulletin'];

let lecture: Promise<{ regles: Regles; bulletin: Bulletin; publies: PrixANous[]; essai: ReturnType<typeof enCours> }> | null = null;
const lire = () =>
  (lecture ??= Promise.all([charger('releves'), charger('prix-marche'), charger('nos-releves'), charger('fiche')]).then(([{ regles }, { bulletin }, releves, fiche]) => {
    const publies = nosPrix(releves, fiche, regles, new Date().toISOString().slice(0, 10));
    return { regles, bulletin, publies, essai: enCours(releves, fiche, publies) };
  }));

const CASES = 8;
const rond = (n: number) => francs(Math.round(n));
const mois = (n: number) => (n % 12 ? `${n}${INSECABLE}mois` : n === 12 ? `1${INSECABLE}an` : `${n / 12}${INSECABLE}ans`);

/** Les prix sur une ligne, du plus bas au plus haut, avec des repères au-dessus. */
function Ligne({ points, max, reperes }: { points: readonly number[]; max: number; reperes: readonly { nom: string; valeur: number; plein?: boolean }[] }) {
  const place = (n: number) => `${Math.min(100, (n / max) * 100)}%`;
  return (
    <div className={styles.ligne} aria-hidden="true">
      {points.map((n, i) => (
        <i key={i} style={{ left: place(n) }} />
      ))}
      {reperes.map((r) => (
        <b key={r.nom} className={r.plein ? styles.plein : undefined} style={{ left: place(r.valeur) }} />
      ))}
    </div>
  );
}

/** Le visiteur entre des prix, la règle répond. */
function Essai({ regles, bulletin }: { regles: Regles; bulletin: Bulletin }) {
  const tomate = bulletin.produits.find((p) => p.id === 'tomate')!;
  const depart = bulletin.villes.flatMap((v) => tomate.prix[v.id]?.[2] ?? []).slice(0, regles.prix.vendeurs);
  const [saisie, setSaisie] = useState(() => Array.from({ length: CASES }, (_, i) => String(depart[i] ?? '')));
  const [confirmes, setConfirmes] = useState(false);
  const montants = saisie.map(Number).filter((n) => n > 0);
  const v = juger(montants, regles, confirmes);
  const change = (i: number, texte: string) => {
    setSaisie(saisie.map((s, j) => (j === i ? texte.replace(/\D/g, '').slice(0, 7) : s)));
    setConfirmes(false);
  };
  return (
    <Bloc3D id="essai" fond="#f5b32a" encre="#2b1a2e" flex="1.5 1 480px" rang={1}>
      <h2>Est-ce qu'on publie{INSECABLE}?</h2>
      <p className={styles.sous}>Entre des prix, un par vendeur. Au départ, c'est le kilo de tomate dans cinq villes.</p>
      <div className={styles.cases}>
        {saisie.map((s, i) => (
          <input key={i} inputMode="numeric" aria-label={`Prix ${i + 1}, en francs`} placeholder="F" value={s} onChange={(e) => change(i, e.target.value)} />
        ))}
      </div>
      <Ligne points={montants} max={Math.max(...montants, 1) * 1.08} reperes={v.milieu === null ? [] : [{ nom: 'milieu', valeur: v.milieu, plein: true }]} />
      <div className={styles.verdict} data-etat={v.etat} aria-live="polite">
        {v.etat === 'attendre' && (
          <>
            <strong>Pas encore</strong>
            <p>
              Il manque {v.manque} prix sur {regles.prix.vendeurs}. Nous écrivons n.d.
            </p>
          </>
        )}
        {v.etat === 'reverifier' && (
          <>
            <strong>À revérifier</strong>
            <p>
              {new Intl.ListFormat('fr').format([...new Set(v.douteux)].map(francs))}, c'est plus du double ou moins de la moitié du prix du milieu.
            </p>
          </>
        )}
        {v.etat === 'publier' && (
          <>
            <strong>Oui{INSECABLE}: {rond(v.milieu!)}</strong>
            <p>
              <Marque sorte="releve" />
              {montants.length} vendeurs, de {nombre(Math.min(...montants))} à {francs(Math.max(...montants))}, avec le lieu et la date.
            </p>
          </>
        )}
      </div>
      {v.douteux.length > 0 && v.manque === 0 && (
        <label className={styles.confirmer}>
          <input type="checkbox" checked={confirmes} onChange={(e) => setConfirmes(e.target.checked)} />
          <span>Redemandé sur place, c'est bien le prix</span>
        </label>
      )}
      <Preuve p={bulletin} />
    </Bloc3D>
  );
}

/** Le même kilo de tomate, trois fois : lu dans une source, calculé par nous, relevé par nous. */
function Marques({ bulletin, publies }: { bulletin: Bulletin; publies: readonly PrixANous[] }) {
  const villes = classer(bulletin.villes, bulletin.produits.find((p) => p.id === 'tomate')!);
  const premiere = villes[0]!;
  const tomate = publies.find((p) => p.produit.id === 'tomate');
  return (
    <Bloc3D id="marques" fond="#0f7a4c" encre="#ffffff" flex="1 1 100%" rang={1}>
      <h2>Qui a fait ce chiffre{INSECABLE}?</h2>
      <p className={styles.sous}>Le kilo de tomate, trois fois. Regarde ce qui est écrit à côté.</p>
      <ul className={styles.marques}>
        <li>
          <h3>Une source l'a publié</h3>
          <strong>{francs(premiere.moyen)}</strong>
          <p>
            À {premiere.nom}, prix de l'OCPV, {semaine(bulletin.debut, bulletin.fin)}. Pas de marque{INSECABLE}: nous recopions.
          </p>
        </li>
        <li>
          <h3>Nous l'avons calculé</h3>
          <strong>{rond(milieu(villes.map((v) => v.moyen)))}</strong>
          <p>
            <Marque />
            Le prix du milieu de {villes.length} villes, avec les chiffres de l'OCPV. Nous disons toujours d'où il part.
          </p>
        </li>
        <li>
          <h3>Nous l'avons demandé sur place</h3>
          <strong>{tomate ? francs(tomate.milieu) : 'n.d.'}</strong>
          <p>
            <Marque sorte="releve" />
            {tomate ? `${dOu(tomate)}.` : 'Combien de vendeurs ou de réponses, où, et quand. Aucun prix publié pour le moment.'}
          </p>
        </li>
      </ul>
    </Bloc3D>
  );
}

/** Ce qu'on relève en ce moment, et la fiche déjà réglée pour y aller. */
const EnCours = ({ essai: { produit, communes }, regles }: { essai: NonNullable<ReturnType<typeof enCours>>; regles: Regles }) => (
  <Bloc3D id="en-cours" fond="#6d3a83" encre="#ffffff" flex="1 1 100%" rang={0}>
    <h2>
      En ce moment, on relève{INSECABLE}: {produit.nom.toLowerCase()}
    </h2>
    <p className={styles.sous}>{produit.precision}.</p>
    <ul className={styles.marques}>
      {communes.map((c) => (
        <li key={c.commune}>
          <h3>{c.commune}</h3>
          <strong>
            {c.combien} sur {regles.prix.vendeurs}
          </strong>
          <p>vendeurs, dans {regles.prix.endroits} endroits au moins</p>
          <Link to={c.lien} className={styles.aller}>
            Relever {aCommune(c.commune)}
          </Link>
        </li>
      ))}
    </ul>
  </Bloc3D>
);

/** Ce que nos relevés permettent déjà de publier. Absent tant qu'il n'y a rien. */
const NosPrix = ({ publies }: { publies: readonly PrixANous[] }) => (
  <Bloc3D id="nos-prix" fond="#6d3a83" encre="#ffffff" flex="1 1 100%" rang={0}>
    <h2>Nos prix</h2>
    <ul className={styles.marques}>
      {publies.map((p) => (
        <li key={p.cle}>
          <h3>
            {p.produit.nom}, {p.commune}
          </h3>
          <strong>{francs(p.milieu)}</strong>
          <p>
            <Marque sorte="releve" />
            {dOu(p)}. {p.produit.unite[0]!.toUpperCase()}
            {p.produit.unite.slice(1)}, de {nombre(p.mini)} à {francs(p.maxi)}.{p.ancien && ' Prix ancien.'}
          </p>
        </li>
      ))}
    </ul>
  </Bloc3D>
);

/** Un seul prix monte : la moyenne le suit, le milieu ne bouge pas. */
function Milieu({ bulletin }: { bulletin: Bulletin }) {
  const manioc = classer(bulletin.villes, bulletin.produits.find((p) => p.id === 'manioc')!);
  const cher = manioc.at(-1)!;
  const [haut, setHaut] = useState(cher.moyen);
  const points = [...manioc.slice(0, -1).map((v) => v.moyen), haut];
  const plafond = 5000;
  return (
    <Bloc3D id="milieu" fond="#1f57a4" encre="#ffffff" flex="1 1 380px" rang={2}>
      <h2>Pourquoi le chiffre du milieu{INSECABLE}?</h2>
      <p className={styles.sous}>
        Le kilo de manioc dans {points.length} villes. Fais monter le prix de {cher.nom}.
      </p>
      <label className={styles.curseur}>
        <span>
          Prix à {cher.nom}{INSECABLE}: <b>{francs(haut)}</b>
        </span>
        <input type="range" min={cher.moyen} max={plafond} step={20} value={haut} onChange={(e) => setHaut(Number(e.target.value))} />
      </label>
      <dl className={styles.duel} aria-live="polite">
        <div>
          <dt>Au milieu</dt>
          <dd>{rond(milieu(points))}</dd>
        </div>
        <div>
          <dt>En moyenne</dt>
          <dd>{rond(moyenne(points))}</dd>
        </div>
      </dl>
      <p>Une seule ville suffit à tirer la moyenne vers le haut. Celui du milieu reste au centre{INSECABLE}: autant de villes en dessous qu'au-dessus.</p>
      <Preuve p={bulletin} />
    </Bloc3D>
  );
}

const ETATS = { frais: 'À jour', ancien: 'Marqué ancien', retire: 'Hors des calculs' } as const;

/** Deux ans, mois par mois, pour chaque sorte de chiffre. */
function Age({ regles }: { regles: Regles }) {
  const [ecoule, setEcoule] = useState(2);
  const fin = Math.max(...regles.age.map((r) => r.retrait));
  return (
    <Bloc3D id="age" fond="#0f7a4c" encre="#ffffff" flex="1.3 1 440px" rang={3}>
      <h2>Un prix vieillit</h2>
      <label className={styles.curseur}>
        <span>
          Relevé il y a <b>{ecoule ? mois(ecoule) : "moins d'un mois"}</b>
        </span>
        <input type="range" min={0} max={fin + 2} value={ecoule} onChange={(e) => setEcoule(Number(e.target.value))} />
      </label>
      <ol className={styles.ages} aria-live="polite">
        {regles.age.map((r) => {
          const etat = age(ecoule, r);
          return (
            <li key={r.id}>
              <span>{r.nom}</span>
              <b data-etat={etat}>{ETATS[etat]}</b>
              <i aria-hidden="true">
                <i style={{ width: `${(r.retrait / (fin + 2)) * 100}%` }} />
                <i style={{ width: `${(r.frais / (fin + 2)) * 100}%` }} />
                <u style={{ left: `${(ecoule / (fin + 2)) * 100}%` }} />
              </i>
              <small>
                À jour {mois(r.frais)}, puis ancien jusqu'à {mois(r.retrait)}
              </small>
            </li>
          );
        })}
      </ol>
      <p>Un chiffre retiré des calculs reste visible dans l'historique, avec sa date.</p>
    </Bloc3D>
  );
}

const TAILLES = [10, 30, 100, 400, 1000];
const DIT = { rien: 'Pas de chiffre', mots: 'Des mots, «\u00a0environ la moitié\u00a0»', pourcentage: 'Un pourcentage' } as const;

/** « Une personne sur deux » : ce que ça veut dire selon le nombre de réponses. */
const Reponses = ({ regles }: { regles: Regles }) => (
  <Bloc3D id="reponses" fond="#6d3a83" encre="#ffffff" flex="1 1 380px" rang={4}>
    <h2>Combien de réponses{INSECABLE}?</h2>
    <p className={styles.sous}>La moitié des personnes interrogées répond «{INSECABLE}oui{INSECABLE}». Dans toute la ville, ce serait entre...</p>
    <ol className={styles.tailles}>
      {TAILLES.map((n) => {
        const m = Math.round(marge(n));
        return (
          <li key={n}>
            <span>
              <b>{nombre(n)}</b> réponses
            </span>
            <strong>
              {50 - m} et {50 + m}{INSECABLE}%
            </strong>
            <i className={styles.jauge} aria-hidden="true">
              <i style={{ left: `${50 - m}%`, width: `${2 * m}%` }} />
            </i>
            <small>{DIT[precision(n, regles)]}</small>
          </li>
        );
      })}
    </ol>
    <p>Un groupe de moins de {regles.reponses.groupe} personnes n'est jamais détaillé{INSECABLE}: on pourrait deviner qui a répondu.</p>
  </Bloc3D>
);

export default function Releves() {
  const { regles, bulletin, publies, essai } = use(lire());
  useAncre();
  const { vendeurs, endroits, communes, ecart } = regles.prix;
  const courses = regles.age[0]!;
  const nombres = [
    { vers: '#essai', chiffre: String(vendeurs), nom: 'vendeurs différents', texte: `dans ${endroits} endroits au moins, pour publier un prix dans une commune` },
    { vers: '#milieu', chiffre: String(communes), nom: 'communes au moins', texte: 'pour parler de toute une ville, avec le prix du milieu de chacune' },
    { vers: '#age', chiffre: mois(courses.frais), nom: 'et le prix est ancien', texte: 'pour la nourriture. Plus longtemps pour un trajet ou un loyer' },
    { vers: '#reponses', chiffre: String(regles.reponses.mots), nom: 'réponses au moins', texte: 'avant de tirer quelque chose d\'un questionnaire' },
    { vers: '#promesse', chiffre: '0', nom: 'nom ni numéro', texte: 'ni pour les vendeurs, ni pour les personnes qui répondent' },
  ];
  return (
    <Cadre pleinEcran>
      <title>{`Nos relevés · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Nos relevés</h1>
            <p>{publies.length ? 'Des prix demandés sur place, avec nos règles.' : "Bientôt nos propres prix. Voici d'abord les règles."}</p>
            <p className={styles.actions}>
              <Link to={CHEMIN_FICHE} className={styles.relever}>
                Relever un prix
              </Link>
              <Link to={CHEMIN_TRAJET} className={styles.relever}>
                Chronométrer un trajet
              </Link>
              <Link to={CHEMIN_COUPURES} className={styles.relever}>
                Noter les coupures
              </Link>
              <Link to={CHEMIN_QUESTIONS} className={styles.relever}>
                Répondre à nos questions
              </Link>
            </p>
          </div>
          {publies.length > 0 && (
            <div className={prix.caisses}>
              <NosPrix publies={publies} />
            </div>
          )}
          {essai && (
            <div className={prix.caisses}>
              <EnCours essai={essai} regles={regles} />
            </div>
          )}
          <div className={prix.caisses}>
            <Bloc3D id="regles" fond="#2b1a2e" encre="#ffffff" flex="1 1 100%" rang={0}>
              <h2>Pas de chiffre sans ces cinq règles</h2>
              <ul className={styles.nombres}>
                {nombres.map((n) => (
                  <li key={n.vers}>
                    <a href={n.vers}>
                      <strong>{n.chiffre}</strong>
                      <b>{n.nom}</b>
                      <span>{n.texte}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </Bloc3D>
          </div>
          <div className={prix.caisses}>
            <Marques bulletin={bulletin} publies={publies} />
          </div>
          <div className={prix.caisses}>
            <Essai regles={regles} bulletin={bulletin} />
            <Milieu bulletin={bulletin} />
          </div>
          <div className={prix.caisses}>
            <Age regles={regles} />
            <Reponses regles={regles} />
          </div>
          <div className={prix.caisses}>
            <Bloc3D id="promesse" fond="#b8350f" encre="#ffffff" flex="1 1 380px" rang={5}>
              <h2>Ce qu'on promet</h2>
              <ul className={styles.promesses}>
                <li>Pas de nom, pas de numéro, pas d'adresse, pas de photo de quelqu'un.</li>
                <li>On dit au vendeur pourquoi on demande. S'il refuse, on n'écrit rien.</li>
                <li>On demande l'argent par tranches, jamais le montant exact.</li>
                <li>Chaque chiffre dit combien de relevés, où et quand.</li>
                <li>Un petit relevé ne parle que de son quartier, jamais de tout le pays.</li>
                <li>S'il n'y a pas assez de relevés, on écrit n.d.</li>
              </ul>
            </Bloc3D>
            <Bloc3D id="mots" fond="#2b1a2e" encre="#ffffff" flex="1.4 1 520px" rang={6}>
              <h2>Les mots de cette page</h2>
              <dl className={economie.mots}>
                {MOTS.map((m) => (
                  <div key={m.id} id={m.id} tabIndex={-1}>
                    <dt>{m.nom}</dt>
                    <dd>{m.texte}</dd>
                  </div>
                ))}
              </dl>
            </Bloc3D>
          </div>
        </div>
        <div className={communs.fond}>
          <section id="methode" className={communs.section}>
            <h2>Méthode et sources</h2>
            <div className={communs.explications}>
              <p>
                <b>Pourquoi {vendeurs} vendeurs</b>{INSECABLE}: le guide mondial de REACH, utilisé dans l'aide humanitaire, demande au moins quatre prix par produit et par lieu. Nous en prenons un de plus. Avec {vendeurs} vendeurs choisis au hasard, le vrai prix du milieu tombe entre le plus bas et le plus haut relevés {nombre(chance(vendeurs))} fois sur 100, contre {nombre(chance(vendeurs - 1))} avec un de moins.
              </p>
              <p>
                <b>Pour une ville</b>{INSECABLE}: nous prenons le prix du milieu de chaque commune, puis le milieu de ces prix. Une commune où l'on a relevé beaucoup de prix ne pèse donc pas plus qu'une autre. Ce calcul vient du même guide.
              </p>
              <p>
                <b>Un prix étonnant</b>{INSECABLE}: au-delà de {ecart} fois le prix du milieu, ou en dessous de la moitié, nous le redemandons sur place. S'il est confirmé, il reste. Nous n'effaçons jamais un prix parce qu'il nous dérange.
              </p>
              <p>
                <b>Un temps de trajet</b>{INSECABLE}: {regles.trajets.nombre} trajets à la même heure et avec le même moyen, sur {regles.trajets.jours} jours au moins, puis le temps du milieu. L'heure exacte n'est jamais publiée.
              </p>
              <p>
                <b>Les réponses</b>{INSECABLE}: la marge vaut 95 fois sur 100, si les personnes sont prises au hasard. Nos premiers questionnaires ne le seront pas tout à fait{INSECABLE}: la vraie marge sera plus grande.
              </p>
              <p>
                <b>Nos choix</b>{INSECABLE}: les durées, les {regles.reponses.mots} réponses et le double du prix du milieu sont décidés par nous. Ils pourront changer après les premiers relevés, et cette page le dira.
              </p>
              <p>
                <b>Les exemples</b>{INSECABLE}: les prix de la tomate et du manioc viennent du bulletin de l'OCPV, {semaine(bulletin.debut, bulletin.fin)}. Ce ne sont pas nos relevés{INSECABLE}: nous n'en avons encore aucun.
              </p>
            </div>
            <ListeSources sources={sourcesDesReleves(regles, bulletin)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
