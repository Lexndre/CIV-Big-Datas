import { use, useState } from 'react';
import { Link } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { useParametre } from '../../app/useParametre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { Telephone as Donnees } from '../../data/types';
import { derniereAnnee } from '../../domaines/nature';
import { enPart, francs, nombre } from '../../domaines/outils';
import { DUREES, MESURES, MOTS, QUESTIONS, comptesEcrits, duree as heures, forfaitsDe, frais, gros, jours, meilleur, parMois, resumerService, signe, volume, type Duree, type Mesure } from '../../domaines/telephone';
import { Bloc3D } from '../../ui/Bloc3D';
import { Courbe } from '../../ui/Courbe';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import culture from '../Culture/Culture.module.css';
import { Choix, Faits } from '../Culture/Faits';
import economie from '../Economie/Economie.module.css';
import { ListeSources } from '../ListeSources';
import marche from '../Marche/Marche.module.css';
import { NotreCalcul } from '../NotreCalcul';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { Quantite, lireNombre } from '../Quantite';
import { useAnnee } from '../annees';
import communs from '../pratique.module.css';
import { sourcesDuTelephone } from '../sources';
import styles from './Telephone.module.css';

let lecture: Promise<Donnees> | null = null;
const lire = () => (lecture ??= charger('telephone'));

