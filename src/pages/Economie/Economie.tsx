import { use, useState } from 'react';
import { useSearchParams } from 'react-router';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { Economie as Donnees, EconomieAnnee } from '../../data/types';
import { habitants, MOTS as MOTS_DES_CALCULS, type Bases } from '../../domaines/calculs';
import { arrondir, enPrixDe, MOTS, resteDesSecteurs, SECTEURS } from '../../domaines/economie';
import { taux } from '../../domaines/education';
import type { BasesDuJour } from '../../domaines/jour';
import { francs, jour, nombre } from '../../domaines/outils';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Courbe } from '../../ui/Courbe';
import { Lignes, useAnnee } from '../annees';
import education from '../Education/Education.module.css';
import marche from '../Marche/Marche.module.css';
import { PageSujet, Partie, Rangee } from '../PageSujet';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { lireNombre, Quantite } from '../Quantite';
import { sourcesDeLEconomieEtDesCalculs } from '../sources';
import { Vues } from '../Vues';
import styles from './Economie.module.css';
import { Jour } from './Jour';
import { BudgetParJour, Chrono, EtatParPersonne, Journee, Parcours, Partage } from './ParPersonne';

type Tout = Bases & BasesDuJour;

let lecture: Promise<Tout> | null = null;
const lire = () => (lecture ??= Promise.all([charger('economie'), charger('travail'), charger('prix-officiels'), charger('logement'), charger('population'), charger('telephone'), charger('agriculture'), charger('commerce-exterieur'), charger('nature')]).then(([economie, travail, { smig }, logement, population, telephone, agriculture, commerce, nature]) => ({ economie, travail, smig, logement, population, telephone, agriculture, commerce, nature })));

const millions = (n: number) => `${nombre(n / 1e6, 1)}${INSECABLE}millions`;

const DEPUIS_PAR_DEFAUT = 1990;

const MONTANT_MAX = 1_000_000_000;

/** Une ligne tous les quinze ou vingt ans, là où les trois secteurs sont complets. */
const ANNEES_SECTEURS = [1960, 1980, 1995, 2015];

const COLONNES = `${population.courbes} ${education.trois} ${education.rentree}`;

const ouNd = (n: number | null, ecrire: (n: number) => string) => (n === null ? 'n.d.' : ecrire(n));

/** La moyenne des dix années qui finissent à `i`, ou null s'il en manque une. */
function moyenneDeDixAns(liste: readonly EconomieAnnee[], i: number, quoi: 'croissance' | 'inflation') {
  const dix = liste.slice(Math.max(0, i - 9), i + 1).flatMap((a) => a[quoi] ?? []);
  return dix.length === 10 ? dix.reduce((t, n) => t + n, 0) / 10 : null;
}

function Annee({ annees, depart }: Donnees & { depart: string | null }) {
  const { liste, base, prevision } = annees;
  const [debut, fin] = [liste[0]!.annee, liste.at(-1)!.annee];
  const { saisie, setSaisie, annee, consigne } = useAnnee(debut, fin, depart);
  const i = annee - debut;
  const a = liste[i]!;
  const avant = liste[i - 1];
  const axe = { debut, annee, annees: [1960, 1980, 2000, 2020], choisir: (n: number) => setSaisie(String(n)) };
  return (
    <Bloc3D id="annee" fond="#1f57a4" encre="#ffffff" flex="1 1 100%" rang={0}>
      <div className={population.age}>
        <h2>Le pays devient-il plus riche{INSECABLE}?</h2>
        <Quantite nom="Année" valeur={saisie} max={fin} changer={setSaisie} />
      </div>
      <div aria-live="polite">
        <p className={marche.resume}>
          {consigne ??
            a.note ??
            (annee === fin
              ? `Pour ${prevision.annee}, le gouvernement attend ${taux(prevision.croissance)} de croissance et ${taux(prevision.inflation)} d'inflation.`
              : `Voici ${annee}. Touche une courbe pour changer d'année.`)}
        </p>
        <div className={COLONNES}>
          <div className={education.examen}>
            <h3>
              PIB par habitant <b>{francs(a.par_habitant_constant)}</b>
            </h3>
            <p>En francs de {base}, courbe en millions</p>
            <Courbe {...axe} valeurs={liste.map((x) => x.par_habitant_constant / 1_000_000)} min={0} max={2} reperes={[0, 1, 2]} />
            <Lignes
              lignes={[
                ["Aux prix de l'année", francs(a.par_habitant)],
                ['PIB du pays, en milliards', nombre(a.pib)],
              ]}
            />
          </div>
          <div className={education.examen}>
            <h3>
              Croissance <b>{ouNd(a.croissance, taux)}</b>
            </h3>
            <p>La production monte ou descend</p>
            <Courbe {...axe} valeurs={liste.map((x) => x.croissance)} min={-15} max={30} reperes={[0, 15, 30]} />
            <Lignes
              lignes={[
                ['Par habitant', ouNd(avant ? (a.par_habitant_constant / avant.par_habitant_constant - 1) * 100 : null, taux)],
                ['Moyenne sur dix ans', ouNd(moyenneDeDixAns(liste, i, 'croissance'), taux)],
              ]}
            />
          </div>
          <div className={education.examen}>
            <h3>
              Inflation <b>{ouNd(a.inflation, taux)}</b>
            </h3>
            <p>Les prix montent ou descendent</p>
            <Courbe {...axe} valeurs={liste.map((x) => x.inflation)} min={-15} max={30} reperes={[0, 15, 30]} />
            <Lignes
              lignes={[
                [`Prix par rapport à ${debut}`, `× ${nombre(a.prix / liste[0]!.prix, 1)}`],
                ['Moyenne sur dix ans', ouNd(moyenneDeDixAns(liste, i, 'inflation'), taux)],
              ]}
            />
          </div>
        </div>
      </div>
      <Preuve p={annees} />
    </Bloc3D>
  );
}

