import { use } from 'react';
import { Link } from 'react-router';
import { useParametre } from '../../app/useParametre';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import { preuveDuCalcul } from '../../domaines/calculs';
import { enTravail, type BasesDuCout } from '../../domaines/cout';
import { ouvrirSerie, SERIES, type Fiche } from '../../domaines/fiches';
import { francs } from '../../domaines/outils';
import { marmite, preuveDeLaRecette, TABLE, type BasesDesRecettes } from '../../domaines/recettes';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Choix, Faits } from '../Culture/Faits';
import { propre } from '../Culture/propre';
import { NotreCalcul } from '../NotreCalcul';
import { PageSujet, Rangee } from '../PageSujet';
import { Parts } from '../Parts';
import { Preuve } from '../Preuve';
import { sourcesDesPlats } from '../sources';
import styles from './Plats.module.css';

const PLATS = SERIES.find((s) => s.id === 'plats')!;
type Bases = BasesDesRecettes & Pick<BasesDuCout, 'budget' | 'prix' | 'cout'>;

let lecture: Promise<{ bases: Bases; plats: Fiche[] }> | null = null;
const lire = () =>
  (lecture ??= Promise.all([charger('recettes'), charger('prix-marche'), charger('budget-du-mois'), charger('prix-officiels'), charger('cout-de-la-vie'), ouvrirSerie(PLATS)]).then(([recettes, marche, budget, prix, cout, plats]) => ({ bases: { recettes, marche, budget, prix, cout }, plats })));

const TABLES = [1, 2, 4, 6, 10, 20].map((n) => ({ id: String(n), nom: String(n) }));

/** On choisit un plat et le nombre d'assiettes : la page fait la liste des courses. */
function Courses({ bases, plats }: { bases: Bases; plats: Fiche[] }) {
  const { recettes } = bases.recettes;
  const [plat, choisirPlat] = useParametre('plat');
  const [table, choisirTable] = useParametre('table');
  const recette = recettes.find((r) => r.plat === plat) ?? recettes.find((r) => r.plat === 'kedjenou')!;
  const personnes = Number(TABLES.find((t) => t.id === table)?.id ?? TABLE);
  const { lignes, total, parPersonne } = marmite(bases, recette, personnes);
  const nom = (id: string) => plats.find((p) => p.id === id)!.nom;
  return (
    <Bloc3D id="courses" fond="#b23a14" encre="#ffffff" flex="1.6 1 480px" rang={0}>
      <h2>Ta liste de courses</h2>
      <label className={styles.plat}>
        <span>Le plat</span>
        <select value={recette.plat} onChange={(e) => choisirPlat(e.target.value)}>
          {recettes.map((r) => (
            <option key={r.plat} value={r.plat}>
              {nom(r.plat)}
            </option>
          ))}
        </select>
      </label>
      <p className={styles.combien}>Pour combien de personnes{INSECABLE}?</p>
      <Choix nom="Pour combien de personnes ?" options={TABLES} choisi={String(personnes)} choisir={choisirTable} />
      <div className={styles.total} aria-live="polite">
        <GrosChiffre taille={56}>{francs(total)}</GrosChiffre>
        <p>
          {francs(parPersonne)} par personne, soit {enTravail(bases, parPersonne)} de travail au SMIG.
        </p>
        <Faits lignes={lignes.map((l) => [`${l.nom}, ${l.quantite}`, francs(l.cout)])} />
      </div>
      <p>{propre(recette.note)}</p>
      <Link to={`${PLATS.chemin}/${recette.plat}`} className={styles.lien}>
        Voir les étapes
      </Link>
      <NotreCalcul p={preuveDuCalcul(preuveDeLaRecette(bases, recette), bases.prix.smig, bases.budget.duree)}>
        Les quantités de la recette, aux prix du marché à Abidjan. Sans le sel, le cube, l'ail, le piment et le gaz.
      </NotreCalcul>
    </Bloc3D>
  );
}

