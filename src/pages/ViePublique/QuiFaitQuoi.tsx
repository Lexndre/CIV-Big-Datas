import { use, useState } from 'react';
import { useParametre } from '../../app/useParametre';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { Classement, ViePublique as Donnees } from '../../data/types';
import { derniereAnnee } from '../../domaines/nature';
import { nombre } from '../../domaines/outils';
import { Bloc3D } from '../../ui/Bloc3D';
import { Courbe } from '../../ui/Courbe';
import { useAnnee } from '../annees';
import culture from '../Culture/Culture.module.css';
import { Choix, Faits } from '../Culture/Faits';
import marche from '../Marche/Marche.module.css';
import { PageSujet, Rangee } from '../PageSujet';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import { Quantite } from '../Quantite';
import { sourcesDeQuiFaitQuoi } from '../sources';
import telephone from '../Telephone/Telephone.module.css';
import styles from './ViePublique.module.css';

let lecture: Promise<Donnees> | null = null;

const lire = () => (lecture ??= charger('vie-publique'));

function Qui({ qui }: Donnees) {
  const [demande, choisir] = useParametre('sujet');
  const sujet = qui.sujets.find((s) => s.id === demande) ?? qui.sujets[0]!;
  return (
    <Bloc3D id="qui" fond="#f5b32a" encre="#2b1a2e" flex="1 1 100%" rang={0}>
      <h2>Qui s'occupe de quoi{INSECABLE}?</h2>
      <p className={marche.resume}>Touche un sujet. La réponse est celle de la loi.</p>
      <div className={telephone.deux}>
        <ul className={telephone.lieux} aria-label="Sujets">
          {qui.sujets.map((s) => (
            <li key={s.id}>
              <button type="button" aria-pressed={s.id === sujet.id} onClick={() => choisir(s.id)}>
                <span>{s.nom}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className={culture.edition}>
          <div aria-live="polite">
            <h3>{sujet.nom}</h3>
            <strong className={styles.reponse}>C'est {sujet.qui}</strong>
            <p className={telephone.unite}>{sujet.detail}</p>
          </div>
          <p>
            Le conseil municipal a de {qui.conseil_min} à {qui.conseil_max} élus, selon la taille de la commune. Ils choisissent le maire. Ils se réunissent au moins tous les trois mois, et tu peux venir écouter.
          </p>
        </div>
      </div>
      <Preuve p={qui} />
    </Bloc3D>
  );
}

function Locaux({ locaux }: Donnees) {
  const [demande, choisir] = useParametre('niveau');
  const niveau = locaux.niveaux.find((n) => n.id === demande) ?? locaux.niveaux[0]!;
  return (
    <Bloc3D id="locaux" fond="#1b6f80" encre="#ffffff" flex="1.3 1 440px" rang={0}>
      <h2>Qui dirige près de chez toi{INSECABLE}?</h2>
      <p className={marche.resume}>Après les votes de septembre 2023</p>
      <Choix nom="Choisis un niveau" options={locaux.niveaux} choisi={niveau.id} choisir={choisir} />
      <Parts titre={`${niveau.nom}, sur ${niveau.total}`} lignes={niveau.lignes.map((l) => ({ nom: l.avant === null ? l.nom : `${l.nom} (${l.avant} en ${niveau.avant})`, part: l.part }))} max={niveau.total} ecrire={(n) => `${n} sur ${niveau.total}`} />
      <p>{niveau.note}</p>
      <Preuve p={locaux} />
    </Bloc3D>
  );
}

function Confiance({ confiance }: Donnees) {
  const [ou, choisir] = useState<'pays' | 'ville' | 'village'>('pays');
  return (
    <Bloc3D id="confiance" fond="#1f57a4" encre="#ffffff" flex="1.3 1 440px" rang={0}>
      <h2>À qui les gens font-ils confiance{INSECABLE}?</h2>
      <p className={marche.resume}>Sur 100 adultes interrogés en janvier 2024</p>
      <Choix
        nom="Choisis où"
        options={[
          { id: 'pays', nom: 'Tout le pays' },
          { id: 'ville', nom: 'En ville' },
          { id: 'village', nom: 'Au village' },
        ]}
        choisi={ou}
        choisir={(id) => choisir(id as typeof ou)}
      />
      <Parts titre="Confiance, sur 100 adultes" lignes={confiance.institutions.map((i) => ({ nom: i.nom, part: i[ou] }))} max={100} ecrire={(n) => nombre(n)} />
      <Preuve p={confiance} />
    </Bloc3D>
  );
}

const rangDe = (c: Classement, avant: string) => (
  <>
    {c.rang}e sur {c.pays} pays
    <small>
      {c.avant_rang}e en {avant}
    </small>
  </>
);

const Ailleurs = ({ confiance, corruption, presse }: Donnees) => (
  <Bloc3D id="ailleurs" fond="#2b1a2e" encre="#ffffff" flex="1 1 380px" rang={1}>
    <h2>Libertés et honnêteté</h2>
    <Faits
      lignes={[
        ["Se sentent libres de dire ce qu'ils pensent", `${nombre(confiance.libre_parler)} sur 100`],
        ['Se sentent libres de choisir leur vote', `${nombre(confiance.libre_voter)} sur 100`],
        ['Sont satisfaits de la démocratie', `${nombre(confiance.satisfaits)} sur 100`],
        ['Trouvent que les députés les écoutent', `${nombre(confiance.ecoute)} sur 100`],
      ]}
    />
    <p>Des organisations comparent aussi les pays entre eux. Plus la note est haute, mieux c'est.</p>
    <Faits
      lignes={[
        [
          `Lutte contre la corruption, ${corruption.debut}`,
          <>
            {corruption.note} sur 100
            <small>{corruption.avant_note} en 2024</small>
          </>,
        ],
        ['Son rang', rangDe(corruption, '2024')],
        [
          `Liberté de la presse, ${presse.debut}`,
          <>
            {nombre(presse.note, 1)} sur 100
            <small>{nombre(presse.avant_note, 1)} en 2025</small>
          </>,
        ],
        ['Son rang', rangDe(presse, '2025')],
      ]}
    />
    <Preuve p={{ ...presse, fiabilite: 'C', sources: [...confiance.sources, ...corruption.sources, ...presse.sources] }} />
  </Bloc3D>
);

function Femmes({ femmes }: Donnees) {
  const fin = derniereAnnee(femmes);
  const { saisie, setSaisie, annee, consigne } = useAnnee(femmes.debut_serie, fin, null);
  const i = annee - femmes.debut_serie;
  const ecrire = (n: number | null | undefined) => (n == null ? 'n.d.' : nombre(n, 1));
  return (
    <Bloc3D id="femmes" fond="#0f7a4c" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Les femmes à l'Assemblée</h2>
      <div className={telephone.deux}>
        <div className={`${telephone.courbe} ${styles.courbe}`}>
          <p>
            Femmes sur 100 députés, de {femmes.debut_serie} à {fin}
          </p>
          <p className={telephone.legende}>
            <span>Côte d'Ivoire</span>
            <span>Monde</span>
          </p>
          <Courbe valeurs={femmes.valeurs} autre={femmes.monde} debut={femmes.debut_serie} annee={annee} min={0} max={30} reperes={[0, 10, 20, 30]} annees={[2000, 2010, 2020]} choisir={(x) => setSaisie(String(x))} />
        </div>
        <div className={culture.edition}>
          <div className={population.age}>
            <Quantite nom="Année" valeur={saisie} max={fin} changer={setSaisie} />
          </div>
          <div className={culture.edition} style={{ flex: 1 }} aria-live="polite">
            {consigne && <p>{consigne}</p>}
            <strong className={culture.compte}>{ecrire(femmes.valeurs[i])}</strong>
            <p className={telephone.unite}>femmes sur 100 députés</p>
            <Faits
              lignes={[
                ['Le monde, la même année', ecrire(femmes.monde[i])],
                ['En avril 2026', `${femmes.elues} femmes sur ${femmes.sieges} sièges`],
              ]}
            />
            <p>Depuis 2019, une loi demande au moins {femmes.candidates} femmes sur 100 candidats.</p>
          </div>
        </div>
      </div>
      <Preuve p={femmes} />
    </Bloc3D>
  );
}

export default function QuiFaitQuoi() {
  const vie = use(lire());
  return (
    <PageSujet
      id="qui-fait-quoi"
      titre={`Qui décide de quoi${INSECABLE}?`}
      phrase={"Ta mairie, ta région, l'État, et ce que les gens en pensent."}
      sommaire={[
        ['qui', "Qui s'occupe de quoi"],
        ['locaux', 'Mairies et régions'],
        ['confiance', 'La confiance'],
        ['ailleurs', 'Face aux autres pays'],
        ['femmes', 'Les femmes élues'],
      ]}
      voisines={['elections', 'demarches', 'numeros-utiles']}
      methode={
        <>
          <p>
            <b>Sans parti pris</b>{INSECABLE}: cette page donne des nombres, pas des avis. Elle ne cite aucun nom de personne.
          </p>
          <p>
            <b>Qui s'occupe de quoi</b>{INSECABLE}: c'est la loi de 2003. Elle confiait les lycées et les hôpitaux généraux aux départements. Depuis 2011, il n'y a plus que les régions et les communes{INSECABLE}: nous écrivons donc «{INSECABLE}la région{INSECABLE}». Dans la vie de tous les jours, l'État s'en charge encore souvent.
          </p>
          <p>
            <b>La confiance</b>{INSECABLE}: Afrobarometer a interrogé {nombre(vie.confiance.personnes)} adultes, à 3 points près. Nous additionnons ceux qui font confiance «{INSECABLE}partiellement{INSECABLE}» et «{INSECABLE}beaucoup{INSECABLE}». La question a été posée avant la fin de la Commission électorale.
          </p>
          <p>
            <b>Les classements</b>{INSECABLE}: la note de corruption vient de Transparency International, celle de la presse de Reporters sans frontières. Elles reposent surtout sur des avis d'experts et de journalistes.
          </p>
        </>
      }
      sources={sourcesDeQuiFaitQuoi(vie)}
    >
      <Rangee>
        <Qui {...vie} />
      </Rangee>
      <Rangee>
        <Locaux {...vie} />
        <Ailleurs {...vie} />
      </Rangee>
      <Rangee>
        <Confiance {...vie} />
      </Rangee>
      <Rangee>
        <Femmes {...vie} />
      </Rangee>
    </PageSujet>
  );
}
