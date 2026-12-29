import { use } from 'react';
import { Link } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { useParametre } from '../../app/useParametre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { SeSoigner } from '../../data/types';
import { entre } from '../../domaines/famille';
import { enPart, francs, nombre } from '../../domaines/outils';
import { CHEMIN_QUESTIONS } from '../../domaines/registre';
import { VISITES, attenduLongtemps, parmi, visite } from '../../domaines/se-soigner';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import { Choix, Faits } from '../Culture/Faits';
import famille from '../Famille/Famille.module.css';
import { ListeSources } from '../ListeSources';
import marche from '../Marche/Marche.module.css';
import { NotreCalcul } from '../NotreCalcul';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import communs from '../pratique.module.css';
import { sourcesDesSoins } from '../sources';
import { Prevention } from './Prevention';

let lecture: Promise<SeSoigner> | null = null;
const lire = () => (lecture ??= charger('se-soigner'));

const ouRien = (n: number | null) => (n === null ? 'n.d.' : francs(n));

function Public({ s: { public: p } }: { s: SeSoigner }) {
  const [voulu, choisirNiveau] = useParametre('niveau');
  const [voulue, choisirVisite] = useParametre('visite');
  const niveau = p.niveaux.find((n) => n.id === voulu) ?? p.niveaux[1]!;
  const quoi = VISITES.find((v) => v.id === voulue) ?? VISITES[0];
  const trouve = visite(niveau, quoi.id, p.part);
  return (
    <Bloc3D id="public" fond="#0f7a4c" encre="#ffffff" flex="1.4 1 460px" rang={0}>
      <h2>Voir un docteur dans le public</h2>
      <Choix nom="Où" options={p.niveaux} choisi={niveau.id} choisir={choisirNiveau} />
      <Choix nom="Qui" options={VISITES} choisi={quoi.id} choisir={choisirVisite} />
      <div className={population.total} aria-live="polite">
        <GrosChiffre taille={64}>{ouRien(trouve?.tarif ?? null)}</GrosChiffre>
        <p className={prix.periode}>{trouve ? `la visite, sans assurance. Avec la CMU${INSECABLE}: ${francs(trouve.assure)}.` : 'Pas de tarif publié pour cette visite à cet endroit.'}</p>
      </div>
      <Parts
        titre="Le tarif, endroit par endroit"
        lignes={p.niveaux.map((n) => ({ nom: n.nom, part: n[quoi.id], valeur: ouRien(n[quoi.id]), repere: n.id === niveau.id }))}
        max={5000}
        ecrire={francs}
      />
      <Faits
        lignes={[
          ['Un lit, ici', niveau.lit ? `${entre(niveau.lit.prix)} ${niveau.lit.jours > 1 ? `les ${niveau.lit.jours} jours` : 'par jour'}` : 'n.d.'],
          ['Une radio des poumons', `${francs(p.radio)}, ${francs((p.radio * p.part) / 100)} avec la CMU`],
          ['La CMU', `${francs(p.cotisation)} par mois et par personne`],
        ]}
      />
      <NotreCalcul p={p}>Avec la CMU, tu paies {p.part} F sur 100. Ce tarif ne compte pas les médicaments, ni ce qu'on te demande en plus.</NotreCalcul>
    </Bloc3D>
  );
}

const Prive = ({ s: { prive, cliniques: c } }: { s: SeSoigner }) => (
  <Bloc3D id="prive" fond="#1f57a4" encre="#ffffff" flex="1 1 380px" rang={1}>
    <h2>Dans le privé</h2>
    <p>Un seul hôpital privé affiche ses prix en ligne. Il est à {prive.commune}.</p>
    <Faits lignes={prive.soins.map((x) => [x.nom, entre(x.prix)] as const)} />
    <Preuve p={prive} />
    <h3 className={famille.titre}>En clinique, pour les assurés, en {c.debut}</h3>
    <Faits
      lignes={[
        ...c.soins.map((x) => [x.nom, `${francs(x.jour)}, la nuit ${francs(x.nuit)}`] as const),
        ['Accouchement', francs(c.accouchement)],
        ['Césarienne', francs(c.cesarienne)],
      ]}
    />
    <Preuve p={c} />
  </Bloc3D>
);