function Valeur({ annees, depart }: Donnees & { depart: string | null }) {
  const { liste } = annees;
  const dernier = liste.at(-1)!;
  const [debut, fin] = [liste[0]!.annee, liste.at(-1)!.annee];
  const { saisie, setSaisie, annee, consigne } = useAnnee(debut, fin, depart, DEPUIS_PAR_DEFAUT);
  const [somme, setSomme] = useState('1000');
  const montant = lireNombre(somme, MONTANT_MAX) || 1000;
  const alors = liste[annee - debut]!;
  return (
    <Bloc3D id="valeur" fond="#f5b32a" encre="#2b1a2e" flex="1 1 340px" rang={1}>
      <h2>Que vaut l'argent d'avant{INSECABLE}?</h2>
      <div className={styles.valeur}>
        <Quantite nom="Montant en francs" valeur={somme} max={MONTANT_MAX} changer={setSomme} />
        <Quantite nom="En quelle année" valeur={saisie} max={fin} changer={setSaisie} />
      </div>
      <div className={population.total} aria-live="polite">
        <GrosChiffre taille={54}>{francs(arrondir(enPrixDe(montant, alors, dernier)))}</GrosChiffre>
        <p className={prix.periode}>
          {consigne} C'est ce qu'il faut en {fin} pour acheter ce qui coûtait {francs(montant)} en {annee}.
        </p>
      </div>
      <p className={marche.resume}>
        Un dollar valait {francs(Math.round(alors.dollar))} en {annee}, et {francs(Math.round(dernier.dollar))} en {fin}.
      </p>
      <Preuve p={annees} />
    </Bloc3D>
  );
}

