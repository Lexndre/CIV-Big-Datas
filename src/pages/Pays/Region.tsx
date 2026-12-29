import { use } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { CartePays } from '../../carte/CartePays';
import { cheminLieu, ouvrirPays, signe, type Lieu, type Pays } from '../../carte/pays';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { LIEUX_CHEZ_TOI } from '../../contenu/lieux-chez-toi';
import { enMots, estUnCalcul } from '../../domaines/marques';
import { jour, nombre } from '../../domaines/outils';
import { districtDe } from '../../domaines/pays';
import { enEntier, lireRegions, ouvrirRegion, type Etablissement, type PageRegion } from '../../domaines/regions';
import { CHEMIN_ABIDJAN, CHEMIN_PAYS, cheminComparer, cheminVille, VILLES } from '../../domaines/registre';
import { CestChezToi } from '../../ui/CestChezToi';
import { Marque } from '../../ui/Marque';
import abidjan from '../Abidjan/Abidjan.module.css';
import commune from '../Abidjan/Commune.module.css';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import { ListeSources } from '../ListeSources';
import communs from '../pratique.module.css';
import { sourcesDesRegions } from '../sources';
import { Statistiques } from '../Statistiques';
import styles from './Pays.module.css';

const Etablissements = ({ titre, liste }: { titre: string; liste: readonly Etablissement[] }) =>
  liste.length > 0 && (
    <>
      <h3>
        {titre} <small>{liste.length}</small>
      </h3>
      <ul className={styles.etablissements}>
        {liste.map((e) => (
          <li key={e.id}>
            <span>
              {e.nom}
              <small>
                {e.detail}, confiance {e.fiabilite}
              </small>
            </span>
          </li>
        ))}
      </ul>
    </>
  );