function Operateurs({ operateurs, wave }: Donnees) {
  const [demande, choisir] = useParametre('service');
  const service = operateurs.services.find((s) => s.id === demande) ?? operateurs.services[0]!;
  const r = resumerService(service);
  const max = Math.max(...service.operateurs.map((o) => o.nombre));
  return (
    <Bloc3D id="operateurs" fond="#1f57a4" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Qui a le plus de clients{INSECABLE}?</h2>
      <Choix nom="Choisis un service" options={operateurs.services} choisi={service.id} choisir={choisir} />
      <div className={styles.deux}>
        <Parts titre={`${service.nom}, par opérateur`} lignes={service.operateurs.map((o) => ({ nom: o.nom, part: o.nombre }))} max={max} ecrire={(n) => `${gros(n)}, ${enPart((n / service.total) * 100)}`} />
        <div className={culture.edition} aria-live="polite">
          <strong className={culture.compte}>{gros(service.total)}</strong>
          <p className={styles.unite}>{service.unite}, fin septembre 2026</p>
          <Faits
            lignes={[
              ['Un an plus tôt', gros(service.avant)],
              ['En un an', signe(r.hausse, enPart)],
              ['Le premier', `${r.premier.nom}, ${enPart(r.part)}`],
              ['Celui qui a le plus gagné', `${r.progres.nom}, ${signe(r.gagnes, gros)}`],
            ]}
          />
          {service.id === 'argent' && <p>Wave manque{INSECABLE}: il n'a pas donné ses chiffres à l'ARTCI. L'entreprise annonce plus de {gros(wave.comptes)} de comptes ouverts.</p>}
        </div>
      </div>
      <Preuve p={operateurs} />
    </Bloc3D>
  );
}

function Suivi({ telephone, mesure }: { telephone: Donnees; mesure: Mesure }) {
  const serie = telephone[mesure.id];
  const fin = derniereAnnee(serie);
  const { saisie, setSaisie, annee, consigne } = useAnnee(serie.debut_serie, fin, null);
  const i = annee - serie.debut_serie;
  const ecrire = (n: number | null | undefined) => (n == null ? 'n.d.' : nombre(n, mesure.decimales || (n < 10 ? 1 : 0)));
  const pas = fin - serie.debut_serie > 20 ? 10 : 5;
  const premiere = Math.ceil(serie.debut_serie / pas) * pas;
  return (
    <>
      <div className={styles.deux}>
        <div className={styles.courbe}>
          <p>
            {mesure.titre}, de {serie.debut_serie} à {fin}
          </p>
          <p className={styles.legende}>
            <span>Côte d'Ivoire</span>
            <span>Monde</span>
          </p>
          <Courbe valeurs={serie.valeurs} autre={serie.monde} debut={serie.debut_serie} annee={annee} min={mesure.bornes[0]} max={mesure.bornes[1]} reperes={mesure.reperes} annees={Array.from({ length: Math.floor((fin - premiere) / pas) + 1 }, (_, n) => premiere + n * pas)} choisir={(x) => setSaisie(String(x))} />
        </div>
        <div className={culture.edition}>
          <div className={population.age}>
            <Quantite nom="Année" valeur={saisie} max={fin} changer={setSaisie} />
          </div>
          <div className={culture.edition} style={{ flex: 1 }} aria-live="polite">
            {consigne && <p>{consigne}</p>}
            <strong className={culture.compte}>{ecrire(serie.valeurs[i])}</strong>
            <p className={styles.unite}>{mesure.unite}</p>
            <Faits
              lignes={[
                ['Le monde, la même année', ecrire(serie.monde[i])],
                ['Dix ans plus tôt', ecrire(serie.valeurs[i - 10])],
                ...(annee === fin ? [] : [[`En ${fin}`, ecrire(serie.valeurs.at(-1))] as const]),
              ]}
            />
          </div>
        </div>
      </div>
      <Preuve p={serie} />
    </>
  );
}

function Annees({ telephone }: { telephone: Donnees }) {
  const [demande, choisir] = useParametre('mesure');
  const mesure = MESURES.find((m) => m.id === demande) ?? MESURES[0];
  return (
    <Bloc3D id="annees" fond="#b8350f" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Trente ans de téléphone et d'internet</h2>
      <Choix nom="Choisis une mesure" options={MESURES} choisi={mesure.id} choisir={choisir} />
      <Suivi key={mesure.id} telephone={telephone} mesure={mesure} />
    </Bloc3D>
  );
}

function Gens({ gens }: Donnees) {
  const [demandee, choisirQuestion] = useParametre('question');
  const [demande, choisirLieu] = useParametre('lieu');
  const question = QUESTIONS.find((q) => q.id === demandee) ?? QUESTIONS[0];
  const lieu = gens.lieux.find((l) => l.id === demande) ?? gens.lieux[0]!;
  return (
    <Bloc3D id="gens" fond="#f5b32a" encre="#2b1a2e" flex="1 1 100%" rang={0}>
      <h2>Qui a quoi, femmes et hommes</h2>
      <p className={marche.resume}>Sur 100 femmes, puis sur 100 hommes, de 15 à 49 ans, en 2021. Touche un lieu.</p>
      <Choix nom="Choisis une question" options={QUESTIONS} choisi={question.id} choisir={choisirQuestion} clair />
      <div className={styles.deux}>
        <ul className={styles.lieux} aria-label={question.titre}>
          {gens.lieux.map((l) => (
            <li key={l.id}>
              <button type="button" aria-pressed={l.id === lieu.id} aria-label={`${l.nom}, ${nombre(l[question.id][0])} femmes et ${nombre(l[question.id][1])} hommes sur 100`} onClick={() => choisirLieu(l.id)}>
                <span>{l.nom}</span>
                <b>
                  {nombre(l[question.id][0])} et {nombre(l[question.id][1])}
                </b>
              </button>
            </li>
          ))}
        </ul>
        <div className={culture.edition} aria-live="polite">
          <h3>{lieu.nom}</h3>
          <dl className={styles.reponses}>
            {QUESTIONS.map((q) => (
              <div key={q.id}>
                <dt>{q.titre}</dt>
                {(['Femmes', 'Hommes'] as const).map((qui, i) => (
                  <dd key={qui}>
                    <span>{qui}</span>
                    <span aria-hidden="true">
                      <i style={{ width: `${lieu[q.id][i]}%` }} />
                    </span>
                    <b>{nombre(lieu[q.id][i]!)}</b>
                  </dd>
                ))}
              </div>
            ))}
          </dl>
        </div>
      </div>
      <Preuve p={gens} />
    </Bloc3D>
  );
}

function Offres({ forfaits, duree }: Pick<Donnees, 'forfaits'> & { duree: Duree }) {
  const [saisie, setSaisie] = useState(String(duree.budget));
  const budget = lireNombre(saisie, 100_000) ?? 0;
  return (
    <>
      <div className={`${population.age} ${styles.budget}`}>
        <Quantite nom="J'ai, en F" valeur={saisie} max={100_000} changer={setSaisie} />
      </div>
      <div className={styles.operateurs}>
        {forfaits.map((o) => {
          const liste = forfaitsDe(o.liste, duree);
          const mieux = meilleur(liste, budget);
          return (
            <div key={o.id} className={culture.edition}>
              <h3>{o.nom}</h3>
              <div aria-live="polite">
                <strong className={culture.compte}>{mieux ? volume(mieux.go) : 'Rien'}</strong>
                <p className={styles.unite}>{mieux ? `pour ${francs(mieux.prix)}, pendant ${jours(mieux.jours)}` : `à ce prix. Le premier coûte ${francs(liste[0]!.prix)}.`}</p>
              </div>
              <ul aria-label={`Forfaits ${o.nom}`}>
                {liste.map((f) => (
                  <li key={`${f.prix}-${f.go}`} className={f === mieux ? styles.choisi : undefined}>
                    <b>{francs(f.prix)}</b>
                    <span>
                      {volume(f.go)}, {jours(f.jours)}
                    </span>
                    <small>{francs(Math.round(f.prix / f.go))} le Go</small>
                    {f.note && <small>{f.note}</small>}
                  </li>
                ))}
              </ul>
              <Preuve p={o} />
            </div>
          );
        })}
      </div>
    </>
  );
}

function Forfaits({ forfaits }: Donnees) {
  const [demande, choisir] = useParametre('duree');
  const duree = DUREES.find((d) => d.id === demande) ?? DUREES[1];
  return (
    <Bloc3D id="forfaits" fond="#0f7a4c" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Combien d'internet pour ton argent{INSECABLE}?</h2>
      <Choix nom="Choisis une durée" options={DUREES} choisi={duree.id} choisir={choisir} />
      <Offres key={duree.id} forfaits={forfaits} duree={duree} />
    </Bloc3D>
  );
}

function Transferts({ transferts }: Donnees) {
  const [saisie, setSaisie] = useState('10000');
  const montant = lireNombre(saisie, transferts.maximum) ?? 0;
  return (
    <Bloc3D id="transferts" fond="#1b6f80" encre="#ffffff" flex="1.3 1 420px" rang={0}>
      <h2>Envoyer de l'argent par téléphone</h2>
      <p className={marche.resume}>Dans le pays, entre deux comptes du même service</p>
      <div className={`${population.age} ${styles.budget}`}>
        <Quantite nom="J'envoie, en F" valeur={saisie} max={transferts.maximum} changer={setSaisie} />
      </div>
      <div style={{ display: 'flex', flex: 1, flexDirection: 'column' }} aria-live="polite">
        <Faits
          lignes={transferts.liste.map((s) => {
            const [envoi, retrait] = [frais(montant, s.envoi), frais(montant, s.retrait)];
            return [
              s.nom,
              envoi === null || retrait === null ? (
                <>
                  n.d.
                  <small>Les sources ne sont pas d'accord.</small>
                </>
              ) : (
                <>
                  {nombre(envoi + retrait)}{INSECABLE}F de frais
                  <small>{envoi ? "payés par toi, à l'envoi" : "payés par l'autre, s'il retire"}</small>
                </>
              ),
            ] as const;
          })}
        />
      </div>
      <p>Chez Wave, Orange et Moov, le trajet complet coûte 1{INSECABLE}%. Ce qui change, c'est qui paie.</p>
      <Preuve p={transferts} />
    </Bloc3D>
  );
}

function Comptes({ comptes }: Donnees) {
  const fin = comptes.annees.at(-1)!;
  return (
    <Bloc3D id="comptes" fond="#6d3a83" encre="#ffffff" flex="1 1 340px" rang={1}>
      <h2>Avoir un compte, à la banque ou au téléphone</h2>
      <p className={marche.resume}>Sur 100 personnes de 15 ans et plus</p>
      <Parts titre="Adultes avec un compte" lignes={comptes.annees.map((a) => ({ nom: String(a.annee), part: a.part }))} max={100} ecrire={(n) => nombre(n)} />
      <Faits
        lignes={[
          [`Les femmes, en ${fin.annee}`, nombre(fin.femmes)],
          [`Les hommes, en ${fin.annee}`, nombre(fin.hommes)],
        ]}
      />
      <Preuve p={comptes} />
    </Bloc3D>
  );
}

const Couverture = ({ couverture }: Donnees) => (
  <Bloc3D id="couverture" fond="#2b1a2e" encre="#ffffff" flex="1 1 380px" rang={0}>
    <h2>Presque tout le monde a du réseau</h2>
    <p className={marche.resume}>Sur 100 habitants, combien vivent là où le réseau passe</p>
    <Parts titre="Habitants couverts par le réseau" lignes={couverture.liste} max={100} ecrire={(n) => nombre(n, 1)} />
    <h3 className={styles.sousTitre}>Mais qui va sur internet{INSECABLE}?</h3>
    <Faits
      lignes={[
        ['En ville', `${nombre(couverture.en_ligne.ville)} habitants sur 100`],
        ['Au village', `${nombre(couverture.en_ligne.campagne)} habitants sur 100`],
      ]}
    />
    <Preuve p={couverture} />
  </Bloc3D>
);

const Cables = ({ cables, debit }: Donnees) => (
  <Bloc3D id="cables" fond="#1f57a4" encre="#ffffff" flex="1 1 380px" rang={1}>
    <h2>Les fils qui portent internet</h2>
    <strong className={culture.compte}>
      {nombre(cables.fibre_km)}
      {INSECABLE}km
    </strong>
    <p className={styles.unite}>de fibre optique dans le pays, fin septembre 2026</p>
    <Faits
      lignes={[
        ['Posés en un an', `${nombre(cables.fibre_km - cables.fibre_avant)}${INSECABLE}km`],
        [
          'Les câbles sous la mer',
          <>
            {nombre(cables.mer_gbps)}
            {INSECABLE}Gb/s
            <small>utilisés à {enPart(cables.mer_utilise)}</small>
          </>,
        ],
        ['À la maison, la part de la fibre', enPart(cables.fibre_part)],
        ['Internet par satellite', `${nombre(cables.satellite)} abonnements`],
        [
          'La vitesse à la maison',
          <>
            {nombre(debit.mbps, 1)}
            {INSECABLE}Mb/s
            <small>la moitié des connexions va plus vite</small>
          </>,
        ],
      ]}
    />
    <Preuve p={cables} />
  </Bloc3D>
);

const CinqG = ({ cinq_g }: Donnees) => (
  <Bloc3D id="cinq-g" fond="#f5b32a" encre="#2b1a2e" flex="1.4 1 420px" rang={0}>
    <h2>La 5G vient d'arriver</h2>
    <p className={marche.resume}>
      {cinq_g.operateur} l'a ouverte le 11 décembre 2026, dans {cinq_g.lieux.length} villes et localités. Il faut un téléphone et une puce 5G.
    </p>
    <ul className={styles.villes} aria-label="Les villes et localités avec la 5G">
      {cinq_g.lieux.map((l) => (
        <li key={l}>{l}</li>
      ))}
    </ul>
    <p>Mi-décembre, Orange et Moov Africa n'avaient pas donné de date.</p>
    <Preuve p={cinq_g} />
  </Bloc3D>
);

const Numeros = ({ numeros }: Donnees) => (
  <Bloc3D id="numeros" fond="#8f2a4a" encre="#ffffff" flex="1 1 340px" rang={1}>
    <h2>À qui est ce numéro{INSECABLE}?</h2>
    <p className={marche.resume}>Regarde les deux premiers chiffres.</p>
    <Faits
      lignes={numeros.liste.map((n) => [
        n.debut,
        `${n.operateur}, ${n.mobile ? 'mobile' : 'fixe'}`,
      ])}
    />
    <p>On peut changer d'opérateur et garder son numéro. Ce n'est donc pas sûr à tous les coups.</p>
    <p>
      <Link className={styles.lien} to="/numeros-utiles">
        Les numéros utiles
      </Link>
    </p>
    <Preuve p={numeros} />
  </Bloc3D>
);

function Usages(t: Donnees) {
  const mois = parMois(t);
  return (
    <Bloc3D id="usages" fond="#0f7a4c" encre="#ffffff" flex="1.2 1 400px" rang={0}>
      <h2>En un mois, en moyenne</h2>
      <p className={marche.resume}>Juillet, août et septembre 2026</p>
      <Faits
        lignes={[
          ['Appels, par ligne', heures(mois.minutes)],
          ['SMS, par ligne', nombre(mois.sms)],
          ['Internet mobile, par abonnement', volume(mois.goMobile)],
          ['Internet à la maison, par abonnement', volume(Math.round(mois.goMaison))],
          [
            'Dépense, par ligne mobile',
            <>
              {francs(Math.round(mois.depense / 10) * 10)}
              <small>hors taxes</small>
            </>,
          ],
        ]}
      />
      <p>
        En trois mois, tout le secteur a encaissé {gros(t.usages.secteur)} de F CFA. Il emploie directement {nombre(t.usages.emplois)} personnes.
      </p>
      <NotreCalcul p={t.usages}>Les totaux des trois mois ÷ 3, puis ÷ le nombre de lignes ou d'abonnements.</NotreCalcul>
    </Bloc3D>
  );
}

const Reseaux = ({ reseaux }: Donnees) => (
  <Bloc3D id="reseaux" fond="#6d3a83" encre="#ffffff" flex="1 1 360px" rang={1}>
    <h2>Facebook loin devant</h2>
    <p className={marche.resume}>Comptes que chaque réseau dit pouvoir toucher, fin 2026</p>
    <Parts titre="Comptes par réseau social" lignes={reseaux.liste.map((r) => ({ nom: r.nom, part: r.comptes }))} max={reseaux.liste[0]!.comptes} ecrire={comptesEcrits} />
    <p>Une personne peut avoir plusieurs comptes. TikTok, WhatsApp et YouTube{INSECABLE}: n.d.</p>
    <Preuve p={reseaux} />
  </Bloc3D>
);

const Mots = () => (
  <Bloc3D id="mots" fond="#8f2a4a" encre="#ffffff" flex="1 1 100%" rang={0}>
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

export default function Telephone() {
  const telephone = use(lire());
  useAncre();
  return (
    <Cadre pleinEcran>
      <title>{`Téléphone et internet · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Téléphone et internet</h1>
            <p>Qui est connecté, avec qui, et à quel prix.</p>
            <p className={population.sauts}>
              <a href="#prix">Les prix</a>
              <a href="#reseau">Le réseau</a>
              <a href="#habitudes">Les habitudes</a>
              <a href="#mots">Les mots compliqués</a>
            </p>
          </div>
          <div className={prix.caisses}>
            <Operateurs {...telephone} />
          </div>
          <div className={prix.caisses}>
            <Gens {...telephone} />
          </div>
          <div className={prix.caisses}>
            <Annees telephone={telephone} />
          </div>
          <section id="prix" className={population.evolution}>
            <h2>Les prix</h2>
            <div className={prix.caisses}>
              <Forfaits {...telephone} />
            </div>
            <div className={prix.caisses}>
              <Transferts {...telephone} />
              <Comptes {...telephone} />
            </div>
          </section>
          <section id="reseau" className={population.evolution}>
            <h2>Le réseau</h2>
            <div className={prix.caisses}>
              <Couverture {...telephone} />
              <Cables {...telephone} />
            </div>
            <div className={prix.caisses}>
              <CinqG {...telephone} />
              <Numeros {...telephone} />
            </div>
          </section>
          <section id="habitudes" className={population.evolution}>
            <h2>Les habitudes</h2>
            <div className={prix.caisses}>
              <Usages {...telephone} />
              <Reseaux {...telephone} />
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
                <b>Les clients</b>{INSECABLE}: ce sont les chiffres que les opérateurs déclarent à l'ARTCI, le gendarme des télécoms. Elle en vérifie encore certains, dont ceux d'Orange.
              </p>
              <p>
                <b>Des lignes, pas des gens</b>{INSECABLE}: beaucoup de personnes ont deux ou trois puces. Voilà pourquoi il y a plus de lignes que d'habitants.
              </p>
              <p>
                <b>Wave</b>{INSECABLE}: ses comptes ouverts viennent de l'entreprise. Un compte ouvert ne sert pas toujours, donc on ne les ajoute pas aux comptes actifs des autres.
              </p>
              <p>
                <b>Les gens en ligne</b>{INSECABLE}: le grand saut de 2015 vient surtout d'une nouvelle façon de compter, pas d'une ruée en un an.
              </p>
              <p>
                <b>Femmes et hommes</b>{INSECABLE}: l'enquête date de 2021. Les smartphones ont sûrement progressé depuis.
              </p>
              <p>
                <b>Les forfaits</b>{INSECABLE}: recopiés sur les sites des opérateurs. Nous laissons de côté les offres de nuit, de vidéo et de réseaux sociaux. La page de MTN semble ancienne, d'où la note D. Vérifie toujours avant de payer.
              </p>
              <p>
                <b>L'argent mobile</b>{INSECABLE}: pour MTN, on lit tantôt 0{INSECABLE}%, tantôt 1{INSECABLE}%. Nous écrivons n.d. en attendant. Orange et Moov prennent aussi un timbre de 100{INSECABLE}F sur les dépôts à partir de 5{INSECABLE}000{INSECABLE}F environ.
              </p>
              <p>
                <b>Ce qui manque</b>{INSECABLE}: le réseau commune par commune, les pannes, le prix de la fibre, TikTok et WhatsApp. Tu as un document{INSECABLE}? Dis-le-nous. Projet indépendant, sans lien avec les entreprises citées.
              </p>
            </div>
            <ListeSources sources={sourcesDuTelephone(telephone)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
