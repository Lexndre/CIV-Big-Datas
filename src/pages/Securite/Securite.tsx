import { use } from 'react';
import { Link } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { NumeroUtile, Securite as Donnees } from '../../data/types';
import { enPart, nombre } from '../../domaines/outils';
import { CHEMIN_QUESTIONS } from '../../domaines/registre';
import { estSentiEnDanger, heuresEntre, parJour } from '../../domaines/securite';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import { Faits } from '../Culture/Faits';
import famille from '../Famille/Famille.module.css';
import { ListeSources } from '../ListeSources';
import marche from '../Marche/Marche.module.css';
import { NotreCalcul } from '../NotreCalcul';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import communs from '../pratique.module.css';
import { sourcesDeLaSecurite } from '../sources';
import styles from './Securite.module.css';

const URGENCES = ['pompiers', 'samu', 'police'];

let lecture: Promise<{ s: Donnees; urgences: NumeroUtile[] }> | null = null;
const lire = () => (lecture ??= Promise.all([charger('securite'), charger('numeros-utiles')]).then(([s, numeros]) => ({ s, urgences: URGENCES.map((id) => numeros.find((n) => n.id === id)!) })));

const Route = ({ s: { route: r } }: { s: Donnees }) => (
  <Bloc3D id="route" fond="#b8350f" encre="#ffffff" flex="1.3 1 440px" rang={0}>
    <h2>Les accidents de la route</h2>
    <div className={population.total}>
      <GrosChiffre taille={64}>{`${nombre(r.morts)} morts`}</GrosChiffre>
      <p className={prix.periode}>environ, en un an. Et plus de {nombre(r.blesses)} blessés.</p>
    </div>
    <Parts titre="Accidents de la route par an" lignes={r.annees.map((a) => ({ nom: `Accidents en ${a.annee}`, part: a.accidents }))} max={16_000} ecrire={(n) => nombre(n)} />
    <h3 className={famille.titre}>Qui est touché</h3>
    <Parts titre="Les victimes de la route" lignes={r.victimes} max={60} ecrire={enPart} />
    <NotreCalcul p={r}>Cela fait un mort toutes les {heuresEntre(r.morts)} heures.</NotreCalcul>
  </Bloc3D>
);

const Motos = ({ s: { route: r } }: { s: Donnees }) => {
  const [premiere, derniere] = [r.annees[0]!, r.annees.at(-1)!];
  return (
    <Bloc3D id="motos" fond="#2b1a2e" encre="#ffffff" flex="1 0 auto" rang={1}>
      <h2>Avec une moto</h2>
      <Parts titre="Morts dans un accident avec une moto" lignes={r.annees.map((a) => ({ nom: `Morts en ${a.annee}`, part: a.morts_motos }))} max={500} ecrire={(n) => nombre(n)} />
      <p>
        En {derniere.annee}, une moto était dans {nombre(derniere.motos!)} accidents. En {premiere.annee}, dans {nombre(premiere.motos!)}.
      </p>
      <Preuve p={r} />
    </Bloc3D>
  );
};

const Recents = ({ s: { recents: r } }: { s: Donnees }) => (
  <Bloc3D id="recents" fond="#1b6f80" encre="#ffffff" flex="1 0 auto" rang={2}>
    <h2>En 2026</h2>
    <Faits
      lignes={r.periodes.flatMap((p) => [
        [p.nom, `${nombre(p.accidents)} accidents`] as const,
        ['Morts et blessés', `${nombre(p.morts)} et ${nombre(p.blesses)}`] as const,
        ['Morts par jour', nombre(parJour(p.morts, p.jours), 1)] as const,
      ])}
    />
    <Preuve p={r} />
  </Bloc3D>
);

const Danger = ({ s: { danger: d } }: { s: Donnees }) => (
  <Bloc3D id="danger" fond="#6d3a83" encre="#ffffff" flex="1.2 1 420px" rang={0}>
    <h2>Se sentir en danger chez soi</h2>
    <div className={population.total}>
      <GrosChiffre taille={60}>{`${nombre(estSentiEnDanger(d))} sur 100`}</GrosChiffre>
      <p className={prix.periode}>
        adultes, chez eux ou dans leur quartier, au moins une fois dans l'année. En {d.avant.annee}
        {INSECABLE}: {d.avant.part}.
      </p>
    </div>
    <Parts titre="Se sont sentis en danger" lignes={d.groupes} max={60} ecrire={enPart} />
    <h3 className={famille.titre}>Combien de fois dans l'année</h3>
    <Faits lignes={d.reponses.map((r) => [r.nom, enPart(r.part)] as const)} />
    <Preuve p={d} />
  </Bloc3D>
);

const Recours = ({ s: { recours: r } }: { s: Donnees }) => (
  <Bloc3D id="recours" fond="#1f57a4" encre="#ffffff" flex="1 0 auto" rang={1}>
    <h2>Vers qui on va d'abord</h2>
    <Parts titre="À qui on demande de l'aide en premier" lignes={r.tous} max={50} ecrire={enPart} />
    <Faits
      lignes={[
        ['La police, en ville', enPart(r.ville)],
        ['Les chefs, au village', enPart(r.village)],
        ['Un poste de police à pied, en ville', enPart(r.a_pied.ville)],
        ['Un poste de police à pied, au village', enPart(r.a_pied.village)],
      ]}
    />
    <Preuve p={r} />
  </Bloc3D>
);

