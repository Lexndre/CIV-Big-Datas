import { use, useState } from 'react';
import { Link } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import { preuveDuCalcul } from '../../domaines/calculs';
import { FAMILLE_PETITES, FAMILLE_SERVICES, enTravail, jourALaMaison, moisEnClair, montantPublie, plats, preuveDuRepas, repas, type BasesDuCout, type Plat } from '../../domaines/cout';
import type { BasesDesVies } from '../../domaines/vies';
import { arrondir } from '../../domaines/economie';
import { nosPrix } from '../../domaines/nos-prix';
import { aCommune, enPart, francs, nombre } from '../../domaines/outils';
import { CHEMIN_FICHE } from '../../domaines/registre';
import { Bloc3D } from '../../ui/Bloc3D';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import smig from '../Calculs/Smig.module.css';
import { Faits } from '../Culture/Faits';
import { ListeSources } from '../ListeSources';
import { NotreCalcul } from '../NotreCalcul';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { lireNombre } from '../Quantite';
import communs from '../pratique.module.css';
import { sourcesDuCout } from '../sources';
import { Budgets } from './Budgets';
import styles from './CoutDeLaVie.module.css';
import { Indice, type BasesDeLIndice } from './Indice';
import { Petites } from './Petites';
import { Produits } from './Produits';
import { Services } from './Services';

let lecture: Promise<{ bases: BasesDesVies; dehors: Plat[]; petites: Plat[]; services: Plat[]; suivi: BasesDeLIndice }> | null = null;
const lire = () =>
  (lecture ??= Promise.all([charger('cout-de-la-vie'), charger('budget-du-mois'), charger('prix-officiels'), charger('prix-marche'), charger('fiche'), charger('nos-releves'), charger('releves'), charger('telephone'), charger('transport'), charger('logement')]).then(([cout, budget, tarifs, marche, fiche, releves, { regles }, telephone, transport, logement]) => {
    const anous = nosPrix(releves, fiche, regles, new Date().toISOString().slice(0, 10));
    return { bases: { cout, budget, prix: tarifs, marche, telephone, transport, logement }, dehors: plats(cout, fiche, anous), petites: plats(cout, fiche, anous, FAMILLE_PETITES), services: plats(cout, fiche, anous, FAMILLE_SERVICES), suivi: { nos: releves, fiche, regles } };
  }));

const majuscule = (t: string) => t[0]!.toUpperCase() + t.slice(1);
const PRIX_MAX = 100_000;

/** Le visiteur met son plat, la page compte le mois. */
function Mois({ bases }: { bases: BasesDuCout }) {
  const garba = bases.cout.publies[0]!;
  const [saisies, setSaisies] = useState({ montant: String(garba.montant[0]), fois: '1', jours: '22' });
  const champ = (nom: string, cle: keyof typeof saisies, unite: string) => (
    <label className={smig.champ}>
      <span>{nom}</span>
      <input type="text" inputMode="numeric" value={saisies[cle]} onChange={(e) => setSaisies({ ...saisies, [cle]: e.target.value })} />
      <small>{unite}</small>
    </label>
  );
  const montant = lireNombre(saisies.montant, PRIX_MAX) ?? 0;
  const fois = lireNombre(saisies.fois, 5) ?? 0;
  const jours = lireNombre(saisies.jours, 31) ?? 0;
  const { mois, an, part } = repas(bases, montant, fois, jours);
  const ou0 = (n: number) => (n ? francs(n) : `0${INSECABLE}F`);
  return (
    <Bloc3D id="mois" fond="#b23a14" encre="#ffffff" flex="1.7 1 520px" rang={0}>
      <h2>Et sur un mois{INSECABLE}?</h2>
      <div className={styles.champs}>
        {champ('Prix du plat', 'montant', 'F')}
        {champ('Plats par jour', 'fois', 'au plus 5')}
        {champ('Jours par mois', 'jours', 'au plus 31')}
      </div>
      <div className={styles.compte} aria-live="polite">
        <p className={styles.total}>
          Tu paies <strong>{ou0(mois)}</strong> par mois
        </p>
        <Faits
          lignes={[
            ['En un an', ou0(an)],
            ['Part du SMIG', mois ? enPart(part) : `0${INSECABLE}%`],
            ['Travail au SMIG pour un plat', montant ? enTravail(bases, montant) : `0${INSECABLE}min`],
            ['Une journée entière, à la maison', francs(arrondir(jourALaMaison(bases)))],
          ]}
        />
      </div>
      <NotreCalcul p={preuveDuRepas(bases)}>
        Au départ, le garba à {francs(garba.montant[0])}, 22 jours. À la maison{INSECABLE}: les ingrédients d'une personne, sans le gaz.
      </NotreCalcul>
    </Bloc3D>
  );
}