function Secteurs({ annees }: Donnees) {
  const { liste } = annees;
  const lignes = liste.filter((a) => ANNEES_SECTEURS.includes(a.annee) || a === liste.at(-1));
  return (
    <Bloc3D id="secteurs" fond="#1b6f80" encre="#ffffff" flex="1.9 1 640px" rang={2}>
      <h2>D'où vient la richesse{INSECABLE}?</h2>
      <p className={marche.resume}>Sur 100{INSECABLE}F produits dans le pays.</p>
      <ul className={styles.legende}>
        {SECTEURS.map(({ id, nom }) => (
          <li key={id}>
            <i className={styles[id]} aria-hidden="true" /> {nom}
          </li>
        ))}
        <li>
          <i className={styles.reste} aria-hidden="true" /> Impôts sur les achats et la douane
        </li>
      </ul>
      <ol className={styles.secteurs}>
        {lignes.map((a) => {
          const reste = resteDesSecteurs(a);
          return (
            <li key={a.annee}>
              {a.annee}
              <div className={styles.pile}>
                {SECTEURS.map(({ id, nom }) => (
                  <span key={id} className={styles[id]} style={{ flex: a[id] }}>
                    <span className={styles.cache}>{nom} </span>
                    {nombre(a[id]!)}
                  </span>
                ))}
                {reste >= 1 && (
                  <span className={styles.reste} style={{ flex: reste }}>
                    <span className={styles.cache}>Impôts </span>
                    {nombre(reste)}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <Preuve p={annees} />
    </Bloc3D>
  );
}

function Etat({ etat, depart }: Donnees & { depart: string | null }) {
  const { liste, previsions_des: previsions } = etat;
  const [debut, fin] = [liste[0]!.annee, liste.at(-1)!.annee];
  const { saisie, setSaisie, annee, consigne } = useAnnee(debut, fin, depart, previsions - 1);
  const e = liste[annee - debut]!;
  const axe = { debut, annee, annees: [2010, 2015, 2020, 2025], choisir: (n: number) => setSaisie(String(n)) };
  return (
    <Bloc3D id="etat" fond="#6d3a83" encre="#ffffff" flex="1 1 100%" rang={0}>
      <div className={population.age}>
        <h2>L'État dépense-t-il plus qu'il ne gagne{INSECABLE}?</h2>
        <Quantite nom="Année du budget" valeur={saisie} max={fin} changer={setSaisie} />
      </div>
      <div aria-live="polite">
        <p className={marche.resume}>
          {consigne ?? (annee >= previsions ? `Pour ${annee}, ce sont des prévisions du gouvernement.` : `Voici ${annee}.`)} Les montants sont en milliards de francs.
        </p>
        <div className={COLONNES}>
          <div className={education.examen}>
            <h3>
              Budget <b>{nombre(e.budget)}</b>
            </h3>
            <p>Courbe en milliers de milliards</p>
            <Courbe {...axe} valeurs={liste.map((x) => x.budget / 1000)} min={0} max={20} reperes={[0, 10, 20]} />
            <Lignes
              lignes={[
                ['Impôts et taxes reçus', ouNd(e.impots, nombre)],
                ['Investissements', ouNd(e.investissements, nombre)],
              ]}
            />
          </div>
          <div className={education.examen}>
            <h3>
              Déficit <b>{taux(e.deficit)}</b>
            </h3>
            <p>Ce qui manque, en part du PIB</p>
            <Courbe {...axe} valeurs={liste.map((x) => x.deficit)} min={0} max={8} reperes={[0, 4, 8]} />
            <Lignes
              lignes={[
                ['Argent encaissé', ouNd(e.recettes, nombre)],
                ['Argent dépensé', ouNd(e.depenses, nombre)],
              ]}
            />
          </div>
          <div className={education.examen}>
            <h3>
              Dette <b>{ouNd(e.dette, taux)}</b>
            </h3>
            <p>Ce que l'État doit, en part du PIB</p>
            <Courbe {...axe} valeurs={liste.map((x) => x.dette)} min={0} max={80} reperes={[0, 40, 80]} />
            <Lignes
              lignes={[
                ["Due à l'étranger", ouNd(e.dette_exterieure, nombre)],
                ['Due dans le pays', ouNd(e.dette_interieure, nombre)],
              ]}
            />
          </div>
        </div>
      </div>
      <Preuve p={etat} />
    </Bloc3D>
  );
}

const PARTS = [
  { id: 'ressources', nom: "D'où vient l'argent", detail: "Tout ce que l'État compte recevoir" },
  { id: 'depenses', nom: 'Où il va', detail: "Tout ce que l'État compte payer" },
  { id: 'domaines', nom: 'Pour quels domaines', detail: 'Une fois la dette mise de côté' },
] as const;

function Budget({ budget }: Donnees) {
  const max = Math.max(...PARTS.flatMap(({ id }) => budget[id].map((p) => p.part)));
  return (
    <Bloc3D id="budget" fond="#8f2a4a" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Sur 100{INSECABLE}F du budget {budget.annee}</h2>
      <p className={marche.resume}>
        Le budget entier fait {nombre(budget.total)} milliards de francs. Le Sénat l'a voté le {jour(budget.vote_le)}.
      </p>
      <div className={`${education.trois} ${styles.parts}`}>
        {PARTS.map(({ id, nom, detail }) => (
          <div key={id}>
            <h3>{nom}</h3>
            <p>{detail}</p>
            <Parts titre={nom} lignes={budget[id]} max={max} ecrire={nombre} />
          </div>
        ))}
      </div>
      <Preuve p={budget} />
    </Bloc3D>
  );
}

export default function Economie() {
  const bases = use(lire());
  const donnees = bases.economie;
  const [params] = useSearchParams();
  const [annee, depuis, budget, unJour, etat, jadis] = ['annee', 'depuis', 'budget', 'jour', 'etat', 'jadis'].map((p) => params.get(p)) as (string | null)[] as [string | null, string | null, string | null, string | null, string | null, string | null];
  const fin = donnees.annees.liste.at(-1)!.annee;
  return (
    <PageSujet
      id="economie"
      titre={`Combien pèse le pays, et combien ça fait pour toi${INSECABLE}?`}
      phrase={"La richesse, les prix, le budget et la dette. En milliards, puis ramenés à une personne et à une journée."}
      sommaire={[
        ['annee', 'La richesse'],
        ['journee', 'Par jour et par personne'],
        ['une-journee', 'Une journée du pays'],
        ['argent-etat', "L'argent de l'État"],
        ['mots', 'Les mots compliqués'],
      ]}
      voisines={['commerce-exterieur', 'entreprises', 'agriculture']}
      mots={[...MOTS, ...MOTS_DES_CALCULS]}
      methode={
        <>
          <p>
            <b>Le PIB, les prix et le dollar</b>{INSECABLE}: les séries de la Banque mondiale, de 1960 à {donnees.annees.liste.at(-1)!.annee}. Depuis 2016, le portail de l'économie ivoirienne donne le même PIB, et la même inflation sauf en 2017 et 2018. Les deux partent des comptes du pays, donc la fiche garde la note C.
          </p>
          <p>
            <b>Pourquoi une courbe par habitant</b>{INSECABLE}: elle retire la hausse des prix et celle de la population. Le PIB en milliards bondit de 68{INSECABLE}% en 1996, bien plus que la production et les prix réunis{INSECABLE}: la façon de compter a changé. Ne compare pas ces montants d'avant et d'après 1996.
          </p>
          <p>
            <b>L'argent d'avant</b>{INSECABLE}: nous suivons l'indice des prix à la consommation, arrondi à trois chiffres. C'est une moyenne. Un loyer ou un sac de riz a pu monter plus, ou moins.
          </p>
          <p>
            <b>Les secteurs</b>{INSECABLE}: de 1996 à 2014, un tiers de la richesse n'est rangé dans aucun secteur. Nous avons laissé ces années de côté. Jusqu'en 1995, les impôts sont comptés dans les secteurs.
          </p>
          <p>
            <b>Budget, dette et déficit</b>{INSECABLE}: le portail de l'économie ivoirienne, qui cite le ministère des Finances. La dette d'avant 2015 et le déficit d'avant 2016 viennent du FMI. En 2015, les deux sources donnent la même dette.
          </p>
          <p>
            <b>Le montant du budget</b>{INSECABLE}: il compte aussi les remboursements de la dette, donc il dépasse l'argent dépensé affiché à côté. Certaines années, c'est le budget voté{INSECABLE}; d'autres, le budget corrigé en cours de route. Celui de 2026 est passé à 17{INSECABLE}373 milliards dans l'année.
          </p>
          <p>
            <b>Le budget par domaine</b>{INSECABLE}: le ministère donne ces parts sans dire sur quel total. Ajoutées à la dette, elles dépassent 100{INSECABLE}: elles ne la comptent donc pas. «{INSECABLE}Tout le reste{INSECABLE}» est notre soustraction.
          </p>
          <p>
            <b>Ce que ces chiffres ne disent pas</b>{INSECABLE}: une moyenne cache les écarts entre les familles, et le travail non déclaré est estimé.
          </p>
          <p>
            <b>Nos calculs</b>{INSECABLE}: nous divisons des chiffres publiés par d'autres. Rien n'est inventé, et tout se refait seul quand un chiffre de départ change.
          </p>
          <p>
            <b>Ce n'est pas ce que tu gagnes</b>{INSECABLE}: le PIB par habitant compte aussi les bébés et les personnes âgées, et une grande part de la richesse va aux entreprises, à l'État et aux propriétaires. Il ne dit rien des écarts entre les familles.
          </p>
          <p>
            <b>Aux prix de {fin}</b>{INSECABLE}: nous prenons la série de la Banque mondiale qui retire la hausse des prix, et nous la recalons pour qu'elle finisse sur {fin}. Elle suit les prix de tout ce que le pays produit. Plus haut, «{INSECABLE}Que vaut l'argent d'avant{INSECABLE}?{INSECABLE}» suit les prix des courses{INSECABLE}: les deux ne donnent pas le même résultat.
          </p>
          <p>
            <b>Les habitants</b>{INSECABLE}: ceux que la Banque mondiale compte pour faire sa moyenne, {millions(habitants(donnees.annees.liste.at(-1)!))} en {fin}. Pour {donnees.budget.annee}, nous prolongeons la hausse de la dernière année{INSECABLE}: c'est une estimation.
          </p>
          <p>
            <b>Les personnes qui travaillent</b>{INSECABLE}: celles de {bases.travail.emploi.periode}, de 16 ans ou plus, divisent le PIB de {fin}. Les deux dates ne sont pas les mêmes, donc le résultat est arrondi.
          </p>
          <p>
            <b>Une journée du pays</b>{INSECABLE}: nous partageons une année entière entre 365 jours, et trois mois de téléphone entre 92 jours. La vraie vie ne s'étale pas ainsi{INSECABLE}: le cacao se récolte surtout d'octobre à mars, et on appelle peu la nuit. «{INSECABLE}Depuis minuit{INSECABLE}» est donc une estimation, pas un compteur branché sur le pays.
          </p>
          <p>
            <b>Ce que chaque ligne compte</b>{INSECABLE}: l'eau est celle que la SODECI facture, sans les puits ni les fuites. Le courant est celui que le pays produit, exportations comprises. La forêt vient d'une estimation de la FAO. Un terrain de foot fait 105{INSECABLE}m sur 68{INSECABLE}m. Un habitant de plus, ce sont les naissances moins les décès, sans les arrivées ni les départs.
          </p>
          <p>
            <b>Les salaires</b>{INSECABLE}: le SMIG, et le salaire du milieu des agents de l'État{INSECABLE}: la moitié gagne plus, l'autre moins. Nous comptons 12 mois étalés sur 365 jours, avant ce qui est retenu sur la paie.
          </p>
          <p>
            <b>Le budget et la dette</b>{INSECABLE}: le budget compte aussi les emprunts et les remboursements, donc il dépasse les impôts. Les impôts reçus comprennent ceux des entreprises et de la douane. La dette est la part du PIB publiée, appliquée au PIB par habitant.
          </p>
          <p>
            <b>Le retour au record</b>{INSECABLE}: nous prolongeons les dix dernières années. Une crise, une pandémie ou une bonne récolte change tout. Toutes les années comptent 365 jours.
          </p>
        </>
      }
      sources={sourcesDeLEconomieEtDesCalculs(bases)}
    >
      <Rangee>
        <Annee key={annee} {...donnees} depart={annee} />
      </Rangee>
      <Rangee>
        <Valeur key={depuis} {...donnees} depart={depuis} />
        <Secteurs {...donnees} />
      </Rangee>
      <Partie titre="Le pays, ramené à toi">
        <Rangee>
          <Journee key={unJour} {...bases} depart={unJour} />
        </Rangee>
        <Rangee>
          <Chrono {...bases} />
          <Parcours {...bases} />
          <Partage {...bases} />
        </Rangee>
      </Partie>
      <Jour key={jadis} {...bases} depart={jadis} />
      <Partie id="argent-etat" titre="L'argent de l'État">
        <Vues
          nom="Comment compter l'argent de l'État"
          vues={[
            { id: 'etat', nom: 'Tout le pays, en milliards', contenu: <Etat key={budget} {...donnees} depart={budget} /> },
            { id: 'etat-par-personne', nom: 'Une part par habitant', contenu: <EtatParPersonne key={etat} {...bases} depart={etat} /> },
          ]}
        />
        <Vues
          nom="Comment lire le budget"
          vues={[
            { id: 'budget', nom: `Le budget ${donnees.budget.annee}, sur 100${INSECABLE}F`, contenu: <Budget {...donnees} /> },
            { id: 'budget-par-jour', nom: 'Ta part, chaque jour', contenu: <BudgetParJour {...bases} /> },
          ]}
        />
      </Partie>
    </PageSujet>
  );
}
