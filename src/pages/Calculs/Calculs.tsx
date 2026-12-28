import { use, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import { MOTS, budgetParJour, etatParPersonne, grandeSomme, habitants, journees, parcours, partages, preuveDuCalcul, preuveDuPib, type Bases } from '../../domaines/calculs';
import { arrondir } from '../../domaines/economie';
import type { BasesDuJour } from '../../domaines/jour';
import type { BasesDuTemps } from '../../domaines/temps';
import { ouvrirPays, type Pays } from '../../carte/pays';
import { enPart, francs, nombre } from '../../domaines/outils';
import { Bloc3D } from '../../ui/Bloc3D';
import { Courbe } from '../../ui/Courbe';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import { Faits } from '../Culture/Faits';
import economie from '../Economie/Economie.module.css';
import education from '../Education/Education.module.css';
import { ListeSources } from '../ListeSources';
import marche from '../Marche/Marche.module.css';
import { NotreCalcul } from '../NotreCalcul';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import prix from '../Prix/Prix.module.css';
import { Quantite } from '../Quantite';
import { Lignes, anneesRondes, useAnnee } from '../annees';
import communs from '../pratique.module.css';
import { sourcesDesCalculs } from '../sources';
import styles from './Calculs.module.css';
import { Jour } from './Jour';
import { Smig } from './Smig';
import { Temps } from './Temps';
import { Villes } from './Villes';

type Tout = Bases & BasesDuTemps & BasesDuJour & { pays: Pays };

let lecture: Promise<Tout> | null = null;
const lire = () => (lecture ??= Promise.all([charger('economie'), charger('travail'), charger('prix-officiels'), charger('budget-du-mois'), charger('prix-marche'), charger('transport'), charger('logement'), charger('demarches'), charger('population'), charger('telephone'), charger('agriculture'), charger('commerce-exterieur'), charger('nature'), ouvrirPays()]).then(([e, travail, tarifs, budget, m, transport, logement, demarches, habitantsDuPays, telephone, agriculture, commerce, nature, pays]) => ({ economie: e, travail, smig: tarifs.smig, prix: tarifs, budget, marche: m, transport, logement, demarches, population: habitantsDuPays, telephone, agriculture, commerce, nature, pays })));

const COLONNES = `${population.courbes} ${education.trois} ${education.rentree}`;
const auFranc = (n: number) => francs(Math.round(n));
const millions = (n: number) => `${nombre(n / 1e6, 1)}${INSECABLE}millions`;
const signe = (n: number, ecrire = auFranc) => `${n < 0 ? '−' : '+'}${INSECABLE}${ecrire(Math.abs(n))}`;
const ouNd = (n: number | null, ecrire: (n: number) => string) => (n === null ? 'n.d.' : ecrire(n));

function Journee({ economie: e, depart }: Bases & { depart: string | null }) {
  const liste = journees(e);
  const [debut, fin] = [liste[0]!.annee, liste.at(-1)!.annee];
  const { saisie, setSaisie, annee, consigne } = useAnnee(debut, fin, depart);
  const i = annee - debut;
  const j = liste[i]!;
  const brut = e.annees.liste[i]!;
  const avant = liste[i - 10];
  const axe = { debut, annee, annees: anneesRondes(debut, fin), choisir: (n: number) => setSaisie(String(n)) };
  return (
    <Bloc3D id="journee" fond="#1f57a4" encre="#ffffff" flex="1 1 100%" rang={0}>
      <div className={population.age}>
        <h2>Combien le pays produit-il en un jour{INSECABLE}?</h2>
        <Quantite nom="Année" valeur={saisie} max={fin} changer={setSaisie} />
      </div>
      <div aria-live="polite">
        <p className={marche.resume}>
          {consigne ?? `Voici ${annee}. Touche une courbe pour changer d'année.`} Les prix sont ceux de {fin}.
        </p>
        <div className={`${COLONNES} ${styles.colonnes}`}>
          <div className={education.examen}>
            <h3>
              Par habitant <b>{auFranc(j.jour)}</b>
            </h3>
            <p>Par jour, en francs</p>
            <Courbe {...axe} valeurs={liste.map((x) => x.jour)} min={0} max={6000} reperes={[0, 3000, 6000]} />
            <Lignes
              lignes={[
                ['En un mois', francs(arrondir((j.jour * 365) / 12))],
                ["Avec l'argent de l'époque", auFranc(j.epoque)],
              ]}
            />
          </div>
          <div className={education.examen}>
            <h3>
              En un an <b>{ouNd(j.ecart, (n) => signe(n))}</b>
            </h3>
            <p>Par jour, en francs</p>
            <Courbe {...axe} valeurs={liste.map((x) => x.ecart)} min={-1000} max={500} reperes={[-1000, -500, 0, 500]} />
            <Lignes
              lignes={[
                ['Dix ans plus tôt', ouNd(avant?.jour ?? null, auFranc)],
                ['En dix ans', ouNd(avant ? (j.jour / avant.jour - 1) * 100 : null, (n) => signe(n, enPart))],
              ]}
            />
          </div>
          <div className={education.examen}>
            <h3>
              Tout le pays <b>{grandeSomme(arrondir(j.seconde))}</b>
            </h3>
            <p>En une seconde, en millions</p>
            <Courbe {...axe} valeurs={liste.map((x) => x.seconde / 1e6)} min={0} max={2} reperes={[0, 1, 2]} />
            <Lignes
              lignes={[
                ['En une heure', grandeSomme(j.seconde * 3600)],
                ['En un jour', grandeSomme(j.seconde * 86_400)],
              ]}
            />
          </div>
        </div>
      </div>
      <NotreCalcul p={preuveDuPib(e)}>
        En {annee}, {nombre(brut.pib)} milliards de PIB ÷ {millions(habitants(brut))} d'habitants ÷ 365 jours = {auFranc(j.epoque)}
        {annee === fin ? '.' : `, puis remis aux prix de ${fin}.`}
      </NotreCalcul>
    </Bloc3D>
  );
}

function Chrono({ economie: e, smig }: Bases) {
  const { seconde, annee, jour } = journees(e).at(-1)!;
  const parSeconde = jour / 86_400;
  const [depart, setDepart] = useState<number | null>(null);
  const [ecoule, setEcoule] = useState(0);
  useEffect(() => {
    if (depart === null) return;
    const tic = setInterval(() => setEcoule(Math.round((performance.now() - depart) / 1000)), 250);
    return () => clearInterval(tic);
  }, [depart]);
  const secondes = Math.max(1, ecoule);
  const total = secondes * seconde;
  const annees = Math.round(total / (smig.montant * 12));
  const basculer = () => {
    if (depart === null) setEcoule(0);
    setDepart(depart === null ? performance.now() : null);
  };
  return (
    <Bloc3D id="chrono" fond="#8f2a4a" encre="#ffffff" flex="1 1 320px" rang={1}>
      <h2>Le temps de lire cette phrase</h2>
      <div className={styles.chrono}>
        <p>
          En {secondes} seconde{secondes > 1 && 's'}, le pays produit
        </p>
        <strong>{grandeSomme(total)}</strong>
        <button type="button" className={styles.bouton} onClick={basculer}>
          {depart === null ? 'Lance le chrono' : 'Arrête le chrono'}
        </button>
      </div>
      <Faits
        lignes={[
          ['Ta part, pendant ce temps', francs(Number((secondes * parSeconde).toFixed(2)))],
          ['Pour 1\u00a0F à toi', `${nombre(1 / parSeconde)} secondes`],
          ['Pour gagner autant au SMIG', `${nombre(annees)} ans`],
        ]}
      />
      <NotreCalcul p={preuveDuCalcul(preuveDuPib(e), smig)}>
        Le PIB de {annee} ÷ 31{INSECABLE}536{INSECABLE}000 secondes. Un an de SMIG, c'est {francs(smig.montant * 12)}.
      </NotreCalcul>
    </Bloc3D>
  );
}

function Parcours({ economie: e }: Bases) {
  const { sommet, creux, pareil, fin, rythme, retour } = parcours(journees(e));
  return (
    <Bloc3D id="parcours" fond="#1b6f80" encre="#ffffff" flex="1 1 320px" rang={2}>
      <h2>Produit-on plus qu'avant{INSECABLE}?</h2>
      <p className={marche.resume}>Par jour et par habitant, prix de {fin.annee}</p>
      <Faits
        lignes={[
          [`Le record, en ${sommet.annee}`, auFranc(sommet.jour)],
          [`Le plus bas ensuite, en ${creux.annee}`, auFranc(creux.jour)],
          ['La dernière année', auFranc(fin.jour)],
          ["Autant qu'aujourd'hui, c'était en", pareil ? String(pareil.annee) : 'n.d.'],
          [`Retour au record, au même rythme`, retour ? `vers ${retour}` : 'n.d.'],
        ]}
      />
      <NotreCalcul p={preuveDuPib(e)}>Le rythme des dix dernières années{INSECABLE}: {enPart(rythme * 100)} de plus par an et par habitant.</NotreCalcul>
    </Bloc3D>
  );
}

function Partage(bases: Bases) {
  const lignes = partages(bases);
  const { economie: e, travail, smig } = bases;
  return (
    <Bloc3D id="partage" fond="#6d3a83" encre="#ffffff" flex="1 1 320px" rang={3}>
      <h2>Produire, ce n'est pas gagner</h2>
      <p className={marche.resume}>Par jour, dimanches et fêtes compris</p>
      <Parts titre="Ce qu'on produit et ce qu'on gagne par jour" lignes={lignes} max={Math.max(...lignes.map((l) => l.part))} ecrire={(n) => francs(arrondir(n))} />
      <p>Le PIB paie aussi les machines, les patrons et les impôts.</p>
      <NotreCalcul p={preuveDuCalcul(preuveDuPib(e), travail.emploi, travail.salaires, smig)}>
        {nombre(travail.emploi.personnes, 1)} millions de personnes travaillent. Salaires{INSECABLE}: 12 mois ÷ 365 jours.
      </NotreCalcul>
    </Bloc3D>
  );
}

function Etat({ economie: e, depart }: Bases & { depart: string | null }) {
  const liste = etatParPersonne(e);
  const [debut, fin] = [liste[0]!.annee, liste.at(-1)!.annee];
  const { saisie, setSaisie, annee, consigne } = useAnnee(debut, fin, depart);
  const i = annee - debut;
  const p = liste[i]!;
  const brut = e.etat.liste.find((x) => x.annee === annee)!;
  const pays = e.annees.liste.find((x) => x.annee === annee)!;
  const axe = { debut, annee, annees: anneesRondes(debut, fin), choisir: (n: number) => setSaisie(String(n)) };
  const face = (n: number | null) => ouNd(n === null ? null : (n / pays.par_habitant) * 36_500, (x) => `${nombre(x, 1)}${INSECABLE}F`);
  return (
    <Bloc3D id="etat" fond="#0f7a4c" encre="#ffffff" flex="1 1 100%" rang={0}>
      <div className={population.age}>
        <h2>Et si on partageait l'argent de l'État{INSECABLE}?</h2>
        <Quantite nom="Année du budget" valeur={saisie} max={fin} changer={setSaisie} />
      </div>
      <div aria-live="polite">
        <p className={marche.resume}>{consigne ?? `Voici ${annee}.`} Une part par habitant, en francs de l'époque.</p>
        <div className={`${COLONNES} ${styles.colonnes}`}>
          <div className={education.examen}>
            <h3>
              Budget <b>{auFranc(p.budget)}</b>
            </h3>
            <p>Par jour, en francs</p>
            <Courbe {...axe} valeurs={liste.map((x) => x.budget)} min={0} max={1400} reperes={[0, 700, 1400]} />
            <Lignes
              lignes={[
                ['En un mois', francs(arrondir((p.budget * 365) / 12))],
                [`Sur 100${INSECABLE}F produits`, face(p.budget)],
              ]}
            />
          </div>
          <div className={education.examen}>
            <h3>
              Impôts reçus <b>{ouNd(p.impots, auFranc)}</b>
            </h3>
            <p>Par jour, en francs</p>
            <Courbe {...axe} valeurs={liste.map((x) => x.impots)} min={0} max={1400} reperes={[0, 700, 1400]} />
            <Lignes
              lignes={[
                ['En un mois', ouNd(p.impots, (n) => francs(arrondir((n * 365) / 12)))],
                [`Sur 100${INSECABLE}F produits`, face(p.impots)],
              ]}
            />
          </div>
          <div className={education.examen}>
            <h3>
              Dette <b>{ouNd(p.dette, (n) => francs(arrondir(n)))}</b>
            </h3>
            <p>Par personne, en milliers</p>
            <Courbe {...axe} valeurs={liste.map((x) => (x.dette === null ? null : x.dette / 1000))} min={0} max={1200} reperes={[0, 600, 1200]} />
            <Lignes
              lignes={[
                ['Soit, en production', ouNd(p.dette, (n) => `${nombre((n / pays.par_habitant) * 365)}${INSECABLE}jours`)],
                ['Pour le pays', ouNd(brut.dette, (n) => grandeSomme((n / 100) * pays.pib * 1e9))],
              ]}
            />
          </div>
        </div>
      </div>
      <NotreCalcul p={preuveDuCalcul(preuveDuPib(e), e.etat)}>
        En {annee}, {nombre(brut.budget)} milliards de budget ÷ {millions(habitants(pays))} d'habitants ÷ 365 jours = {auFranc(p.budget)}.
      </NotreCalcul>
    </Bloc3D>
  );
}

function Budget({ economie: e }: Bases) {
  const { total, attendus, depenses } = budgetParJour(e);
  return (
    <Bloc3D id="budget" fond="#f5b32a" encre="#2b1a2e" flex="1 1 420px" rang={0}>
      <h2>Ta part du budget {e.budget.annee}</h2>
      <strong className={styles.total}>{auFranc(total)}</strong>
      <p className={prix.periode}>par habitant, chaque jour. Voici où ils iront.</p>
      <ol className={population.croissance} aria-label="Ce que paie le budget, par habitant et par jour">
        {depenses.map((d) => (
          <li key={d.nom}>
            {d.nom} <b>{auFranc(d.part)}</b>
            <i aria-hidden="true" style={{ width: `${(d.part / Math.max(...depenses.map((x) => x.part))) * 100}%` }} />
          </li>
        ))}
      </ol>
      <NotreCalcul p={preuveDuCalcul(preuveDuPib(e), e.budget)}>
        {nombre(e.budget.total)} milliards ÷ {millions(attendus)} d'habitants attendus ÷ 365 jours.
      </NotreCalcul>
    </Bloc3D>
  );
}

const Mots = () => (
  <Bloc3D id="mots" fond="#2b1a2e" encre="#ffffff" flex="1.4 1 520px" rang={1}>
    <h2>Les mots de cette page</h2>
    <dl className={economie.mots}>
      {MOTS.map((m) => (
        <div key={m.id} id={m.id}>
          <dt>{m.nom}</dt>
          <dd>{m.texte.replaceAll(' :', `${INSECABLE}:`)}</dd>
        </div>
      ))}
    </dl>
  </Bloc3D>
);

export default function Calculs() {
  const bases = use(lire());
  const [params] = useSearchParams();
  const [annee, etat, jadis, ville] = ['annee', 'etat', 'jadis', 'ville'].map((p) => params.get(p)) as [string | null, string | null, string | null, string | null];
  const fin = bases.economie.annees.liste.at(-1)!.annee;
  useAncre();
  return (
    <Cadre pleinEcran>
      <title>{`Nos calculs · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Le pays, ramené à toi</h1>
            <p>Les grands chiffres du pays, et ceux de ta fin de mois.</p>
            <p className={population.sauts}>
              <a href="#une-journee">Une journée du pays</a>
              <a href="#smig">Vivre avec le SMIG</a>
              <a href="#temps">En heures de travail</a>
              <a href="#villes">Dans ta ville</a>
              <a href="#argent-etat">L'argent de l'État</a>
              <a href="#methode">Comment on calcule</a>
            </p>
          </div>
          <div className={prix.caisses}>
            <Journee key={annee} {...bases} depart={annee} />
          </div>
          <div className={prix.caisses}>
            <Chrono {...bases} />
            <Parcours {...bases} />
            <Partage {...bases} />
          </div>
          <Jour key={jadis} {...bases} depart={jadis} />
          <Smig {...bases} />
          <Temps {...bases} />
          <Villes key={`ville-${ville}`} {...bases} depart={ville} />
          <section id="argent-etat" className={population.evolution}>
            <h2>L'argent de l'État, par personne</h2>
            <div className={prix.caisses}>
              <Etat key={etat} {...bases} depart={etat} />
            </div>
            <div className={prix.caisses}>
              <Budget {...bases} />
              <Mots />
            </div>
          </section>
        </div>

        <div className={communs.fond}>
          <section id="methode" className={communs.section}>
            <h2>Méthode et sources</h2>
            <div className={communs.explications}>
              <p>
                <b>Ce que nous faisons</b>{INSECABLE}: nous divisons des chiffres publiés par d'autres. Rien n'est inventé, et tout se refait seul quand un chiffre de départ change.
              </p>
              <p>
                <b>Ce n'est pas ce que tu gagnes</b>{INSECABLE}: le PIB par habitant compte aussi les bébés et les personnes âgées, et une grande part de la richesse va aux entreprises, à l'État et aux propriétaires. Il ne dit rien des écarts entre les familles.
              </p>
              <p>
                <b>Aux prix de {fin}</b>{INSECABLE}: nous prenons la série de la Banque mondiale qui retire la hausse des prix, et nous la recalons pour qu'elle finisse sur {fin}. Elle suit les prix de tout ce que le pays produit. La page Économie, elle, suit les prix des courses{INSECABLE}: les deux ne donnent pas le même résultat.
              </p>
              <p>
                <b>Les habitants</b>{INSECABLE}: ceux que la Banque mondiale compte pour faire sa moyenne, {millions(habitants(bases.economie.annees.liste.at(-1)!))} en {fin}. Pour {bases.economie.budget.annee}, nous prolongeons la hausse de la dernière année{INSECABLE}: c'est une estimation.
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
                <b>La paie au SMIG</b>{INSECABLE}: la retraite et la CMU sont retenues, l'impôt ne commence qu'au-dessus de {francs(bases.budget.paie.sans_impot)}. La prime de transport d'Abidjan vient de la presse, qui cite un syndicat et des employeurs{INSECABLE}: nous n'avons pas trouvé le texte officiel. Ailleurs, elle est plus basse.
              </p>
              <p>
                <b>La marmite</b>{INSECABLE}: les quantités viennent des bilans de la FAO, bébés et villages compris, arrondies pour un mois. Le riz y est compté avec son enveloppe{INSECABLE}: nous gardons les deux tiers. L'igname n'a pas de prix dans notre bulletin, donc elle prend celui de la banane plantain, et la viande celui du bœuf. Pain, huile et oignon sont nos exemples.
              </p>
              <p>
                <b>Les charges</b>{INSECABLE}: le tarif social du courant jusqu'à 100{INSECABLE}kWh par mois, le prix de l'eau sans assainissement, la bouteille de gaz de 6{INSECABLE}kg et le ticket de bus ordinaire. Les loyers viennent d'annonces, pas de relevés. Le premier mois coûte bien plus, avec l'avance et la caution.
              </p>
              <p>
                <b>Les heures de travail</b>{INSECABLE}: aucun texte ne fixe un SMIG de l'heure. Nous partons des {bases.budget.duree.semaine} heures par semaine de la loi, pendant 52 semaines, partagées en 12 mois. Un jour compte {bases.budget.duree.jour} heures. Un gardien ou un employé de maison peut faire {bases.budget.duree.garde} heures pour la même paie. Un mois veut dire un mois de salaire entier.
              </p>
              <p>
                <b>Les prix de 2013</b>{INSECABLE}: ils viennent d'un relevé de presse à Abidjan en décembre 2013 et de textes officiels. Les marques et les variétés ne sont pas toujours les mêmes qu'aujourd'hui, surtout pour le riz et la tomate. L'huile d'aujourd'hui est au prix maximum, ramené au litre.
              </p>
              <p>
                <b>Les terrains</b>{INSECABLE}: le prix le plus bas des annonces, sans les frais ni les papiers. «{INSECABLE}Au plus{INSECABLE}» veut dire que nous n'avons trouvé que le prix le plus haut.
              </p>
              <p>
                <b>Ville par ville</b>{INSECABLE}: les mêmes quantités partout, avec les prix d'une seule semaine et d'une seule ville par région. Un marché mal fourni cette semaine-là suffit à faire bouger le total, comme le manioc à Bouaké. On ne mange pas non plus la même chose partout{INSECABLE}: ce calcul compare des prix, pas des habitudes. Nous prenons le riz le moins cher du marché. Le pain et l'huile sont comptés au même prix partout.
              </p>
              <p>
                <b>Les salaires</b>{INSECABLE}: le SMIG, et le salaire du milieu des agents de l'État{INSECABLE}: la moitié gagne plus, l'autre moins. Nous comptons 12 mois étalés sur 365 jours, avant ce qui est retenu sur la paie.
              </p>
              <p>
                <b>Le budget et la dette</b>{INSECABLE}: le budget compte aussi les emprunts et les remboursements, donc il dépasse les impôts. Les impôts reçus comprennent ceux des entreprises et de la douane. La dette est la part du PIB publiée, appliquée au PIB par habitant.
              </p>
              <p>
                <b>Le retour au record</b>{INSECABLE}: nous prolongeons les dix dernières années. Une crise, une pandémie ou une bonne récolte change tout. Toutes les années comptent 365 jours. Projet indépendant, sans lien avec les services cités.
              </p>
            </div>
            <p className={population.sauts}>
              <span className={styles.depart}>Les chiffres de départ{INSECABLE}:</span>
              <Link to="/economie">Économie</Link>
              <Link to="/travail">Travail</Link>
              <Link to="/prix-officiels">Prix officiels</Link>
              <Link to="/prix-du-marche">Prix du marché</Link>
              <Link to="/logement">Logement</Link>
              <Link to="/transport">Transport</Link>
              <Link to="/demarches">Démarches</Link>
              <Link to="/releves">Nos relevés</Link>
            </p>
            <ListeSources sources={sourcesDesCalculs(bases)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