const Accoucher = ({ s: { maternite: m, prive } }: { s: SeSoigner }) => {
  const accouchement = prive.soins.find((x) => x.id === 'accouchement')!;
  return (
    <Bloc3D id="accoucher" fond="#6d3a83" encre="#ffffff" flex="1.3 1 420px" rang={0}>
      <h2>Accoucher</h2>
      <div className={population.total}>
        <GrosChiffre taille={56}>Gratuit</GrosChiffre>
        <p className={prix.periode}>dans le public, avec le kit. À {prive.commune}, dans le privé{INSECABLE}: {entre(accouchement.prix)}.</p>
      </div>
      <Parts titre="Naissances dans un centre de santé, par district" lignes={m.districts.map((d) => ({ nom: d.nom, part: d.part }))} max={100} ecrire={enPart} />
      <p>
        Sur 100 naissances, {m.pays} ont lieu dans un centre de santé, {m.cesarienne} par césarienne. {m.respect} mères sur 100 disent qu'on les a toujours traitées avec respect.
      </p>
      <Preuve p={m} />
    </Bloc3D>
  );
};

const Palu = ({ s: { palu } }: { s: SeSoigner }) => (
  <Bloc3D id="palu" fond="#b8350f" encre="#ffffff" flex="1 0 auto" rang={1}>
    <h2>Un palu soigné</h2>
    <div className={population.total}>
      <GrosChiffre taille={44}>{entre(palu.episode)}</GrosChiffre>
      <p className={prix.periode}>par palu, selon des femmes enceintes et des parents.</p>
    </div>
    <Faits
      lignes={[
        ['Une femme enceinte arrête de travailler', `${palu.jours.femmes} jours`],
        ['Un parent, quand son enfant est malade', `${palu.jours.enfants} jours`],
        ["Le transport jusqu'au centre", `${francs(palu.transport.femmes)} à ${francs(palu.transport.enfants)}`],
      ]}
    />
    <p>Le test et le traitement sont pourtant gratuits pour les femmes enceintes et les enfants de moins de 5 ans.</p>
    <Preuve p={palu} />
  </Bloc3D>
);

const Tests = ({ s: { tests } }: { s: SeSoigner }) => (
  <Bloc3D id="tests" fond="#f5b32a" encre="#2b1a2e" flex="1 0 auto" rang={2}>
    <h2>Un test à la pharmacie</h2>
    <Faits lignes={tests.liste.map((t) => [`${t.nom}, ${t.minutes}${INSECABLE}min`, entre(t.prix)] as const)} />
    <p>Un test dit si quelque chose ne va pas. Il ne remplace pas le docteur.</p>
    <Preuve p={tests} />
  </Bloc3D>
);

const sur = (part: number, { alles }: SeSoigner['attente']) => `${parmi(part, alles)}${INSECABLE}%`;

const Attente = ({ s: { attente: a } }: { s: SeSoigner }) => (
  <Bloc3D id="attente" fond="#2b1a2e" encre="#ffffff" flex="1.2 1 420px" rang={0}>
    <h2>L'attente à l'hôpital public</h2>
    <div className={population.total}>
      <GrosChiffre taille={60}>{`${parmi(attenduLongtemps(a.longtemps), a.alles)} sur 100`}</GrosChiffre>
      <p className={prix.periode}>ont attendu longtemps, au moins une fois dans l'année.</p>
    </div>
    <Parts
      titre="Ce qui n'a pas marché à l'hôpital public"
      lignes={[
        { nom: 'Trop cher', part: parmi(a.cher, a.alles) },
        { nom: 'Pas de médicaments', part: parmi(a.medicaments, a.alles) },
        { nom: 'Difficile de se faire soigner', part: parmi(a.difficile, a.alles) },
        { nom: 'Personnel absent', part: parmi(a.absent, a.alles) },
      ]}
      max={100}
      ecrire={enPart}
    />
    <h3 className={famille.titre}>Une longue attente, combien de fois</h3>
    <Faits
      lignes={[
        ['Jamais', sur(a.longtemps.jamais, a)],
        ['Une ou deux fois', sur(a.longtemps.une_deux, a)],
        ['Quelques fois', sur(a.longtemps.quelques, a)],
        ['Souvent', sur(a.longtemps.souvent, a)],
        ["Combien d'heures on attend", 'n.d.'],
      ]}
    />
    <NotreCalcul p={a}>Parmi les personnes qui y sont allées dans l'année{INSECABLE}: {nombre(a.alles, 1)} adultes sur 100.</NotreCalcul>
  </Bloc3D>
);

