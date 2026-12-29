import { use, useState } from 'react';
import { Link } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { useParametre } from '../../app/useParametre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { Logement as Donnees, PreuvePrix, PrixOfficiels } from '../../data/types';
import { MESURES, MOTS, QUESTIONS, TAILLES, coutAppareil, fourchette, litresParJour, louer, prixDuKwh, prixDuTerrain, type Mesure, type Taille } from '../../domaines/logement';
import { derniereAnnee } from '../../domaines/nature';
import { enPart, francs, nombre } from '../../domaines/outils';
import { gros, signe } from '../../domaines/telephone';
import { Bloc3D } from '../../ui/Bloc3D';
import { Courbe } from '../../ui/Courbe';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import culture from '../Culture/Culture.module.css';
import { Choix, Faits } from '../Culture/Faits';
import economie from '../Economie/Economie.module.css';
import { ListeSources } from '../ListeSources';
import marche from '../Marche/Marche.module.css';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { Quantite, lireNombre } from '../Quantite';
import telephone from '../Telephone/Telephone.module.css';
import { useAnnee } from '../annees';
import communs from '../pratique.module.css';
import { sourcesDuLogement } from '../sources';
import { Ailleurs } from './Ailleurs';
import styles from './Logement.module.css';

let lecture: Promise<[Donnees, PrixOfficiels]> | null = null;
const lire = () => (lecture ??= Promise.all([charger('logement'), charger('prix-officiels')]));

/** La preuve d'une caisse qui montre aussi quelques chiffres d'un autre relevé. */
const avec = (p: PreuvePrix, autre: PreuvePrix): PreuvePrix => ({ ...p, sources: [...p.sources, ...autre.sources] });

function Foyers({ foyers }: Donnees) {
  const [demandee, choisirQuestion] = useParametre('question');
  const [demande, choisirLieu] = useParametre('lieu');
  const question = QUESTIONS.find((q) => q.id === demandee) ?? QUESTIONS[0];
  const lieu = foyers.lieux.find((l) => l.id === demande) ?? foyers.lieux[0]!;
  return (
    <Bloc3D id="foyers" fond="#f5b32a" encre="#2b1a2e" flex="1 1 100%" rang={0}>
      <h2>Qu'est-ce qu'il y a à la maison{INSECABLE}?</h2>
      <p className={marche.resume}>Sur 100 foyers, en 2021. Touche un lieu.</p>
      <Choix nom="Choisis une question" options={QUESTIONS} choisi={question.id} choisir={choisirQuestion} clair />
      <div className={telephone.deux}>
        <ul className={`${telephone.lieux} ${styles.hauts}`} aria-label={question.titre}>
          {foyers.lieux.map((l) => (
            <li key={l.id}>
              <button type="button" aria-pressed={l.id === lieu.id} aria-label={`${l.nom}, ${nombre(l[question.id])} foyers sur 100`} onClick={() => choisirLieu(l.id)}>
                <span>{l.nom}</span>
                <b>{nombre(l[question.id])}</b>
              </button>
            </li>
          ))}
        </ul>
        <div className={culture.edition} aria-live="polite">
          <h3>{lieu.nom}</h3>
          <dl className={styles.mesures}>
            {QUESTIONS.map((q) => (
              <div key={q.id} className={q.id === question.id ? styles.choisie : undefined}>
                <dt>{q.titre}</dt>
                <dd>{nombre(lieu[q.id])}</dd>
                <i aria-hidden="true" style={{ width: `${lieu[q.id]}%` }} />
              </div>
            ))}
          </dl>
        </div>
      </div>
      <Preuve p={foyers} />
    </Bloc3D>
  );
}

function Statut({ statut }: Donnees) {
  const [ou, choisir] = useState<'ville' | 'village'>('ville');
  return (
    <Bloc3D id="statut" fond="#1f57a4" encre="#ffffff" flex="1.2 1 400px" rang={0}>
      <h2>Propriétaire ou locataire{INSECABLE}?</h2>
      <p className={marche.resume}>Dans tout le pays, {statut.proprietaires} foyers sur 100 sont chez eux.</p>
      <Choix
        nom="Choisis où"
        options={[
          { id: 'ville', nom: 'En ville' },
          { id: 'village', nom: 'Au village' },
        ]}
        choisi={ou}
        choisir={(id) => choisir(id as typeof ou)}
      />
      <Parts titre="Foyers sur 100" lignes={statut.liste.map((s) => ({ nom: s.nom, part: s[ou] }))} max={100} ecrire={(n) => nombre(n)} />
      <Preuve p={statut} />
    </Bloc3D>
  );
}

