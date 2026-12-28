import { use } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { enMots, estUnCalcul } from '../../domaines/marques';
import { jour, nombre } from '../../domaines/outils';
import { normaliser } from '../../domaines/recherche';
import { CHEMIN_PAYS, cheminComparer, cheminVille, VILLES } from '../../domaines/registre';
import { ouvrirVille, type PageVille } from '../../domaines/villes';
import commune from '../Abidjan/Commune.module.css';
import { Plan } from '../Abidjan/Plan';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import { Figure } from '../Domaine/Figure';
import { ListeSources } from '../ListeSources';
import pays from '../Pays/Pays.module.css';
import communs from '../pratique.module.css';
import { Statistiques } from '../Statistiques';
import { Marque } from '../../ui/Marque';
import styles from './Ville.module.css';

const COURTE = 20;

/** Les quartiers que cite une autre source : ceux qui manquent, et ceux qu'elle écrit autrement. */
function Cites({ page }: { page: PageVille }) {
  const { source, noms } = page.ville.carte.cites;
  const manquants = noms.filter((c) => !c.carte);
  const ecrits = noms.filter((c) => c.carte && normaliser(c.carte) !== normaliser(c.nom));
  const memes = noms.filter((c) => c.carte && !ecrits.includes(c));
  const quartier = (nom: string) => page.ville.quartiers.find((q) => q.nom === nom)!;
  return (
    <section id="a-placer" className={styles.cites}>
      <h2>Les quartiers qui restent à placer</h2>
      <p>
        <a href={source.adresse}>Wikipédia</a> cite {noms.length} quartiers. {nombre(noms.length - manquants.length)} sont sur la carte. OpenStreetMap ne dit pas encore où sont les {manquants.length} autres.
      </p>
      <ul className={styles.manquants}>
        {manquants.map((c) => (
          <li key={c.nom}>{c.nom}</li>
        ))}
      </ul>
      <h3>Le même quartier, écrit autrement</h3>
      <p>Nous avons rapproché ces noms parce qu'ils se ressemblent, ou parce qu'OpenStreetMap donne les deux. Dis-nous si l'un d'eux est faux.</p>
      <ul className={styles.ecritures}>
        {ecrits.map((c) => (
          <li key={c.nom}>
            <Link to={`#${quartier(c.carte!).id}`}>{c.carte}</Link>
            <span>{c.nom}</span>
          </li>
        ))}
      </ul>
      {/* Une liste courte tient à côté du graphique ; une longue ferait doublon avec la carte. */}
      {noms.length <= COURTE && (
        <>
          <h3>Déjà sur la carte</h3>
          <ul className={styles.places}>
            {memes.map((c) => (
              <li key={c.nom}>
                <Link to={`#${quartier(c.carte!).id}`}>{c.carte}</Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function Contenu({ page }: { page: PageVille }) {
  const { ville, faits, themes, listes, croissance, sources } = page;
  const { carte } = ville;
  const [params, setParams] = useSearchParams();
  const aller = useNavigate();
  const choisir = (id: string) =>
    setParams(
      (avant) => {
        avant.set('chiffre', id);
        return avant;
      },
      { replace: true, preventScrollReset: true },
    );
  return (
    <>
      <title>{`${carte.nom}, quartier par quartier · ${NOM_SITE}`}</title>
      <main>
        <div className={commune.ouverture}>
          <div className={commune.tete}>
            <h1>{carte.nom}</h1>
            <div>
              <Link to={cheminComparer('villes', carte.id)}>Compare</Link>
              <Link to={`${CHEMIN_PAYS}/${carte.region}`}>{carte.region === carte.id ? 'Tout le district' : 'Toute la région'}</Link>
              {VILLES.length > 1 && (
                <select aria-label="Change de ville" value={carte.id} onChange={(e) => void aller(cheminVille(e.target.value))}>
                  {VILLES.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.nom}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
          <ul className={commune.chiffres} aria-label={`${carte.nom} en chiffres`}>
            {faits.map((f) => (
              <li key={f.id} id={f.id}>
                <strong>{f.valeur}</strong>
                <span>{f.nom}</span>
                <small>{f.detail}</small>
                {estUnCalcul(f.source) && <Marque />}
              </li>
            ))}
          </ul>
          <p className={commune.sources}>Sources. {faits.map((f) => `${f.sujet}${INSECABLE}: ${enMots(f.source)}, ${jour(f.date)}`).join('. ')}.</p>
        </div>
        <div className={commune.fond}>
          <div className={commune.corps}>
            <Plan
              carte={carte}
              donnees={ville}
              commune={ville.commune}
              listes={listes}
              decor={ville.decor}
              reste={ville.commune.nonPlaces.length > 0 ? `Wikipédia cite aussi ${ville.commune.nonPlaces.join(', ')}. La carte ne les place pas encore.` : null}
              chemin={() => cheminVille(carte.id)}
            />

            <Statistiques nom={carte.nom} themes={themes} choix={params.get('chiffre')} choisir={choisir} />

            <div className={styles.bas}>
              <Cites page={page} />
              {croissance && <Figure s={croissance} />}
            </div>

            <section id="methode" className={pays.methode}>
              <h2>Méthode</h2>
              <div className={`${communs.explications} ${pays.trois}`}>
                <p>
                  <b>La carte.</b> Les quartiers et les lieux viennent d'OpenStreetMap ({carte.licence}), extrait du {jour(carte.date)}. Un contour relevé a été dessiné par quelqu'un. Une zone approximative réunit les pâtés de maisons proches d'un point, à 800 m au plus. Aucune de ces limites n'est officielle.
                </p>
                <p>
                  <b>Les quartiers placés par leurs lieux.</b> {nombre(ville.quartiers.filter((q) => q.appuis).length)} quartiers n'ont pas de point à eux. Nous les avons mis au milieu d'au moins deux lieux publics qui portent leur nom, comme une école ou un marché. Leur fiche dit lesquels.
                </p>
                <p>
                  <b>Les listes.</b> Elles ne sont pas complètes et rien n'a encore été vérifié sur place. Les cabinets et les soins traditionnels n'y sont pas. Le registre officiel et la carte ne comptent pas toujours les mêmes pharmacies{INSECABLE}: chacun a ses oublis.
                </p>
              </div>
              <ListeSources sources={sources} />
            </section>
          </div>
        </div>
        <Contribuer />
      </main>
    </>
  );
}

/** Une grande ville : sa carte, ses quartiers, ses lieux, et ses chiffres comparés à ceux des autres. */
export default function Ville() {
  const page = use(ouvrirVille(useParams().adresse ?? ''));
  if (!page) return <Navigate to={CHEMIN_PAYS} replace />;
  return (
    <Cadre pleinEcran>
      <Entete />
      <Contenu page={page} />
    </Cadre>
  );
}
