import { use, useDeferredValue, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { chezToiDans, useChezToi } from '../../app/useChezToi';
import { CartePays } from '../../carte/CartePays';
import { cheminLieu, MESURES_PAYS, NIVEAUX, nomDeTranche, ouvrirPays, signe, type Lieu, type MesurePays, type Niveau, type Pays as Donnees } from '../../carte/pays';
import { TEINTES } from '../../carte/teintes';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { nombre, rang } from '../../domaines/outils';
import { faitsDuPays, listesDuPays } from '../../domaines/pays';
import { normaliser } from '../../domaines/recherche';
import { CHEMIN_ABIDJAN, cheminVille, VILLES } from '../../domaines/registre';
import { Listes } from '../../ui/Listes';
import { PetitesDonnees } from '../../ui/PetitesDonnees';
import commune from '../Abidjan/Commune.module.css';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import { ListeSources } from '../ListeSources';
import communs from '../pratique.module.css';
import { Preuve } from '../Preuve';
import { sourcesDuPays } from '../sources';
import styles from './Pays.module.css';

const HABITANTS = MESURES_PAYS[0]!;

interface Aller {
  niveau: Niveau;
  lieu?: string;
}

/** Tous les lieux d'un niveau, du plus grand chiffre au plus petit. */
function Classement({ lieux, mesure, titre, choisir }: { lieux: readonly Lieu[]; mesure: MesurePays; titre: string; choisir: (l: Lieu) => void }) {
  const [texte, setTexte] = useState('');
  const cherche = normaliser(useDeferredValue(texte));
  const ordre = lieux.toSorted((a, b) => mesure.valeur(b) - mesure.valeur(a) || b.habitants - a.habitants);
  const max = Math.max(...lieux.map((l) => Math.abs(mesure.valeur(l))));
  const montres = ordre.filter((l) => normaliser(`${l.nom} ${l.chef_lieu ?? ''}`).includes(cherche));
  return (
    <>
      <h2 className={styles.titre}>{titre}</h2>
      <p className={styles.unite}>{mesure.unite}</p>
      <input type="search" className={styles.recherche} aria-label="Cherche un nom" placeholder="Cherche un nom" value={texte} onChange={(e) => setTexte(e.target.value)} />
      <ol className={styles.liste}>
        {montres.map((l) => (
          <li key={l.cle}>
            <button type="button" onClick={() => choisir(l)}>
              <span>{l.nom}</span> <b>{mesure.ecrire(mesure.valeur(l))}</b>
              <i aria-hidden="true">
                <i style={{ transform: `scaleX(${Math.abs(mesure.valeur(l)) / max})` }} />
              </i>
            </button>
          </li>
        ))}
        {!montres.length && <li className={styles.vide}>Rien trouvé. Essaie un autre mot, ou un autre découpage.</li>}
      </ol>
    </>
  );
}

function Fiche({ l, pays, choisir }: { l: Lieu; pays: Donnees; choisir: (l: Lieu | null) => void }) {
  const { un } = NIVEAUX.find((n) => n.id === l.niveau)!;
  const freres = pays.lieux[l.niveau].length;
  const dessous = NIVEAUX[NIVEAUX.findIndex((n) => n.id === l.niveau) + 1];
  const supprime = l.niveau === 'districts' && pays.decoupage.districts.find((d) => d.id === l.id)!.supprime_le;
  const villages = l.niveau === 'departements' ? pays.decoupage.departements.find((d) => d.id === l.id)!.sous_prefectures : [];
  const lignes = [
    { nom: 'Rang', valeur: `${rang(l.rang).replace('1re', un === 'Région' ? '1re' : '1er')} sur ${freres}` },
    { nom: 'Depuis 2014', valeur: signe(Math.round((l.habitants / l.en_2014 - 1) * 100)) },
    { nom: 'Superficie', valeur: `${nombre(l.superficie)}${INSECABLE}km²` },
    { nom: 'Habitants au km²', valeur: nombre(l.habitants / l.superficie) },
    ...(l.chef_lieu ? [{ nom: 'Chef-lieu', valeur: l.chef_lieu }] : []),
  ];
  return (
    <>
      <button type="button" className={commune.retour} onClick={() => choisir(null)}>
        Reviens à la liste
      </button>
      <div className={styles.fiche}>
        <h2 className={styles.titre}>{l.nom}</h2>
        <p className={styles.unite}>
          {l.sorte}
          {l.parent && l.parent.nom !== l.nom && (
            <>
              {l.parent.niveau === 'regions' ? ', région ' : ', district '}
              <button type="button" className={styles.lien} onClick={() => choisir(l.parent)}>
                {l.parent.nom}
              </button>
            </>
          )}
        </p>
        <p className={styles.habitants}>
          <strong>{nombre(l.habitants)}</strong> habitants
        </p>
        <dl className={styles.lignes}>
          {lignes.map((x) => (
            <div key={x.nom}>
              <dt>{x.nom}</dt>
              <dd>{x.valeur}</dd>
            </div>
          ))}
        </dl>
        {supprime && <p className={styles.note}>Ce district n'a plus d'administration à lui depuis janvier 2026. Il sert encore à regrouper les régions.</p>}
        {dessous && l.enfants.some((e) => e.nom !== l.nom) && (
          <>
            <h3>{l.enfants.length > 1 ? `${l.enfants.length} ${dessous.nom.toLowerCase()}` : dessous.un}</h3>
            <ul className={styles.enfants}>
              {l.enfants.map((e) => (
                <li key={e.cle}>
                  <button type="button" onClick={() => choisir(e)}>
                    {e.nom} <b>{nombre(e.habitants)}</b>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        {villages.length > 0 && (
          <>
            <h3>{villages.length > 1 ? `${villages.length} sous-préfectures` : 'Une sous-préfecture'}</h3>
            <p className={styles.note}>{villages.join(', ')}.</p>
          </>
        )}
        {l.niveau !== 'districts' && (
          <p className={styles.suite}>
            <Link to={cheminLieu(l)}>{l.niveau === 'regions' ? 'Ouvre la fiche complète' : 'Vois ses villes et ses hôpitaux'}</Link>
          </p>
        )}
        {VILLES.filter((v) => v[l.niveau === 'departements' ? 'departement' : 'region'] === l.id).map((v) => (
          <p key={v.id} className={styles.suite}>
            <Link to={cheminVille(v.id)}>Entre dans {v.nom}, quartier par quartier</Link>
          </p>
        ))}
        {l.id === 'abidjan' && (
          <p className={styles.suite}>
            <Link to={CHEMIN_ABIDJAN}>Entre dans Abidjan, quartier par quartier</Link>
          </p>
        )}
        <div className={styles.preuve}>
          <Preuve p={pays.population} />
        </div>
      </div>
    </>
  );
}

/** La carte du pays : districts, régions et départements. */
export default function Pays() {
  const pays = use(ouvrirPays());
  const [params, setParams] = useSearchParams();
  const niveau = NIVEAUX.find((n) => n.id === params.get('niveau'))?.id ?? 'regions';
  const mesure = MESURES_PAYS.find((m) => m.id === params.get('couleur')) ?? null;
  const lieux = pays.lieux[niveau];
  const chezMoi = useChezToi();
  // « Chez toi » s'ouvre en premier. Le fermer laisse un `lieu` vide dans l'adresse.
  const choisi = lieux.find((l) => l.id === params.get('lieu')) ?? (params.has('lieu') || params.has('niveau') ? null : (chezToiDans(chezMoi, lieux) ?? null));
  const listes = useMemo(() => listesDuPays(pays), [pays]);
  const faits = useMemo(() => faitsDuPays(pays), [pays]);
  const { nom } = NIVEAUX.find((n) => n.id === niveau)!;
  useAncre();

  const changer = (suite: Record<string, string | null>) =>
    setParams(
      (avant) => {
        for (const [cle, valeur] of Object.entries(suite)) {
          if (valeur || (cle === 'lieu' && chezMoi)) avant.set(cle, valeur ?? '');
          else avant.delete(cle);
        }
        return avant;
      },
      { replace: true, preventScrollReset: true },
    );
  const aller = ({ niveau: n, lieu = '' }: Aller) => changer({ niveau: n, lieu });
  const choisir = (l: Lieu | null) => aller(l ? { niveau: l.niveau, lieu: l.id } : { niveau });

  return (
    <Cadre pleinEcran>
      <title>{`Carte de la Côte d'Ivoire · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={commune.ouverture}>
          <div className={commune.tete}>
            <h1>La Côte d'Ivoire, région par région</h1>
            <div>
              <Link to={CHEMIN_ABIDJAN}>Les quartiers d'Abidjan</Link>
              {VILLES.map((v) => (
                <Link key={v.id} to={cheminVille(v.id)}>
                  Les quartiers de {v.nom}
                </Link>
              ))}
              <Link to="/villes">San-Pédro, Korhogo, Daloa et Man</Link>
            </div>
          </div>
        </div>
        <div className={commune.fond}>
          <div className={commune.corps}>
            <section id="carte" aria-label="Carte et lieux">
              <div className={styles.reglages}>
                <div role="group" aria-label="Découpage">
                  {NIVEAUX.map((n) => (
                    <button key={n.id} type="button" aria-pressed={n.id === niveau} onClick={() => aller({ niveau: n.id })}>
                      {n.nom} <small>{pays.lieux[n.id].length}</small>
                    </button>
                  ))}
                </div>
                <div role="group" aria-label="Couleurs">
                  {[null, ...MESURES_PAYS].map((m) => (
                    <button key={m?.id ?? 'district'} type="button" aria-pressed={m === mesure} onClick={() => changer({ couleur: m?.id ?? null })}>
                      {m?.nom ?? 'Par district'}
                    </button>
                  ))}
                </div>
              </div>
              <div className={`${commune.plan} ${styles.plan}`}>
                <div className={styles.carte}>
                  <CartePays pays={pays} niveau={niveau} mesure={mesure} choisi={choisi} onChoisir={choisir} />
                  {mesure && (
                    <div className={styles.legende}>
                      <p>{mesure.unite}</p>
                      <ul aria-label="Légende">
                        {TEINTES.map((t, i) => (
                          <li key={t}>
                            <i style={{ background: t }} />
                            {nomDeTranche(mesure, niveau, i)}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
                <div className={commune.panneau} aria-live="polite">
                  {choisi ? <Fiche key={choisi.cle} l={choisi} pays={pays} choisir={choisir} /> : <Classement key={niveau} lieux={lieux} mesure={mesure ?? HABITANTS} titre={`${lieux.length} ${nom.toLowerCase()}`} choisir={choisir} />}
                </div>
              </div>
            </section>
          </div>

          <section id="details" className={communs.section}>
            <h2>Tous les lieux du pays</h2>
            <Listes key={niveau} ouverte={niveau} listes={listes} />
          </section>

          <section id="petites-donnees" className={communs.section}>
            <h2>Les petites données</h2>
            <PetitesDonnees faits={faits} />
          </section>

          <section id="methode" className={communs.section}>
            <h2>Méthode</h2>
            <div className={communs.explications}>
              <p>
                <b>Trois découpages.</b> Le pays compte 31{INSECABLE}régions, plus Abidjan et Yamoussoukro, qui sont des districts autonomes. Les régions se partagent en départements, et les départements en sous-préfectures.
              </p>
              <p>
                <b>Les districts ont changé.</b> Douze districts autonomes, créés en 2021, ont été supprimés par un décret du 7{INSECABLE}janvier 2026. Nous gardons leurs limites pour regrouper les régions.
              </p>
              <p>
                <b>111 départements.</b> Le fichier de l'ONU en dessine 108. Nous avons ajouté ceux créés en 2020, Ouellé, Bonon et Gohitafla, en réunissant leurs sous-préfectures.
              </p>
              <p>
                <b>Des limites simplifiées.</b> Pour rester légère, la carte s'écarte du tracé d'origine d'environ 500{INSECABLE}m au plus. Elle ne règle aucune question de terrain ou de frontière.
              </p>
              <p>
                <b>Les habitants.</b> Ceux d'un département sont l'addition de ses sous-préfectures, aux recensements de 2014 et de 2021. Nous n'avons pas trouvé pourquoi certains baissent.
              </p>
              <p>
                <b>Le décor.</b> Les palmiers, le port, la basilique et la côte des pays voisins aident à se repérer. Ils ne sont pas à l'échelle.
              </p>
            </div>
            <ListeSources sources={sourcesDuPays(pays.decoupage, pays.population)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