const Manque = ({ manque }: Donnees) => (
  <Bloc3D id="manque" fond="#2b1a2e" encre="#ffffff" flex="1 1 360px" rang={1}>
    <h2>Il manque des maisons</h2>
    <strong className={culture.compte}>{nombre(manque.deficit)}</strong>
    <p className={telephone.unite}>logements au moins, d'après l'État</p>
    <Faits
      lignes={[
        [`Prévus pour ${manque.horizon}`, nombre(manque.objectif)],
        ['Construits, fin 2024', `environ ${nombre(manque.realises)}`],
        ["Programme d'urgence", `${nombre(manque.urgence)} prévus`],
      ]}
    />
    <p>Ce sont les logements sociaux et économiques, ceux que l'État aide à payer.</p>
    <Preuve p={manque} />
  </Bloc3D>
);

function Budget({ loyers, bail, taille }: Pick<Donnees, 'loyers' | 'bail'> & { taille: Taille }) {
  const [saisie, setSaisie] = useState(String(taille.budget));
  const budget = lireNombre(saisie, 1_000_000) ?? 0;
  const communes = louer(loyers.communes, taille.id, budget);
  const possibles = communes.filter((c) => c.possible).length;
  const haut = Math.max(...communes.map((c) => c.max));
  const mois = bail.avance + bail.caution;
  return (
    <>
      <div className={`${population.age} ${styles.champs}`}>
        <Quantite nom="Mon loyer au plus, en F" valeur={saisie} max={1_000_000} changer={setSaisie} />
      </div>
      <p className={styles.bilan} aria-live="polite">
        {possibles ? (
          <>
            Tu peux chercher dans <b>{possibles === communes.length ? `les ${possibles} communes` : `${possibles} commune${possibles > 1 ? 's' : ''} sur ${communes.length}`}</b>. À l'entrée, prévois jusqu'à <b>{francs(budget * mois)}</b>{INSECABLE}: {bail.avance} mois d'avance et {bail.caution} mois de caution.
          </>
        ) : (
          <>Aucune commune à ce prix. Le premier loyer est à {francs(communes[0]!.min)}.</>
        )}
      </p>
      <ol className={styles.communes} aria-label={`Loyers, ${taille.nom.toLowerCase()}`}>
        {communes.map((c) => (
          <li key={c.id} className={c.possible ? styles.possible : undefined}>
            <span>{c.nom}</span>
            <span className={styles.bande} aria-hidden="true">
              <i style={{ left: `${(c.min / haut) * 100}%`, right: `${100 - (c.max / haut) * 100}%` }} />
              {budget > 0 && budget <= haut && <u style={{ left: `${(budget / haut) * 100}%` }} />}
            </span>
            <b>
              {nombre(c.min)} à {francs(c.max)}
            </b>
          </li>
        ))}
      </ol>
    </>
  );
}

function Loyers({ loyers, bail }: Donnees) {
  const [demande, choisir] = useParametre('taille');
  const taille = TAILLES.find((t) => t.id === demande) ?? TAILLES[1];
  return (
    <Bloc3D id="loyers" fond="#0f7a4c" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Où louer avec ton budget{INSECABLE}?</h2>
      <p className={marche.resume}>À Abidjan, par mois, sans l'eau ni le courant. Ce sont les prix demandés dans les annonces, pas des prix officiels.</p>
      <Choix nom="Choisis une taille" options={TAILLES} choisi={taille.id} choisir={choisir} />
      <Budget key={taille.id} loyers={loyers} bail={bail} taille={taille} />
      <Preuve p={loyers} />
    </Bloc3D>
  );
}

