import { use, useState } from 'react';
import { chezToiDans, useChezToi } from '../../app/useChezToi';
import { useParametre } from '../../app/useParametre';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { Logement as Donnees } from '../../data/types';
import { motsDeLaPage } from '../../domaines/demenagements';
import { fourchette, louer, MOTS, prixDuTerrain, QUESTIONS, TAILLES, type Taille } from '../../domaines/logement';
import { francs, nombre } from '../../domaines/outils';
import { Bloc3D } from '../../ui/Bloc3D';
import culture from '../Culture/Culture.module.css';
import { Choix, Faits } from '../Culture/Faits';
import marche from '../Marche/Marche.module.css';
import { PageSujet, Partie, Rangee } from '../PageSujet';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import { lireNombre, Quantite } from '../Quantite';
import { sourcesDuLogement } from '../sources';
import telephone from '../Telephone/Telephone.module.css';
import { Ailleurs } from './Ailleurs';
import styles from './Logement.module.css';

let lecture: Promise<Donnees> | null = null;
const lire = () => (lecture ??= charger('logement'));

function Foyers({ foyers }: Donnees) {
  const [demandee, choisirQuestion] = useParametre('question');
  const chezMoi = useChezToi();
  const [demande, choisirLieu] = useParametre('lieu');
  const question = QUESTIONS.find((q) => q.id === demandee) ?? QUESTIONS[0];
  const lieu = foyers.lieux.find((l) => l.id === demande) ?? chezToiDans(chezMoi, foyers.lieux) ?? foyers.lieux[0]!;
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

export default function Logement() {
  const logement = use(lire());
  return (
    <PageSujet
      id="logement"
      titre={`Où habiter, et à quel prix${INSECABLE}?`}
      phrase={"Les loyers, les règles du bail, les terrains, et comment on habite dans le pays."}
      sommaire={[
        ['loyers', 'Louer'],
        ['bail', 'Le bail'],
        ['terrains', 'Acheter un terrain'],
        ['ciment', 'Le ciment'],
        ['foyers', 'Comment on habite'],
        ['mots', 'Les mots compliqués'],
      ]}
      voisines={['eau-et-courant', 'quartier', 'smig']}
      mots={motsDeLaPage('/logement', '/logement', MOTS)}
      methode={
        <>
          <p>
            <b>Les loyers</b>{INSECABLE}: aucun chiffre officiel n'existe. Ces fourchettes viennent d'un guide qui a lu les annonces. D'autres sites donnent plus, surtout à Marcory Zone 4 et à Angré. Elles sont notées D.
          </p>
          <p>
            <b>Hors d'Abidjan</b>{INSECABLE}: un seul guide, sans dire combien d'annonces il a lues. Pour San-Pédro et Man, il ne donne pas de prix pour un deux-pièces. Noté D.
          </p>
          <p>
            <b>Les terrains</b>{INSECABLE}: les prix sont ceux qu'estime une agence, sans la zone industrielle de Yopougon. La valeur pour les impôts est celle de l'administration, pour 2024 à 2026. Fais toujours vérifier les papiers avant de payer.
          </p>
          <p>
            <b>Le ciment</b>{INSECABLE}: la liste des prix maxima du ministère du Commerce, ville par ville. Un autre guide lit une limite plus haute à Abidjan, autour de 5{INSECABLE}300{INSECABLE}F. Nous suivons le tableau officiel. Le sable, le fer et les briques{INSECABLE}: n.d.
          </p>
          <p>
            <b>À la maison</b>{INSECABLE}: une enquête a posé les mêmes questions à des foyers de tout le pays, en 2021. «{INSECABLE}L'eau chez eux{INSECABLE}» veut dire un robinet, une pompe ou un puits protégé, dans la maison ou la cour. Des toilettes sûres gardent la saleté loin des gens{INSECABLE}; plusieurs foyers peuvent les partager.
          </p>
          <p>
            <b>Ce qui manque</b>{INSECABLE}: les loyers hors d'Abidjan et le prix des matériaux, car les sources se contredisent. Tu as un document{INSECABLE}? Dis-le-nous.
          </p>
        </>
      }
      sources={sourcesDuLogement(logement)}
    >
      <Rangee>
        <Loyers {...logement} />
      </Rangee>
      <Rangee>
        <Bail {...logement} />
        <Terrains {...logement} />
      </Rangee>
      <Ailleurs {...logement} />
      <Partie id="habiter" titre="Comment on habite">
        <Rangee>
          <Foyers {...logement} />
        </Rangee>
        <Rangee>
          <Statut {...logement} />
          <Manque {...logement} />
        </Rangee>
      </Partie>
    </PageSujet>
  );
}