const Trajet = ({ s: { trajet: t } }: { s: SeSoigner }) => (
  <Bloc3D id="trajet" fond="#1b6f80" encre="#ffffff" flex="1 0 auto" rang={1}>
    <h2>Le trajet jusqu'aux soins</h2>
    <Parts titre="Temps de trajet jusqu'au centre de santé" lignes={t.parts} max={100} ecrire={enPart} />
    <p>
      Pour {t.distance} femmes sur 100, la distance est un problème. Pour {t.argent} sur 100, c'est l'argent.
    </p>
    <Preuve p={t} />
    <Link to="/quartier#a-pied" className={marche.envoyer}>
      À pied, dans ma commune
    </Link>
  </Bloc3D>
);

const Manque = ({ s: { manque: m } }: { s: SeSoigner }) => (
  <Bloc3D id="manque" fond="#4a3b56" encre="#ffffff" flex="1 0 auto" rang={2}>
    <h2>Quand on ne peut pas se soigner</h2>
    <Parts
      titre="Ont manqué de soins ou de médicaments en un an"
      lignes={[
        { nom: 'Jamais manqué de soins', part: m.jamais },
        { nom: 'Quelques fois', part: m.parfois },
        { nom: 'Souvent ou toujours', part: m.souvent },
      ]}
      max={60}
      ecrire={enPart}
    />
    <Preuve p={m} />
  </Bloc3D>
);

const SansDocteur = ({ s: { antibiotiques: b, rue, plantes } }: { s: SeSoigner }) => (
  <Bloc3D id="sans-docteur" fond="#f0905c" encre="#2b1a2e" flex="1.2 1 420px" rang={0}>
    <h2>Se soigner sans docteur</h2>
    <h3 className={famille.titre}>À la pharmacie</h3>
    <p>
      À Abidjan, en {b.debut}, {nombre(b.sans, 1)}{INSECABLE}% des achats d'antibiotiques se faisaient sans ordonnance. Sur {nombre(b.personnes)} personnes, {nombre(b.annee, 1)}{INSECABLE}% l'avaient fait dans l'année.
    </p>
    <Preuve p={b} />
    <h3 className={famille.titre}>Dans la rue</h3>
    <p>
      Les médicaments de la rue font perdre plus de {rue.perte} milliards F par an aux pharmacies. Beaucoup sont périmés ou faux. Combien de familles en achètent{INSECABLE}: n.d.
    </p>
    <Preuve p={rue} />
    <h3 className={famille.titre}>Avec les plantes</h3>
    <p>
      Environ {nombre(plantes.praticiens)} tradipraticiens sont recensés. Le pays utilise {nombre(plantes.especes)} plantes pour soigner, et l'OMS en a décrit {plantes.decrites}.
    </p>
    <Preuve p={plantes} />
  </Bloc3D>
);

const Parle = () => (
  <Bloc3D id="ton-soin" fond="#0f7a4c" encre="#ffffff" flex="1 1 380px" rang={1}>
    <h2>Et toi, tu as payé combien{INSECABLE}?</h2>
    <p>Pense à la dernière fois où tu es allé te soigner. Sept questions, sans dire ta maladie, ni ton nom.</p>
    <Faits
      lignes={[
        ['Voir un docteur à Abobo', 'n.d.'],
        ['Voir un docteur à Cocody', 'n.d.'],
        ['Voir un docteur à Yopougon', 'n.d.'],
        ["L'attente avant d'être reçu", 'n.d.'],
        ['Les plantes et la rue', 'n.d.'],
      ]}
    />
    <Link to={CHEMIN_QUESTIONS} className={marche.envoyer}>
      Répondre aux questions
    </Link>
  </Bloc3D>
);