const Bail = ({ bail }: Donnees) => (
  <Bloc3D id="bail" fond="#6d3a83" encre="#ffffff" flex="1 1 360px" rang={0}>
    <h2>Louer{INSECABLE}: ce que dit la loi</h2>
    <Faits
      lignes={[
        ["L'avance, au plus", `${bail.avance} mois de loyer`],
        ['La caution, au plus', `${bail.caution} mois de loyer`],
        ['Si le propriétaire en demande plus', `${francs(bail.amende)} d'amende`],
        ['Le contrat', 'écrit, toujours'],
        ['Le loyer peut changer', `après ${bail.revision} ans`],
        ['La caution est rendue', `sous ${bail.restitution} jours`],
      ]}
    />
    <p>Demande un reçu pour chaque paiement. Fais noter l'état de la maison quand tu entres et quand tu sors.</p>
    <Preuve p={bail} />
  </Bloc3D>
);

function Terrains({ terrains }: Donnees) {
  const [demande, choisir] = useParametre('terrain');
  const [saisie, setSaisie] = useState('400');
  const metres = lireNombre(saisie, 10_000) ?? 0;
  const lieu = terrains.lieux.find((t) => t.id === demande) ?? terrains.lieux.find((t) => t.id === 'bingerville')!;
  const cout = prixDuTerrain(lieu, metres);
  return (
    <Bloc3D id="terrains" fond="#f5b32a" encre="#2b1a2e" flex="1.4 1 480px" rang={1}>
      <h2>Le prix d'un terrain</h2>
      <p className={marche.resume}>Le prix change beaucoup d'une rue à l'autre. Touche un lieu.</p>
      <ul className={`${telephone.lieux} ${culture.boutons}`} aria-label="Lieux">
        {terrains.lieux.map((t) => (
          <li key={t.id}>
            <button type="button" aria-pressed={t.id === lieu.id} onClick={() => choisir(t.id)}>
              <span>{t.nom}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className={`${population.age} ${styles.champs}`}>
        <Quantite nom="Mètres carrés" valeur={saisie} max={10_000} changer={setSaisie} />
      </div>
      <div aria-live="polite">
        <p className={styles.bilan}>
          {lieu.nom}{INSECABLE}: <b>{metres ? fourchette(cout.min, cout.max) : 'n.d.'}</b>
        </p>
        <p className={telephone.unite}>
          Le mètre carré{INSECABLE}: {fourchette(lieu.min, lieu.max)}. {lieu.impots === null ? 'Valeur pour les impôts\u00a0: n.d.' : `Pour les impôts, il vaut ${francs(lieu.impots)}.`}
        </p>
      </div>
      <Preuve p={terrains} />
    </Bloc3D>
  );
}

const Courant = ({ courant, compteurs }: Donnees) => (
  <Bloc3D id="courant" fond="#b8350f" encre="#ffffff" flex="1.3 1 440px" rang={0}>
    <h2>D'où vient le courant{INSECABLE}?</h2>
    <p className={marche.resume}>
      {nombre(courant.total)}
      {INSECABLE}GWh produits en 2025
    </p>
    <Parts titre="Électricité produite, par source" lignes={courant.production.map((p) => ({ nom: p.nom, part: (p.gwh / courant.total) * 100 }))} max={100} ecrire={enPart} />
    <Faits
      lignes={[
        ['Vendu aux pays voisins', `${nombre(courant.exporte)}${INSECABLE}GWh`],
        [
          'Les abonnés',
          <>
            {gros(courant.abonnes)}
            <small>contre {gros(courant.abonnes_2011)} en 2011</small>
          </>,
        ],
        [
          'Les localités reliées',
          <>
            {enPart(courant.part_localites)}
            <small>contre {enPart(courant.part_localites_2011)} en 2011</small>
          </>,
        ],
        [
          'Les coupures, en un an',
          <>
            {nombre(courant.coupures, 1)} heures
            <small>contre {courant.coupures_2010} heures en 2010</small>
          </>,
        ],
        [
          'Utilisé par habitant, en 2024',
          <>
            {nombre(courant.par_habitant)}
            {INSECABLE}kWh
            <small>dans le monde{INSECABLE}: {nombre(courant.par_habitant_monde)}</small>
          </>,
        ],
        [
          "Peuvent payer d'avance, en 2022",
          <>
            plus de {compteurs.prepayes}{INSECABLE}%
            <small>{nombre(compteurs.a_distance / 1e6, 1)} millions de compteurs lus à distance</small>
          </>,
        ],
      ]}
    />
    <p>Une localité reliée, ce n'est pas toute la localité branchée.</p>
    <Preuve p={{ ...courant, sources: [...courant.sources, ...compteurs.sources] }} />
  </Bloc3D>
);

const Barrages = ({ barrages, courant }: Donnees) => (
  <Bloc3D id="barrages" fond="#1f57a4" encre="#ffffff" flex="1 1 360px" rang={1}>
    <h2>Les huit barrages</h2>
    <p className={marche.resume}>Leur force, en mégawatts</p>
    <Parts titre="Barrages, en mégawatts" lignes={barrages.liste.map((b) => ({ nom: `${b.nom}, ${b.annee}`, part: b.mw }))} max={barrages.liste[0]!.mw} ecrire={(n) => nombre(n)} />
    <p>
      Avec le gaz et le soleil, toutes les centrales font {nombre(courant.puissance)}
      {INSECABLE}MW. C'était {nombre(courant.puissance_2011)} en 2011.
    </p>
    <Preuve p={avec(barrages, courant)} />
  </Bloc3D>
);

function Appareil({ appareil, kwh }: { appareil: Donnees['appareils']['liste'][number]; kwh: number }) {
  const [watts, setWatts] = useState(String(appareil.watts));
  const [heures, setHeures] = useState(String(appareil.heures));
  const cout = coutAppareil(lireNombre(watts, 10_000) ?? 0, lireNombre(heures, 24) ?? 0, kwh);
  return (
    <div className={telephone.deux}>
      <div className={`${population.age} ${styles.champs}`} style={{ alignContent: 'start', justifyContent: 'start' }}>
        <Quantite nom="Watts" valeur={watts} max={10_000} changer={setWatts} />
        <Quantite nom="Heures par jour" valeur={heures} max={24} changer={setHeures} />
        <p className={telephone.unite}>Les watts sont écrits sur l'étiquette de l'appareil. Un frigo s'arrête et repart{INSECABLE}: il ne tourne vraiment que 8 heures par jour environ.</p>
      </div>
      <div className={culture.edition} aria-live="polite">
        <strong className={culture.compte}>{francs(Math.round(cout.francs))}</strong>
        <p className={telephone.unite}>par mois, pour {nombre(cout.kwh, 1)}{INSECABLE}kWh</p>
        <p>Au tarif général, à {francs(kwh)} le kWh, sans l'abonnement ni les taxes.</p>
        <p>
          <Link className={telephone.lien} to="/prix-officiels#electricite">
            Calcule ta facture
          </Link>
        </p>
      </div>
    </div>
  );
}

function Appareils({ appareils, kwh }: Pick<Donnees, 'appareils'> & { kwh: number }) {
  const [demande, choisir] = useParametre('appareil');
  const appareil = appareils.liste.find((a) => a.id === demande) ?? appareils.liste[1]!;
  return (
    <Bloc3D id="appareils" fond="#0f7a4c" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Combien coûte un appareil{INSECABLE}?</h2>
      <Choix nom="Choisis un appareil" options={appareils.liste} choisi={appareil.id} choisir={choisir} />
      <Appareil key={appareil.id} appareil={appareil} kwh={kwh} />
      <Preuve p={appareils} />
    </Bloc3D>
  );
}

function Robinet({ robinet }: Donnees) {
  const [demande, choisir] = useParametre('zone');
  const zone = robinet.zones.find((z) => z.id === demande) ?? robinet.zones[0]!;
  return (
    <Bloc3D id="robinet" fond="#1b6f80" encre="#ffffff" flex="1.1 1 400px" rang={0}>
      <h2>L'eau du robinet</h2>
      <Choix nom="Choisis une zone" options={robinet.zones} choisi={zone.id} choisir={choisir} />
      <div className={culture.edition} style={{ flex: 1 }} aria-live="polite">
        <strong className={culture.compte}>{gros(zone.clients)}</strong>
        <p className={telephone.unite}>de clients de la SODECI, fin 2025</p>
        <Faits
          lignes={[
            ['Nouveaux clients en un an', signe(zone.clients - zone.avant, nombre)],
            ["L'eau produite dans l'année", `${gros(zone.produit)} de m³`],
            ["L'eau vendue", `${gros(zone.facture)} de m³`],
            ['Produite, mais pas facturée', enPart((1 - zone.facture / zone.produit) * 100)],
            ['Par client et par jour', `${nombre(Math.round(litresParJour(zone) / 10) * 10)} litres`],
          ]}
        />
      </div>
      <p>Un client, c'est un compteur. Il peut servir à toute une cour.</p>
      <Preuve p={robinet} />
    </Bloc3D>
  );
}

const Corvee = ({ corvee, branchement }: Donnees) => (
  <Bloc3D id="corvee" fond="#8f2a4a" encre="#ffffff" flex="1 1 380px" rang={1}>
    <h2>Qui va chercher l'eau{INSECABLE}?</h2>
    <p className={marche.resume}>Sur 100 habitants qui n'ont pas l'eau chez eux, en 2021</p>
    <Parts titre="Qui va chercher l'eau" lignes={corvee.qui} max={100} ecrire={(n) => nombre(n)} />
    <Faits
      lignes={[
        ['Au village, à plus de 30 minutes', `${nombre(corvee.loin_village)} foyers sur 100`],
        [
          'Se brancher à la SODECI',
          <>
            {francs(branchement.normal)}
            <small>compteur compris, en {branchement.delai} jours</small>
          </>,
        ],
        [
          'Le branchement aidé',
          <>
            {francs(branchement.social)}
            <small>si tu habites ta maison, avec 3 robinets au plus</small>
          </>,
        ],
      ]}
    />
    <Preuve p={avec(corvee, branchement)} />
  </Bloc3D>
);

function Suivi({ logement, mesure }: { logement: Donnees; mesure: Mesure }) {
  const serie = logement.evolution[mesure.id];
  const fin = derniereAnnee(serie);
  const { saisie, setSaisie, annee, consigne } = useAnnee(serie.debut_serie, fin, null);
  const i = annee - serie.debut_serie;
  const ecrire = (n: number | null | undefined) => (n == null ? 'n.d.' : nombre(n));
  const pas = 10;
  const premiere = Math.ceil(serie.debut_serie / pas) * pas;
  return (
    <>
      <div className={telephone.deux}>
        <div className={`${telephone.courbe} ${styles.courbe}`}>
          <p>
            Sur 100, de {serie.debut_serie} à {fin}
          </p>
          <p className={telephone.legende}>
            <span>Côte d'Ivoire</span>
            <span>Monde</span>
          </p>
          <Courbe valeurs={serie.valeurs} autre={serie.monde} debut={serie.debut_serie} annee={annee} min={0} max={100} reperes={[0, 50, 100]} annees={Array.from({ length: Math.floor((fin - premiere) / pas) + 1 }, (_, n) => premiere + n * pas)} choisir={(x) => setSaisie(String(x))} />
        </div>
        <div className={culture.edition}>
          <div className={population.age}>
            <Quantite nom="Année" valeur={saisie} max={fin} changer={setSaisie} />
          </div>
          <div className={culture.edition} style={{ flex: 1 }} aria-live="polite">
            {consigne && <p>{consigne}</p>}
            <strong className={culture.compte}>{ecrire(serie.valeurs[i])}</strong>
            <p className={telephone.unite}>{mesure.unite}</p>
            <Faits
              lignes={[
                ['Le monde, la même année', ecrire(serie.monde[i])],
                ...(serie.ville.at(-1) == null
                  ? []
                  : [['En ville', ecrire(serie.ville[i])] as const, ['Au village', ecrire(serie.village[i])] as const]),
                ['Dix ans plus tôt', ecrire(serie.valeurs[i - 10])],
              ]}
            />
          </div>
        </div>
      </div>
      <Preuve p={serie} />
    </>
  );
}

function Evolution({ logement }: { logement: Donnees }) {
  const [demande, choisir] = useParametre('mesure');
  const mesure = MESURES.find((m) => m.id === demande) ?? MESURES[0];
  return (
    <Bloc3D id="evolution" fond="#b8350f" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Ce qui a changé avec les années</h2>
      <Choix nom="Choisis une mesure" options={MESURES} choisi={mesure.id} choisir={choisir} />
      <Suivi key={mesure.id} logement={logement} mesure={mesure} />
    </Bloc3D>
  );
}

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

export default function Logement() {
  const [logement, prixOfficiels] = use(lire());
  useAncre();
  return (
    <Cadre pleinEcran>
      <title>{`Logement, eau et énergie · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Logement, eau et énergie</h1>
            <p>Où on vit, à quel prix, avec quel confort.</p>
            <p className={population.sauts}>
              <a href="#louer">Louer ou acheter</a>
              <a href="#electricite">Le courant</a>
              <a href="#eau">L'eau</a>
              <a href="#mots">Les mots compliqués</a>
            </p>
          </div>
          <div className={prix.caisses}>
            <Foyers {...logement} />
          </div>
          <div className={prix.caisses}>
            <Statut {...logement} />
            <Manque {...logement} />
          </div>
          <section id="louer" className={population.evolution}>
            <h2>Louer ou acheter</h2>
            <div className={prix.caisses}>
              <Loyers {...logement} />
            </div>
            <div className={prix.caisses}>
              <Bail {...logement} />
              <Terrains {...logement} />
            </div>
            <Ailleurs {...logement} />
          </section>
          <section id="electricite" className={population.evolution}>
            <h2>Le courant</h2>
            <div className={prix.caisses}>
              <Courant {...logement} />
              <Barrages {...logement} />
            </div>
            <div className={prix.caisses}>
              <Appareils appareils={logement.appareils} kwh={prixDuKwh(prixOfficiels)} />
            </div>
          </section>
          <section id="eau" className={population.evolution}>
            <h2>L'eau</h2>
            <div className={prix.caisses}>
              <Robinet {...logement} />
              <Corvee {...logement} />
            </div>
            <div className={prix.caisses}>
              <Evolution logement={logement} />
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
                <b>À la maison</b>{INSECABLE}: une enquête a posé les mêmes questions à des foyers de tout le pays, en 2021. «{INSECABLE}L'eau chez eux{INSECABLE}» veut dire un robinet, une pompe ou un puits protégé, dans la maison ou la cour. Des toilettes sûres gardent la saleté loin des gens{INSECABLE}; plusieurs foyers peuvent les partager.
              </p>
              <p>
                <b>Les loyers</b>{INSECABLE}: aucun chiffre officiel n'existe. Ces fourchettes viennent d'un guide qui a lu les annonces. D'autres sites donnent plus, surtout à Marcory Zone 4 et à Angré. Elles sont notées D.
              </p>
              <p>
                <b>Hors d'Abidjan</b>{INSECABLE}: un seul guide, sans dire combien d'annonces il a lues. Pour San-Pédro et Man, il ne donne pas de prix pour un deux-pièces. Noté D.
              </p>
              <p>
                <b>Le ciment</b>{INSECABLE}: la liste des prix maxima du ministère du Commerce, ville par ville. Un autre guide lit une limite plus haute à Abidjan, autour de 5{INSECABLE}300{INSECABLE}F. Nous suivons le tableau officiel. Le sable, le fer et les briques{INSECABLE}: n.d.
              </p>
              <p>
                <b>Les terrains</b>{INSECABLE}: les prix sont ceux qu'estime une agence, sans la zone industrielle de Yopougon. La valeur pour les impôts est celle de l'administration, pour 2024 à 2026. Fais toujours vérifier les papiers avant de payer.
              </p>
              <p>
                <b>Le courant</b>{INSECABLE}: CI-ENERGIES donne deux nombres de localités reliées, 8{INSECABLE}507 et 9{INSECABLE}472. Nous gardons le premier, présenté en décembre 2026. Les heures de coupure sont une moyenne{INSECABLE}: certains quartiers en ont bien plus.
              </p>
              <p>
                <b>Les barrages</b>{INSECABLE}: la liste vient de Wikipédia. L'année est celle de la mise en route.
              </p>
              <p>
                <b>Les appareils</b>{INSECABLE}: les watts sont des exemples pris au Sénégal. Lis ceux de ton appareil et change le nombre.
              </p>
              <p>
                <b>D'une année à l'autre</b>{INSECABLE}: la Banque mondiale compte des habitants, l'enquête compte des foyers. Les deux nombres ne sont donc pas tout à fait les mêmes.
              </p>
              <p>
                <b>Ce qui manque</b>{INSECABLE}: les loyers hors d'Abidjan, les coupures par quartier, le prix des matériaux (les sources se contredisent), les compteurs prépayés et les ordures. Tu as un document{INSECABLE}? Dis-le-nous. Projet indépendant, sans lien avec les entreprises citées.
              </p>
            </div>
            <ListeSources sources={sourcesDuLogement(logement)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