const Urgences = ({ urgences }: { urgences: NumeroUtile[] }) => (
  <Bloc3D id="urgences" fond="#f5b32a" encre="#2b1a2e" flex="1 0 auto" rang={2}>
    <h2>Qui appeler</h2>
    <Faits lignes={urgences.map((n) => [n.nom, <a key={n.id} href={`tel:${n.numero.replaceAll(' ', '')}`} className={styles.appel}>{n.numero}</a>] as const)} />
    <p>Dis d'abord où tu es{INSECABLE}: la commune, le carrefour, un endroit connu à côté.</p>
    <Link to="/numeros-utiles" className={marche.envoyer}>
      Tous les numéros utiles
    </Link>
  </Bloc3D>
);

const LePays = ({ s: { pays, indice: i } }: { s: Donnees }) => (
  <Bloc3D id="pays" fond="#0f7a4c" encre="#ffffff" flex="1 1 380px" rang={0}>
    <h2>Le pays est-il sûr{INSECABLE}?</h2>
    <Parts
      titre="Ce que les gens pensent de la sécurité du pays"
      lignes={[
        { nom: 'Le pays est sûr', part: pays.sur },
        { nom: 'Plus sûr que cinq ans avant', part: pays.mieux },
        { nom: 'Moins sûr que cinq ans avant', part: pays.moins_bien },
      ]}
      max={100}
      ecrire={enPart}
    />
    <Preuve p={pays} />
    <h3 className={famille.titre}>L'indice du gouvernement</h3>
    <p>
      Il est passé de {nombre(i.premier.valeur, 1)} en {i.premier.annee} à {nombre(i.dernier.valeur, 1)} en {i.dernier.annee}. Plus il est bas, mieux c'est. La façon de le calculer{INSECABLE}: n.d.
    </p>
    <Preuve p={i} />
  </Bloc3D>
);

const Parle = () => (
  <Bloc3D id="ta-securite" fond="#4a3b56" encre="#ffffff" flex="1 1 380px" rang={1}>
    <h2>Et toi, tu te sens comment{INSECABLE}?</h2>
    <p>Personne n'a compté la peur selon l'heure et le lieu. Sept questions, sans ton nom. On ne demande pas l'endroit exact.</p>
    <Faits
      lignes={[
        ['Dans la rue, le jour', 'n.d.'],
        ['Dans la rue, la nuit', 'n.d.'],
        ['Dans les transports', 'n.d.'],
        ['Un accident dans la famille', 'n.d.'],
        ['Le casque et la ceinture', 'n.d.'],
      ]}
    />
    <Link to={CHEMIN_QUESTIONS} className={marche.envoyer}>
      Répondre aux questions
    </Link>
  </Bloc3D>
);

export default function Securite() {
  const { s, urgences } = use(lire());
  useAncre();
  return (
    <Cadre pleinEcran>
      <title>{`Sécurité et secours · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Sécurité et secours</h1>
            <p>Les accidents de la route, le danger que les gens ressentent, et qui appeler.</p>
            <p className={population.sauts}>
              <a href="#route">La route</a>
              <a href="#danger">Le quartier</a>
              <a href="#recours">Vers qui aller</a>
              <a href="#urgences">Qui appeler</a>
              <a href="#pays">Le pays</a>
            </p>
          </div>
          <div className={prix.caisses}>
            <Route s={s} />
            <div className={famille.pile}>
              <Motos s={s} />
              <Recents s={s} />
            </div>
          </div>
          <div className={prix.caisses}>
            <Danger s={s} />
            <div className={famille.pile}>
              <Recours s={s} />
              <Urgences urgences={urgences} />
            </div>
          </div>
          <div className={prix.caisses}>
            <LePays s={s} />
            <Parle />
          </div>
        </div>

        <div className={communs.fond}>
          <section id="methode" className={communs.section}>
            <h2>Méthode et sources</h2>
            <div className={communs.explications}>
              <p>
                <b>Les accidents</b>{INSECABLE}: les chiffres de l'Office de sécurité routière et du ministère, repris par la presse. Les totaux varient d'un article à l'autre, de 12{INSECABLE}000 à près de 15{INSECABLE}000 accidents, et de 1{INSECABLE}200 à 1{INSECABLE}300 morts. 2024 est un nombre arrondi.
              </p>
              <p>
                <b>En 2026</b>{INSECABLE}: des bilans provisoires. Ils ne comptent pas tous la même chose, donc ne compare pas les deux périodes.
              </p>
              <p>
                <b>Les motos</b>{INSECABLE}: les morts dans les accidents où il y avait une moto. Ce ne sont pas toujours des motards.
              </p>
              <p>
                <b>Se sentir en danger</b>{INSECABLE}: Afrobarometer a interrogé {nombre(s.danger.personnes)} adultes en janvier 2024. C'est un ressenti, pas un nombre d'agressions. Celui-là n'est pas publié. L'écart avec le vrai chiffre peut aller jusqu'à 3 points.
              </p>
              <p>
                <b>L'indice</b>{INSECABLE}: donné par la gendarmerie et le Conseil national de sécurité, sans la méthode.
              </p>
              <p>
                <b>Ce qu'on ne montre pas</b>{INSECABLE}: aucun endroit précis présenté comme dangereux, et rien sur l'organisation de la police.
              </p>
            </div>
            <ListeSources sources={sourcesDeLaSecurite(s)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