export default function Soins() {
  const s = use(lire());
  useAncre();
  return (
    <Cadre pleinEcran>
      <title>{`Se soigner · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Se soigner</h1>
            <p>Combien ça coûte, combien on attend, et ce qu'on fait quand on ne va pas voir le docteur.</p>
            <p className={population.sauts}>
              <a href="#public">Dans le public</a>
              <a href="#prive">Dans le privé</a>
              <a href="#accoucher">Accoucher</a>
              <a href="#attente">L'attente</a>
              <a href="#sans-docteur">Sans docteur</a>
              <a href="#palu-enfants">Palu, CMU et vaccins</a>
            </p>
          </div>
          <div className={prix.caisses}>
            <Public s={s} />
            <Prive s={s} />
          </div>
          <div className={prix.caisses}>
            <Accoucher s={s} />
            <div className={famille.pile}>
              <Palu s={s} />
              <Tests s={s} />
            </div>
          </div>
          <div className={prix.caisses}>
            <Attente s={s} />
            <div className={famille.pile}>
              <Trajet s={s} />
              <Manque s={s} />
            </div>
          </div>
          <div className={prix.caisses}>
            <SansDocteur s={s} />
            <Parle />
          </div>
          <Prevention s={s} />
        </div>

        <div className={communs.fond}>
          <section id="methode" className={communs.section}>
            <h2>Méthode et sources</h2>
            <div className={communs.explications}>
              <p>
                <b>Le public</b>{INSECABLE}: les tarifs fixés en 2019 pour la CMU, l'assurance maladie de l'État. Nous n'avons pas trouvé de liste plus récente. Un centre peut demander autre chose{INSECABLE}: si c'est ton cas, dis-le dans le questionnaire.
              </p>
              <p>
                <b>Le privé</b>{INSECABLE}: un seul hôpital publie ses prix, donc ce n'est pas une moyenne. Le plus haut prix d'un accouchement est celui de jumeaux. Le barème des cliniques date de 2019 et vaut pour les assurés.
              </p>
              <p>
                <b>Accoucher</b>{INSECABLE}: l'enquête santé de 2021 a posé la question aux mères, pour les naissances des deux années d'avant. La gratuité couvre l'accouchement et le kit. Des familles racontent qu'elles paient quand même des médicaments.
              </p>
              <p>
                <b>Le palu</b>{INSECABLE}: des groupes de discussion dans {s.palu.regions} régions, le Bafing, le Cavally et le Moronou. Ce sont des montants racontés, pas des factures.
              </p>
              <p>
                <b>L'attente</b>{INSECABLE}: Afrobarometer a interrogé {nombre(s.attente.personnes)} adultes. L'enquête compte tout le monde. Nous gardons seulement les personnes allées à l'hôpital public dans l'année. « Longtemps » est leur mot, personne n'a chronométré.
              </p>
              <p>
                <b>Le trajet</b>{INSECABLE}: la réponse de femmes de 15 à 49 ans, avec leur moyen de transport habituel.
              </p>
              <p>
                <b>Le palu des enfants et les vaccins</b>{INSECABLE}: l'enquête santé de 2021, district par district. Les vaccins de base protègent contre la tuberculose, la polio, la rougeole et trois autres maladies. «{INSECABLE}Tous les vaccins prévus{INSECABLE}» en compte davantage. Dans un petit district, peu d'enfants ont été vus{INSECABLE}: prends-le comme un ordre de grandeur.
              </p>
              <p>
                <b>La CMU</b>{INSECABLE}: les inscrits sont comptés par l'État. En 2021, l'enquête santé trouvait 7 femmes et 10 hommes sur 100 avec une assurance.
              </p>
              <p>
                <b>Les pharmacies de garde</b>{INSECABLE}: la liste change chaque semaine. Nous ne la recopions pas, elle serait vite fausse.
              </p>
              <p>
                <b>Ce qui vient</b>{INSECABLE}: nos propres prix, commune par commune, avec le questionnaire «{INSECABLE}Te soigner{INSECABLE}».
              </p>
            </div>
            <ListeSources sources={sourcesDesSoins(s)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
