import { use } from 'react';
import { Link } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { useParametre } from '../../app/useParametre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { Metier, Travail } from '../../data/types';
import { preuveDuCalcul } from '../../domaines/calculs';
import { SORTES, UNITES, auRecensement, montantDe, parSorte, parole } from '../../domaines/metiers';
import { francs, nombre } from '../../domaines/outils';
import { CHEMIN_QUESTIONS } from '../../domaines/registre';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import { Faits } from '../Culture/Faits';
import { ListeSources } from '../ListeSources';
import marche from '../Marche/Marche.module.css';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import communs from '../pratique.module.css';
import { sourcesDesMetiers } from '../sources';
import styles from './Metiers.module.css';

interface Matiere {
  metiers: Metier[];
  travail: Travail;
  /** Le nombre de réponses qu'il faut avant de publier. */
  minimum: number;
}

let lecture: Promise<Matiere> | null = null;
const lire = () => (lecture ??= Promise.all([charger('metiers'), charger('travail'), charger('releves')]).then(([{ metiers }, travail, { regles }]) => ({ metiers, travail, minimum: regles.reponses.mots })));

const PAR_DEFAUT = 'repas';

function TonMetier({ metiers, travail }: Matiere) {
  const [choix, setChoix] = useParametre('metier');
  const metier = metiers.find((m) => m.id === choix) ?? metiers.find((m) => m.id === PAR_DEFAUT)!;
  const [premiere, ...autres] = metier.paroles;
  const pays = auRecensement(metier, travail);
  const sorte = SORTES.find((s) => s.id === premiere?.sorte);
  return (
    <Bloc3D id="ton-metier" fond="#f5b32a" encre="#2b1a2e" flex="1.1 1 400px" rang={0}>
      <h2>Tu veux voir quel métier{INSECABLE}?</h2>
      <label className={`${marche.ville} ${styles.choix}`}>
        Métier
        <select value={metier.id} onChange={(e) => setChoix(e.target.value)}>
          {metiers.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nom}
            </option>
          ))}
        </select>
      </label>
      <div className={styles.fiche} aria-live="polite">
        <p>{metier.detail}.</p>
        <div className={population.total}>
          <GrosChiffre taille={50}>{premiere ? montantDe(premiere) : 'n.d.'}</GrosChiffre>
          <p className={prix.periode}>{premiere ? `${sorte!.nom}, ${UNITES[premiere.par]}. ${parole(premiere)}.` : "Personne n'a publié ce qui rentre et ce qui reste en un jour."}</p>
        </div>
        {premiere?.a_savoir && <p>{premiere.a_savoir}</p>}
        <Faits
          lignes={[
            ...autres.map((p) => [
              <>
                {SORTES.find((s) => s.id === p.sorte)!.nom}, {UNITES[p.par]}
                <small>{parole(p)}</small>
              </>,
              montantDe(p),
            ] as const),
            ['Petits commerces de ce genre, dans le pays', pays ? nombre(pays.entreprises) : 'n.d.'],
            ['Personnes qui y travaillent', pays ? nombre(pays.emplois) : 'n.d.'],
            ['Leurs ventes par mois, en moyenne', pays ? francs(pays.ventes_mois) : 'n.d.'],
          ]}
        />
        <Preuve p={preuveDuCalcul(...metier.paroles, ...(pays ? [travail.entreprises] : []))} />
      </div>
    </Bloc3D>
  );
}

function DansLePays({ metiers, travail }: Matiere) {
  const connus = metiers.flatMap((m) => auRecensement(m, travail) ?? []).toSorted((a, b) => b.entreprises - a.entreprises);
  return (
    <Bloc3D id="dans-le-pays" fond="#1f57a4" encre="#ffffff" flex="1 1 360px" rang={1}>
      <h2>Combien sont-ils dans le pays{INSECABLE}?</h2>
      <p>Des petits commerces sans vraie comptabilité, comptés en 2024. Les ventes ne sont pas le bénéfice.</p>
      <Parts titre="Petits commerces, par métier" lignes={connus.map((a) => ({ nom: a.nom, detail: `${francs(a.ventes_mois)} de ventes par mois`, part: a.entreprises }))} max={connus[0]!.entreprises} ecrire={nombre} />
      <p>Les {metiers.length - connus.length} autres métiers{INSECABLE}: n.d. Le recensement laisse de côté les transporteurs, les ambulants et ceux qui travaillent sans local.</p>
      <Preuve p={travail.entreprises} />
    </Bloc3D>
  );
}