/** Le même garba, fait à la maison ou acheté dehors. */
function Garba({ bases }: { bases: Bases }) {
  const recette = bases.recettes.recettes.find((r) => r.plat === 'garba')!;
  const maison = marmite(bases, recette, 1);
  const dehors = bases.cout.publies[0]!;
  return (
    <Bloc3D id="garba-maison" fond="#f5b32a" encre="#2b1a2e" flex="1 1 320px" rang={1}>
      <h2>Le garba, chez toi ou dehors</h2>
      {(
        [
          ['Chez toi, une assiette', maison.total],
          ['Dehors, au moins', dehors.montant[0]],
        ] as const
      ).map(([ou, combien]) => (
        <div key={ou} className={styles.assiette}>
          <p>{ou}</p>
          <GrosChiffre taille={56}>{francs(combien)}</GrosChiffre>
        </div>
      ))}
      <p>Chez toi, l'assiette compte 300 grammes d'attiéké et 150 grammes de thon. Dehors, la portion peut être plus petite. Et chez toi, il faut encore payer l'huile et le gaz.</p>
      <NotreCalcul p={preuveDuCalcul(preuveDeLaRecette(bases, recette), dehors)}>Aux prix du marché à Abidjan.</NotreCalcul>
    </Bloc3D>
  );
}

function Classement({ bases, plats }: { bases: Bases; plats: Fiche[] }) {
  const tous = bases.recettes.recettes.map((r) => ({ nom: plats.find((p) => p.id === r.plat)!.nom, part: marmite(bases, r).total })).toSorted((a, b) => a.part - b.part);
  return (
    <Bloc3D id="marmites" fond="#1b6f80" encre="#ffffff" flex="1 1 100%" rang={2}>
      <h2>De la marmite la moins chère à la plus chère</h2>
      <p>Pour six personnes. Le foutou, le placali et le tô se mangent avec une sauce{INSECABLE}: ajoute la sienne.</p>
      <Parts titre="Le prix pour six" lignes={tous} max={tous.at(-1)!.part} ecrire={francs} colonnes />
      <Preuve p={preuveDuCalcul(...bases.recettes.recettes.map((r) => preuveDeLaRecette(bases, r)))} />
    </Bloc3D>
  );
}

export default function Plats() {
  const { bases, plats } = use(lire());
  return (
    <PageSujet
      id="plats"
      titre={`On cuisine quoi${INSECABLE}?`}
      phrase={`${plats.length} plats du pays, ${bases.recettes.recettes.length} recettes, et le prix de la marmite pour ta table.`}
      sommaire={[
        ['courses', 'Ta liste de courses'],
        ['marmites', 'Le prix de chaque plat'],
        ['plats-du-pays', 'Les plats du pays'],
      ]}
      voisines={['manger', 'prix', 'supermarches']}
      methode={
        <>
          <p>
            <b>Les recettes</b>{INSECABLE}: nous les avons lues sur des sites de cuisine, puis réécrites. Il y en a autant que de familles. Celle de ta mère a raison aussi.
          </p>
          <p>
            <b>Pour six</b>{INSECABLE}: quand une recette est faite pour quatre, nous multiplions. L'alloco, la sauce arachide, le gouagouassou, le choukouya et le poulet braisé ne disent pas pour combien{INSECABLE}: nous les comptons pour six.
          </p>
          <p>
            <b>Les poids</b>{INSECABLE}: une tomate ou un oignon compte pour 100 grammes, une banane plantain pour 250, une aubergine n'drowa pour 60. Ce sont nos choix.
          </p>
          <p>
            <b>Les prix</b>{INSECABLE}: le marché d'Abidjan, relevé en octobre 2026 pour la plupart. Le gnangnan date de mars 2024 et la farine de maïs de juillet 2024. Le prix de l'attiéké est une estimation, entre 500 et 1{INSECABLE}000{INSECABLE}F le kilo.
          </p>
          <p>
            <b>Ce qui manque</b>{INSECABLE}: nous n'avons pas trouvé de recette chiffrée pour l'attoukpou et le cococha.
          </p>
        </>
      }
      sources={sourcesDesPlats(bases)}
      fiches={[PLATS, plats]}
    >
      <Rangee>
        <Courses bases={bases} plats={plats} />
        <Garba bases={bases} />
      </Rangee>
      <Rangee>
        <Classement bases={bases} plats={plats} />
      </Rangee>
    </PageSujet>
  );
}