function Garba({ bases }: { bases: BasesDuCout }) {
  const { publies } = bases.cout;
  return (
    <Bloc3D id="garba" fond="#f5b32a" encre="#2b1a2e" flex="1 1 340px" rang={1}>
      <h2>Le garba dans la presse</h2>
      <ul className={styles.presse}>
        {publies.map((p) => (
          <li key={p.id}>
            <span>
              {majuscule(moisEnClair(p.debut))}, {p.lieu}
            </span>
            <b>{montantPublie(p)}</b>
            <small>{p.quoi}</small>
          </li>
        ))}
      </ul>
      <p>Les portions ne sont pas les mêmes{INSECABLE}: ces prix ne mesurent pas une hausse.</p>
      <Preuve p={preuveDuCalcul(...publies)} />
    </Bloc3D>
  );
}

function Poisson({ bases }: { bases: BasesDuCout }) {
  const { poisson: t } = bases.cout;
  return (
    <Bloc3D id="poisson" fond="#1f57a4" encre="#ffffff" flex="1.25 1 380px" rang={3}>
      <h2>Le thon du garba</h2>
      <p className={styles.sous}>Le kilo, acheté par les vendeurs</p>
      <Faits
        lignes={[
          ['Le plafond, à Abidjan', francs(t.plafond)],
          [`À plus de 300${INSECABLE}km`, francs(t.plafond_loin)],
          [`Vraiment payé, en ${moisEnClair(t.vendu_le)}`, francs(t.vendu)],
          [`Poisson déclassé au port, en ${moisEnClair(t.rachat_le)}`, `environ${INSECABLE}${francs(t.rachat)}`],
        ]}
      />
      <p>Le plafond date de {moisEnClair(t.debut)}. Quand le thon monte, des vendeurs servent de plus petites portions.</p>
      <Preuve p={t} />
    </Bloc3D>
  );
}

function Universite({ bases }: { bases: BasesDuCout }) {
  const { universite: u, publies } = bases.cout;
  return (
    <Bloc3D id="universite" fond="#6d3a83" encre="#ffffff" flex="1 1 320px" rang={4}>
      <h2>Au restaurant universitaire</h2>
      <p className={styles.grand}>
        <strong>{francs(u.repas)}</strong> le repas, {aCommune(u.lieu)}
      </p>
      <Faits
        lignes={[
          [`${aCommune(u.avant.lieu).replace('à', 'À')}, en ${u.avant.annee}`, francs(u.avant.repas)],
          [`Au prix d'un garba à ${francs(publies[0]!.montant[0])}`, `${nombre(publies[0]!.montant[0] / u.repas)} repas`],
        ]}
      />
      <p>L'étudiant recharge sa carte. L'État paie le reste du plat.</p>
      <Preuve p={u} />
    </Bloc3D>
  );
}