function CoteACote({ metiers, minimum }: Matiere) {
  const muets = metiers.filter((m) => !m.paroles.length).map((m) => m.nom.toLowerCase());
  return (
    <Bloc3D id="cote-a-cote" fond="#6d3a83" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Ce qu'on en a écrit</h2>
      <p>Un reportage ou une étude par ligne, souvent une seule personne. Ça donne une idée, pas une moyenne.</p>
      <div className={styles.colonnes}>
        {SORTES.map((s) => (
          <div key={s.id}>
            <h3>{s.nom}</h3>
            <p>{s.texte}</p>
            <Faits
              lignes={parSorte(metiers, s.id).map(({ metier, parole: p }) => [
                <>
                  {metier.nom}
                  <small>
                    {p.ou}, {p.debut.slice(0, 4)}
                  </small>
                </>,
                <>
                  {montantDe(p)}
                  <small>{UNITES[p.par]}</small>
                </>,
              ])}
            />
          </div>
        ))}
      </div>
      <div className={styles.appel}>
        <p>
          Rien de publié pour{INSECABLE}: {muets.join(', ')}. Avec {minimum} réponses par métier, nous publierons nos propres chiffres.
        </p>
        <Link to={CHEMIN_QUESTIONS}>Tu fais un de ces métiers{INSECABLE}? Sept questions, sans ton nom</Link>
      </div>
      <Preuve p={preuveDuCalcul(...metiers.flatMap((m) => m.paroles))} />
    </Bloc3D>
  );
}

export default function Metiers() {
  const matiere = use(lire());
  const { metiers, travail, minimum } = matiere;
  useAncre();
  return (
    <Cadre pleinEcran>
      <title>{`Métiers de la débrouille · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>La débrouille</h1>
            <p>{metiers.length === 15 ? 'Quinze' : metiers.length} métiers, et ce qu'on sait de leurs journées.</p>
            <p className={population.sauts}>
              <a href="#cote-a-cote">Côte à côte</a>
              <Link to={CHEMIN_QUESTIONS}>Parler de ton métier</Link>
              <Link to="/travail">Le travail</Link>
            </p>
          </div>
          <div className={prix.caisses}>
            <TonMetier {...matiere} />
            <DansLePays {...matiere} />
          </div>
          <div className={prix.caisses}>
            <CoteACote {...matiere} />
          </div>
        </div>

        <div className={communs.fond}>
          <section id="methode" className={communs.section}>
            <h2>Méthode et sources</h2>
            <div className={communs.explications}>
              <p>
                <b>Les {metiers.length} métiers</b>{INSECABLE}: nous les avons choisis parce qu'on les croise tous les jours et qu'on peut s'y mettre sans diplôme. La liste peut changer.
              </p>
              <p>
                <b>Ce qu'on en a écrit</b>{INSECABLE}: des reportages et deux études. Le plus souvent, une personne raconte sa journée à un journaliste. Personne n'a vérifié ses comptes, et son voisin peut gagner moitié moins ou deux fois plus. Nous donnons le lieu et l'année, jamais le nom.
              </p>
              <p>
                <b>Rentrer, rester</b>{INSECABLE}: vendre pour 20 000 F ne veut pas dire gagner 20 000 F. Nous rangeons chaque chiffre selon ce que dit la source. Ne compare pas une colonne avec l'autre.
              </p>
              <p>
                <b>La note</b>{INSECABLE}: C pour une seule source récente, D si elle est vieille ou si le chiffre étonne. Aucun de ces métiers n'a mieux pour le moment.
              </p>
              <p>
                <b>Dans le pays</b>{INSECABLE}: le recensement des entreprises de 2024, fait par l'ANStat. Il ne publie que ses dix activités les plus courantes. {metiers.filter((m) => m.activite).length} correspondent à un métier de cette page.
              </p>
              <p>
                <b>Ce qui vient</b>{INSECABLE}: nos propres chiffres, avec le questionnaire «{INSECABLE}Ton métier{INSECABLE}». Il demande ce qui reste un jour normal, les heures, l'argent du départ et le temps pour apprendre. À moins de {minimum} réponses pour un métier, nous ne publions rien.
              </p>
            </div>
            <ListeSources sources={sourcesDesMetiers(metiers, travail)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
