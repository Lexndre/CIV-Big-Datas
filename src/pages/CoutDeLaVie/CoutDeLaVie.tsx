import { use } from 'react';
import { Link } from 'react-router';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import { FAMILLE_PETITES, FAMILLE_SERVICES, plats, type Plat } from '../../domaines/cout';
import { nosPrix } from '../../domaines/nos-prix';
import { CHEMIN_FICHE } from '../../domaines/registre';
import type { BasesDesVies } from '../../domaines/vies';
import { PageSujet } from '../PageSujet';
import { sourcesDuCout } from '../sources';
import { Budgets } from './Budgets';
import styles from './CoutDeLaVie.module.css';
import { Petites } from './Petites';
import { Services } from './Services';

let lecture: Promise<{ bases: BasesDesVies; petites: Plat[]; services: Plat[] }> | null = null;
const lire = () =>
  (lecture ??= Promise.all([charger('cout-de-la-vie'), charger('budget-du-mois'), charger('prix-officiels'), charger('prix-marche'), charger('fiche'), charger('nos-releves'), charger('releves'), charger('telephone'), charger('transport'), charger('logement'), charger('education')]).then(([cout, budget, tarifs, marche, fiche, releves, { regles }, telephone, transport, logement, { universite }]) => {
    const anous = nosPrix(releves, fiche, regles, new Date().toISOString().slice(0, 10));
    return { bases: { cout, budget, prix: tarifs, marche, telephone, transport, logement, universite }, petites: plats(cout, fiche, anous, FAMILLE_PETITES), services: plats(cout, fiche, anous, FAMILLE_SERVICES) };
  }));

export default function CoutDeLaVie() {
  const { bases, petites, services } = use(lire());
  return (
    <PageSujet
      id="cout-de-la-vie"
      titre={`Combien coûte la vie${INSECABLE}?`}
      phrase={"Ce qu'on paie tous les jours, une petite somme après l'autre."}
      sommaire={[
        ['petites', 'Les petites dépenses'],
        ['services', 'Les services'],
        ['budgets', 'Le budget de chacun'],
      ]}
      voisines={['manger', 'smig', 'prix']}
      methode={
        <>
          <p>
            <b>n.d.</b>{INSECABLE}: nous n'avons pas trouvé de prix avec un lieu et une date. Les guides de voyage en donnent, mais sans dire où ni quand. Nous les avons écartés.
          </p>
          <p>
            <b>Notre relevé</b>{INSECABLE}: nos propres prix prendront la place des n.d. quand cinq vendeurs auront répondu dans la même commune. <Link to="/releves#regles" className={styles.vers}>Lis nos règles</Link> ou <Link to={CHEMIN_FICHE} className={styles.vers}>ouvre la fiche</Link>.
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
            <b>Étudiant et retraité</b>{INSECABLE}: le prix de la chambre date de 2013, nous n'avons pas trouvé plus récent. L'inscription est celle de l'université publique, sans les frais de la faculté. Le petit déjeuner n'est pas compté. La part des retraités vient d'une étude de 2022, sur des chiffres de 2014.
          </p>
        </>
      }
      sources={sourcesDuCout(bases)}
    >
      <Petites bases={bases} liste={petites} />
      <Services bases={bases} liste={services} />
      <Budgets bases={bases} />
    </PageSujet>
  );
}