export default function CoutDeLaVie() {
  const { bases, dehors, petites, services, suivi } = use(lire());
  useAncre();
  return (
    <Cadre pleinEcran>
      <title>{`Coût de la vie · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Combien coûte la vie{INSECABLE}?</h1>
            <p>Ce qu'on paie tous les jours, une petite somme après l'autre.</p>
            <p className={population.sauts}>
              <a href="#dehors">Manger dehors</a>
              <a href="#petites">Les petites dépenses</a>
              <a href="#services">Les services</a>
              <a href="#budgets">Le budget de chacun</a>
              <a href="#indice">L'indice du garba</a>
              <a href="#methode">Méthode</a>
            </p>
          </div>
          <section id="dehors" className={population.evolution}>
            <h2>Manger dehors</h2>
            <div className={prix.caisses}>
              <Mois bases={bases} />
              <Garba bases={bases} />
            </div>
            <div className={prix.caisses}>
              <Produits id="plats" titre={`Six plats, combien${INSECABLE}?`} liste={dehors} rang={2} />
            </div>
            <div className={prix.caisses}>
              <Poisson bases={bases} />
              <Universite bases={bases} />
            </div>
          </section>
          <Petites bases={bases} liste={petites} />
          <Services bases={bases} liste={services} />
          <Budgets bases={bases} />
          <Indice {...suivi} depart={bases.cout.publies.find((p) => p.id === 'garba-2022')!.montant[0]} />
        </div>

        <div className={communs.fond}>
          <section id="methode" className={communs.section}>
            <h2>Méthode et sources</h2>
            <div className={communs.explications}>
              <p>
                <b>Le garba</b>{INSECABLE}: ces prix viennent de reportages. Chacun parle d'un vendeur ou d'un client, pas de toute la ville. Prends-les comme un repère.
              </p>
              <p>
                <b>n.d.</b>{INSECABLE}: nous n'avons pas trouvé de prix avec un lieu et une date. Les guides de voyage en donnent, mais sans dire où ni quand. Nous les avons écartés.
              </p>
              <p>
                <b>Notre relevé</b>{INSECABLE}: nos propres prix prendront la place des n.d. quand cinq vendeurs auront répondu dans la même commune. <Link to="/releves#regles" className={styles.vers}>Lis nos règles</Link> ou <Link to={CHEMIN_FICHE} className={styles.vers}>ouvre la fiche</Link>.
              </p>
              <p>
                <b>À la maison</b>{INSECABLE}: les quantités moyennes d'un habitant, aux prix du marché d'Abidjan. C'est une journée entière, alors qu'un plat dehors est un seul repas. Le gaz et le temps de cuisine ne sont pas comptés.
              </p>
              <p>
                <b>Le thon</b>{INSECABLE}: le plafond a été décidé en conseil des ministres le 22 décembre 2021. Nous n'avons pas trouvé de texte plus récent. Le poisson déclassé est celui que les usines du port ne gardent pas.
              </p>
              <p>
                <b>À l'université</b>{INSECABLE}: le prix de Daloa est sur le site de son centre d'œuvres, sans date. Il peut être différent dans une autre ville.
              </p>
              <p>
                <b>L'eau en sachet</b>{INSECABLE}: le prix vient d'un reportage de mars 2026, la taille d'une étude sur Abidjan. L'eau du robinet est comptée à la première tranche, avec l'assainissement, sans la prime de la facture. La vente en sachet plastique est interdite, mais elle continue.
              </p>
              <p>
                <b>Savon, lessive, couches</b>{INSECABLE}: ce sont des prix de supermarché et de vente en ligne. À la boutique du quartier, on achète souvent à l'unité, et c'est un autre prix. Nous le cherchons avec la fiche.
              </p>
              <p>
                <b>Le téléphone</b>{INSECABLE}: une moyenne par ligne, pas par personne. Le pays compte plus de lignes que d'habitants.
              </p>
              <p>
                <b>Coupe et tresses</b>{INSECABLE}: les prix affichés par des salons sur un annuaire en ligne, un seul prix par salon, le moins cher. Ce sont les salons mis en avant par l'annuaire, pas tous ceux de la ville. Le petit salon du quartier n'y est pas toujours. En dessous de cinq salons dans une commune, nous écrivons n.d.
              </p>
              <p>
                <b>Couturier, réparateur, plombier</b>{INSECABLE}: une seule source pour chacun. Pour le plombier, c'est un site qui met en contact avec des plombiers. Ces prix donnent une idée, pas une moyenne.
              </p>
              <p>
                <b>Le budget de chacun</b>{INSECABLE}: quatre exemples à Abidjan, pas des moyennes. Le loyer est le plus bas trouvé. Les enfants qui mangent à l'école à midi sont aussi comptés dans la marmite de la maison{INSECABLE}: le vrai total peut être un peu plus bas.
              </p>
              <p>
                <b>Étudiant et retraité</b>{INSECABLE}: le prix de la chambre date de 2013, nous n'avons pas trouvé plus récent. Les 30{INSECABLE}000{INSECABLE}F d'inscription sont ceux de l'université virtuelle. Le petit déjeuner n'est pas compté. La part des retraités vient d'une étude de 2022, sur des chiffres de 2014.
              </p>
              <p>
                <b>L'indice du garba</b>{INSECABLE}: chaque mois, le prix du milieu d'au moins cinq vendeurs, comparé à celui du premier mois de la même commune. Avec si peu de vendeurs, un petit écart peut venir du hasard. Pour toutes les communes ensemble, chacune est comparée avec elle-même, puis nous faisons la moyenne.
              </p>
              <p>
                <b>Ce que l'indice ne voit pas</b>{INSECABLE}: si la portion devient plus petite au même prix, l'indice ne bouge pas.
              </p>
            </div>
            <ListeSources sources={sourcesDuCout(bases)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