/** Les départements de la région, ou celui qu'on a choisi. */
function Panneau({ page, choisi, choisir }: { page: PageRegion; choisi: Lieu | null; choisir: (l: Lieu | null) => void }) {
  const { region, sousPrefectures, hopitaux, magasins } = page;
  const seul = region.enfants.length === 1 ? region.enfants[0]! : null;
  const montre = choisi ?? seul;
  const ici = (e: Etablissement) => !montre || e.departement === montre.id;
  const villages = montre && sousPrefectures.get(montre.id)!;
  const villes = VILLES.filter((v) => v.region === region.id && (!montre || v.departement === montre.id));
  return (
    <>
      {choisi && !seul && (
        <button type="button" className={commune.retour} onClick={() => choisir(null)}>
          Reviens à toute la région
        </button>
      )}
      <div className={styles.fiche}>
        {montre && villages ? (
          <>
            <h2 className={styles.titre}>{montre.nom}</h2>
            <p className={styles.unite}>Département</p>
            <p className={styles.habitants}>
              <strong>{nombre(montre.habitants)}</strong> habitants
            </p>
            {!seul && (
              <dl className={styles.lignes}>
                <div>
                  <dt>Depuis 2014</dt>
                  <dd>{signe(Math.round((montre.habitants / montre.en_2014 - 1) * 100))}</dd>
                </div>
                <div>
                  <dt>Superficie</dt>
                  <dd>
                    {nombre(montre.superficie)}
                    {INSECABLE}km²
                  </dd>
                </div>
                <div>
                  <dt>Habitants au km²</dt>
                  <dd>{nombre(montre.habitants / montre.superficie)}</dd>
                </div>
              </dl>
            )}
            <h3>
              {villages.length > 1 ? 'Sous-préfectures' : 'Sous-préfecture'} <small>{villages.length}</small>
            </h3>
            <ul className={styles.etablissements}>
              {villages.map((v) => (
                <li key={v.nom}>
                  <span>{v.nom}</span>
                  <b>{nombre(v.habitants)}</b>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            <h2 className={styles.titre}>{region.enfants.length} départements</h2>
            <p className={styles.unite}>Touche un département pour voir ses villes.</p>
            <ol className={`${styles.liste} ${styles.courte}`}>
              {region.enfants.map((d) => (
                <li key={d.id}>
                  <button type="button" onClick={() => choisir(d)}>
                    <span>{d.nom}</span> <b>{nombre(d.habitants)}</b>
                    <i aria-hidden="true">
                      <i style={{ transform: `scaleX(${d.habitants / region.enfants[0]!.habitants})` }} />
                    </i>
                  </button>
                </li>
              ))}
            </ol>
          </>
        )}
        {villes.map((v) => (
          <p key={v.id} className={styles.suite}>
            <Link to={cheminVille(v.id)}>Entre dans {v.nom}, quartier par quartier</Link>
          </p>
        ))}
        {region.id === 'abidjan' ? (
          <p className={styles.suite}>
            <Link to={CHEMIN_ABIDJAN}>Communes, quartiers, hôpitaux : ouvre la carte d'Abidjan</Link>
          </p>
        ) : (
          <>
            <Etablissements titre="Hôpitaux et cliniques" liste={hopitaux.filter(ici)} />
            <Etablissements titre="Supermarchés" liste={magasins.filter(ici)} />
            {!hopitaux.some(ici) && <p className={styles.note}>Aucun hôpital ni clinique dans notre liste pour le moment. Elle n'est pas complète.</p>}
          </>
        )}
      </div>
    </>
  );
}

function Contenu({ page, pays }: { page: PageRegion; pays: Pays }) {
  const { region, faits, themes } = page;
  const [params, setParams] = useSearchParams();
  const aller = useNavigate();
  useAncre();
  const choisi = region.enfants.find((d) => d.id === params.get('departement')) ?? null;
  const changer = (cle: string, valeur: string | null) =>
    setParams(
      (avant) => {
        if (valeur) avant.set(cle, valeur);
        else avant.delete(cle);
        return avant;
      },
      { replace: true, preventScrollReset: true },
    );
  const choisir = (l: Lieu | null) => {
    if (l?.niveau === 'regions') return void aller(cheminLieu(l));
    changer('departement', l?.id ?? null);
  };
  // En changeant de région, on garde le chiffre qu'on compare.
  // On le lit dans l'adresse au moment du choix : la page peut avoir un instant de retard sur elle.
  const vers = (id: string) => {
    const garde = new URLSearchParams(window.location.search).get('chiffre');
    return `${CHEMIN_PAYS}/${id}${garde ? `?chiffre=${garde}` : ''}`;
  };
  const district = districtDe(region);
  return (
    <>
      <title>{`${enEntier(region)} · ${NOM_SITE}`}</title>
      <main>
        <div className={commune.ouverture}>
          <div className={commune.tete}>
            <h1>
              <i className={abidjan.pastille} style={{ background: region.couleur }} />
              {region.nom}
            </h1>
            <div>
              {LIEUX_CHEZ_TOI.some((l) => l.id === region.id) && <CestChezToi id={region.id} />}
              <Link to={cheminComparer('regions', region.id)}>Compare</Link>
              <Link to={`${CHEMIN_PAYS}?lieu=${region.id}`}>Toute la carte du pays</Link>
              <select aria-label="Change de région" value={region.id} onChange={(e) => void aller(vers(e.target.value))}>
                {pays.lieux.regions
                  .toSorted((a, b) => a.nom.localeCompare(b.nom, 'fr'))
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.nom}
                    </option>
                  ))}
              </select>
            </div>
          </div>
          <ul className={commune.chiffres} aria-label={`${region.nom} en chiffres`}>
            {faits.map((f) => (
              <li key={f.id} id={f.id}>
                <strong>{f.valeur}</strong>
                <span>{f.nom}</span>
                <small>{f.detail}</small>
                {estUnCalcul(f.source) && <Marque />}
              </li>
            ))}
          </ul>
          <p className={commune.sources}>Sources. {faits.map((f) => `${f.sujet}${INSECABLE}: ${enMots(f.source)}${f.date ? `, ${jour(f.date)}` : ''}`).join('. ')}.</p>
        </div>
        <div className={commune.fond}>
          <div className={commune.corps}>
            <section className={commune.plan} aria-label="Carte et lieux">
              <CartePays key={region.id} pays={pays} niveau="departements" mesure={null} choisi={choisi} foyer={region} onChoisir={choisir} />
              <div className={commune.panneau} aria-live="polite">
                <Panneau key={region.id + (choisi?.id ?? '')} page={page} choisi={choisi} choisir={choisir} />
              </div>
            </section>

            <Statistiques nom={region.nom} themes={themes} choix={params.get('chiffre')} choisir={(id) => changer('chiffre', id)} />

            <section id="methode" className={styles.methode}>
              <h2>Méthode</h2>
              <div className={`${communs.explications} ${styles.trois}`}>
                <p>
                  <b>Le découpage.</b>{' '}
                  {region.sorte === 'Région'
                    ? `Cette région est dans le district ${district.nom}, avec ${district.enfants.length === 2 ? 'une autre' : `${['deux', 'trois'][district.enfants.length - 3]} autres`}. Ce district n'a plus d'administration à lui depuis janvier 2026.`
                    : `${region.nom} est un district autonome${INSECABLE}: il ne fait partie d'aucune région. Nous le comparons quand même aux 31 régions.`}
                </p>
                <p>
                  <b>Les rangs.</b> Le premier est toujours le plus grand nombre, même quand ce n'est pas le mieux. « n.d. » veut dire que la source ne donne pas de chiffre.
                </p>
                <p>
                  <b>Les listes de lieux.</b> Elles ne sont pas complètes, et rien n'a encore été vérifié sur place. Leurs sources sont sur la page <Link to="/sante">Santé</Link> pour les hôpitaux, <Link to="/pharmacies">Pharmacies</Link> pour les pharmacies et <Link to="/supermarches">Supermarchés</Link> pour les magasins. La lettre dit si on peut s'y fier{INSECABLE}: A vu sur le terrain, B deux sources, C une source, D ancien ou douteux.
                </p>
              </div>
              <ListeSources sources={sourcesDesRegions(use(lireRegions()))} />
            </section>
          </div>
        </div>
        <Contribuer />
      </main>
    </>
  );
}

/** La fiche d'une région : sa carte, ses départements, et ses chiffres comparés à ceux des autres. */
export default function Region() {
  const page = use(ouvrirRegion(useParams().adresse ?? ''));
  const pays = use(ouvrirPays());
  if (!page) return <Navigate to={CHEMIN_PAYS} replace />;
  return (
    <Cadre pleinEcran>
      <Entete />
      <Contenu page={page} pays={pays} />
    </Cadre>
  );
}
