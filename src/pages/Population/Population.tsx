import { use, useId, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { Population as Donnees } from '../../data/types';
import { jour, nombre } from '../../domaines/outils';
import { auKilometre, entre, groupeDe, partFine, trouverVilles } from '../../domaines/population';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import { ListeSources } from '../ListeSources';
import marche from '../Marche/Marche.module.css';
import { NotreCalcul } from '../NotreCalcul';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { Quantite, lireNombre } from '../Quantite';
import { Tableau } from '../Tableau';
import communs from '../pratique.module.css';
import { sourcesDeLaPopulation } from '../sources';
import { Cultures } from './Cultures';
import { Evolution } from './Evolution';
import styles from './Population.module.css';

let lecture: Promise<Donnees> | null = null;
const lire = () => (lecture ??= charger('population'));

const REGION_PAR_DEFAUT = 'abidjan';
const AGE_MAX = 120;
const VILLES_MONTREES = 12;

const Pays = ({ pays, ages: { groupes } }: Donnees) => (
  <Bloc3D id="pays" fond="#6d3a83" encre="#ffffff" flex="1 1 300px" rang={0}>
    <h2>Le pays</h2>
    <div className={styles.total}>
      <GrosChiffre taille={60}>{nombre(pays.habitants)}</GrosChiffre>
      <p className={prix.periode}>habitants</p>
    </div>
    <Tableau
      titre="Dans le pays"
      colonne="Fin 2021"
      lignes={[
        { nom: 'Hommes', montant: nombre(pays.hommes) },
        { nom: 'Femmes', montant: nombre(pays.femmes) },
        { nom: 'Moins de 15 ans', montant: partFine(entre(groupes, 0, 14) / pays.habitants) },
        { nom: 'De 15 à 64 ans', montant: partFine(entre(groupes, 15, 64) / pays.habitants) },
        { nom: '65 ans et plus', montant: partFine(entre(groupes, 65) / pays.habitants) },
        { nom: 'Ménages', montant: nombre(pays.menages) },
        { nom: 'Personnes par ménage', montant: nombre(pays.taille, 1) },
        { nom: 'Vivent en ville', montant: partFine(pays.en_ville / pays.habitants) },
        { nom: 'Habitants au km²', montant: nombre(pays.densite) },
      ]}
    />
    <Preuve p={pays} />
  </Bloc3D>
);

/** La pyramide : les plus âgés en haut, les hommes à gauche, les femmes à droite. */
function Ages({ pays, ages }: Donnees) {
  const [saisie, setSaisie] = useState('');
  const age = lireNombre(saisie, AGE_MAX);
  const mien = age === null ? null : groupeDe(ages.groupes, age);
  const max = Math.max(...ages.groupes.flatMap((g) => [g.hommes, g.femmes]));
  const barre = (n: number) => (
    <span className={styles.barre}>
      <b>{nombre(n)}</b>
      <i aria-hidden="true">
        <i style={{ width: `${(n / max) * 100}%` }} />
      </i>
    </span>
  );
  return (
    <Bloc3D id="ages" fond="#1f57a4" encre="#ffffff" flex="1.9 1 480px" rang={1}>
      <div className={styles.age}>
        <h2>Quel âge ont les habitants{INSECABLE}?</h2>
        <Quantite nom="Ton âge" valeur={saisie} max={AGE_MAX} changer={setSaisie} />
      </div>
      <p className={marche.resume} aria-live="polite">
        {mien ? (
          <>
            {nombre(mien.total)} habitants ont {mien.a === null ? `${mien.de}${INSECABLE}ans ou plus` : `entre ${mien.de} et ${mien.a}${INSECABLE}ans`}, soit {partFine(mien.total / pays.habitants)}.
          </>
        ) : (
          <>{partFine(entre(ages.groupes, 0, 34) / pays.habitants)} des habitants ont moins de 35{INSECABLE}ans.</>
        )}
      </p>
      <table className={styles.pyramide}>
        <thead>
          <tr>
            <th scope="col">Hommes</th>
            <th scope="col">Âge</th>
            <th scope="col">Femmes</th>
          </tr>
        </thead>
        <tbody>
          {ages.groupes.toReversed().map((g) => (
            <tr key={g.de} className={g === mien ? styles.mien : undefined}>
              <td>{barre(g.hommes)}</td>
              <th scope="row">{g.a === null ? `${g.de} et +` : `${g.de}-${g.a}`}</th>
              <td>{barre(g.femmes)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Preuve p={ages} />
    </Bloc3D>
  );
}

function Regions({ pays, regions }: Donnees) {
  const id = useId();
  const [params, setParams] = useSearchParams();
  const { liste } = regions;
  const region = liste.find((r) => r.id === params.get('region')) ?? liste.find((r) => r.id === REGION_PAR_DEFAUT)!;
  const rang = liste.indexOf(region) + 1;
  const choisir = (choix: string) =>
    setParams(
      (avant) => {
        avant.set('region', choix);
        return avant;
      },
      { replace: true, preventScrollReset: true },
    );
  return (
    <>
      <Bloc3D id="region" fond="#0f7a4c" encre="#ffffff" flex="1 1 300px" rang={2}>
        <label className={marche.ville}>
          <span>Ta région</span>
          <select value={region.id} onChange={(e) => choisir(e.target.value)}>
            {liste
              .toSorted((x, y) => x.nom.localeCompare(y.nom, 'fr'))
              .map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nom}
                </option>
              ))}
          </select>
        </label>
        <div className={styles.total} aria-live="polite">
          <GrosChiffre taille={54}>{nombre(region.habitants)}</GrosChiffre>
          <p className={prix.periode}>
            habitants, {rang === 1 ? '1re' : `${rang}e`} sur {liste.length}
          </p>
        </div>
        <Tableau
          titre="Chef-lieu"
          colonne={region.chef_lieu}
          lignes={[
            { nom: 'Habitants en 1998', montant: nombre(region.en_1998) },
            { nom: 'Part du pays', montant: partFine(region.habitants / pays.habitants) },
            { nom: 'Hommes', montant: nombre(region.hommes) },
            { nom: 'Femmes', montant: nombre(region.femmes) },
            { nom: 'Moins de 15 ans', montant: partFine(region.moins_15 / region.habitants) },
            { nom: 'Ménages', montant: nombre(region.menages) },
            { nom: 'Personnes par ménage', montant: nombre(region.taille, 1) },
            { nom: 'Superficie', montant: `${nombre(region.superficie)}${INSECABLE}km²` },
            { nom: 'Habitants au km²', montant: nombre(auKilometre(region)) },
          ]}
        />
        <NotreCalcul p={regions}>
          Au km²{INSECABLE}: les habitants ÷ la superficie.
        </NotreCalcul>
      </Bloc3D>
      <Bloc3D id="regions" fond="#f5b32a" encre="#2b1a2e" flex="1.9 1 480px" rang={3}>
        <h2 id={`${id}-t`}>Régions et districts, du plus peuplé au moins peuplé</h2>
        <ol className={styles.rang} aria-labelledby={`${id}-t`}>
          {liste.map((r) => (
            <li key={r.id} className={r === region ? styles.ici : undefined}>
              <span>{r.nom}</span>
              <b>{nombre(r.habitants)}</b>
              <i aria-hidden="true">
                <i style={{ width: `${(r.habitants / liste[0]!.habitants) * 100}%` }} />
              </i>
            </li>
          ))}
        </ol>
      </Bloc3D>
    </>
  );
}

function Villes({ villes, regions, depart }: Donnees & { depart: string }) {
  const [demande, setDemande] = useState(depart);
  const trouvees = trouverVilles(villes.liste, demande);
  const montrees = trouvees.slice(0, VILLES_MONTREES);
  const noms = new Map(regions.liste.map((r) => [r.id, r.nom]));
  return (
    <Bloc3D id="villes" fond="#b8350f" encre="#ffffff" flex="1 1 100%" rang={4}>
      <label className={`${marche.ville} ${styles.recherche}`}>
        <span>Ta ville</span>
        <input type="search" value={demande} placeholder="Bouaké, Odienné, Tabou…" onChange={(e) => setDemande(e.target.value)} />
      </label>
      <p className={marche.resume} aria-live="polite">
        {!demande.trim()
          ? `Les ${VILLES_MONTREES} plus peuplées, sur ${villes.liste.length}. Chaque nombre réunit la ville et les villages de sa sous-préfecture.`
          : !trouvees.length
            ? 'Aucune sous-préfecture ne porte ce nom. Essaie la ville la plus proche.'
            : trouvees.length > VILLES_MONTREES
              ? `${trouvees.length} résultats, voici les ${VILLES_MONTREES} premiers. Continue d'écrire pour préciser.`
              : `${trouvees.length} résultat${trouvees.length > 1 ? 's' : ''}. Chaque nombre réunit la ville et les villages de sa sous-préfecture.`}
      </p>
      <ul className={styles.villes}>
        {montrees.map((v) => (
          <li key={`${v.region} ${v.nom}`}>
            <span>
              {v.nom}
              <small>{noms.get(v.region)}</small>
            </span>
            <span>
              <b>{nombre(v.habitants)}</b>
              <small>{nombre(v.en_2014)} en 2014</small>
            </span>
          </li>
        ))}
      </ul>
      <Preuve p={villes} />
    </Bloc3D>
  );
}

export default function Population() {
  const donnees = use(lire());
  const [params] = useSearchParams();
  const ville = params.get('ville') ?? '';
  useAncre();
  return (
    <Cadre pleinEcran>
      <title>{`Population · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Qui vit en Côte d'Ivoire{INSECABLE}?</h1>
            <p>Recensement du {jour(donnees.pays.debut)}, le dernier en date.</p>
            <p className={styles.sauts}>
              <a href="#evolution">Voir comment ça change</a>
              <a href="#cultures">Langues et cultures</a>
            </p>
          </div>
          <div className={`${prix.caisses} ${styles.remplies}`}>
            <Pays {...donnees} />
            <Ages {...donnees} />
          </div>
          <div className={`${prix.caisses} ${styles.remplies}`}>
            <Regions {...donnees} />
          </div>
          <div className={prix.caisses}>
            <Villes key={ville} {...donnees} depart={ville} />
          </div>
          <Evolution {...donnees} />
          <Cultures {...donnees} />
        </div>

        <div className={communs.fond}>
          <section id="methode" className={communs.section}>
            <h2>Méthode et sources</h2>
            <div className={communs.explications}>
              <p>
                <b>Le recensement</b>{INSECABLE}: l'institut national de la statistique a compté tous les habitants fin 2021. Nous reprenons ses tableaux définitifs, publiés en 2023. Le pays a grandi depuis, ces nombres sont donc plus petits que ceux d'aujourd'hui.
              </p>
              <p>
                <b>Ménage</b>{INSECABLE}: les personnes qui vivent ensemble et partagent les repas et les dépenses, parentes ou non.
              </p>
              <p>
                <b>Régions</b>{INSECABLE}: le pays en compte 31, plus les districts d'Abidjan et de Yamoussoukro, que nous montrons avec elles. Nous calculons les habitants au km² avec les superficies de City Population.
              </p>
              <p>
                <b>Villes</b>{INSECABLE}: le détail publié s'arrête à la sous-préfecture, qui réunit une ville et ses villages. La ville seule compte donc moins d'habitants. Abidjan réunit ici ses dix communes centrales{INSECABLE}; Anyama, Bingerville, Brofodoumé et Songon sont à part.
              </p>
              <p>
                <b>Âges</b>{INSECABLE}: {nombre(donnees.ages.non_declare)} personnes n'ont pas donné le leur. Le portail du recensement affiche des âges un peu différents. Nous suivons le tableau officiel, dont le total tombe juste.
              </p>
              <p>
                <b>Vivre en ville</b>{INSECABLE}: l'ANStat compte {nombre(donnees.pays.en_ville)} habitants en ville, soit {partFine(donnees.pays.en_ville / donnees.pays.habitants)}. En 2022, la presse avait annoncé 52,5{INSECABLE}%. Nous gardons le document officiel.
              </p>
              <p>
                <b>Espérance de vie</b>{INSECABLE}: l'âge qu'atteindrait en moyenne un enfant né cette année-là, si les conditions de vie ne changeaient plus. Elle est basse quand beaucoup d'enfants meurent très jeunes.
              </p>
              <p>
                <b>Année par année</b>{INSECABLE}: ce sont des estimations des Nations unies, reprises par la Banque mondiale. Elles diffèrent un peu des recensements{INSECABLE}: 60,3{INSECABLE}ans d'espérance de vie en 2021 au lieu de 61,2. Nous calculons le nombre de bébés avec le taux de natalité.
              </p>
              <p>
                <b>Projections</b>{INSECABLE}: le scénario moyen de l'ANStat. Personne ne connaît l'avenir, prends-les comme un ordre de grandeur.
              </p>
              <p>
                <b>Croissance des villes</b>{INSECABLE}: elle s'arrête à 2014, car nous n'avons pas encore le nombre de 2021 pour les villes sans leurs villages. Nous montrons celles qui dépassaient 100{INSECABLE}000 habitants en 2014.
              </p>
              <p>
                <b>Langues</b>{INSECABLE}: une enquête d'Afrobaromètre en janvier 2024, auprès de {nombre(donnees.langues.personnes)} adultes. C'est un ordre de grandeur, pas un comptage. Fin 2021, la même question donnait {nombre(donnees.langues.francais_2021, 1)}{INSECABLE}% pour le français. Nous montrons les langues citées par au moins 1{INSECABLE}% des personnes.
              </p>
              <p>
                <b>Prénoms</b>{INSECABLE}: ceux du jour de naissance chez les Baoulé, donnés à l'identique par trois sites. D'autres sources décalent tout d'un jour, et l'usage change d'un peuple à l'autre. Nous n'avons trouvé aucun classement officiel des prénoms les plus donnés dans le pays.
              </p>
              <p>
                <b>Peuples</b>{INSECABLE}: les cinq groupes du recensement, d'après la réponse de chacun. S'y ajoutent {nombre(donnees.peuples.naturalises)} personnes naturalisées et {nombre(donnees.peuples.sans_precision)} sans précision. Les exemples viennent d'un article de Fraternité Matin et ne citent pas tous les peuples.
              </p>
              <p>
                <b>Religions</b>{INSECABLE}: les parts portent sur les personnes de ce tableau, un peu moins nombreuses que tous les habitants en 2021. Les chrétiens réunissent {nombre(donnees.religions.catholiques)} catholiques et toutes les autres Églises.
              </p>
              <p>
                <b>Nationalités</b>{INSECABLE}: les dix pays les plus représentés parmi ceux que l'ANStat détaille. Une personne née en Côte d'Ivoire peut avoir une autre nationalité. Projet indépendant, sans lien avec les services cités.
              </p>
            </div>
            <ListeSources sources={sourcesDeLaPopulation(donnees)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
