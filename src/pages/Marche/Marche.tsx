import { use, useId, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { LIENS } from '../../config';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { PreuvePrix, PrixMarche, ReleveMarche } from '../../data/types';
import { VILLE_PAR_DEFAUT, ancien, classer, fourchette, lieux, semaine } from '../../domaines/marche';
import { francs, jour, nombre } from '../../domaines/outils';
import { Bloc3D } from '../../ui/Bloc3D';
import { Lien } from '../../ui/Lien';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import { ListeSources } from '../ListeSources';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import communs from '../pratique.module.css';
import { sourcesDuMarche } from '../sources';
import { Tableau } from '../Tableau';
import styles from './Marche.module.css';

let lecture: Promise<PrixMarche> | null = null;
const lire = () => (lecture ??= charger('prix-marche'));

/** Abidjan est à l'heure universelle. */
const aujourdhui = () => new Date().toISOString().slice(0, 10);

/** Le bulletin de la semaine : ta ville d'un côté, toutes les villes de l'autre. */
function Bulletin({ b }: { b: PrixMarche['bulletin'] }) {
  const id = useId();
  const { hash } = useLocation();
  const naviguer = useNavigate();
  const [choix, setChoix] = useState(b.produits[0]!.id);
  const ville = b.villes.find((v) => v.id === hash.slice(1)) ?? b.villes.find((v) => v.id === VILLE_PAR_DEFAUT)!;
  const produit = b.produits.find((p) => p.id === choix)!;
  const rang = classer(b.villes, produit);
  const bas = rang[0]!.moyen;
  const haut = rang.at(-1)!.moyen;
  const noms = (montant: number) => lieux(rang.filter((v) => v.moyen === montant).map((v) => v.nom));
  const absentes = b.villes.filter((v) => !produit.prix[v.id]).map((v) => v.nom);
  return (
    <>
      <Bloc3D id="villes" fond="#0f7a4c" encre="#ffffff" flex="1 1 320px" rang={0}>
        <label className={styles.ville}>
          <span>Ta ville</span>
          <select value={ville.id} onChange={(e) => void naviguer(`#${e.target.value}`, { replace: true, preventScrollReset: true })}>
            {b.villes
              .toSorted((x, y) => x.nom.localeCompare(y.nom, 'fr'))
              .map((v) => (
                <option key={v.id} value={v.id}>
                  {v.nom}
                </option>
              ))}
          </select>
        </label>
        <table className={styles.produits}>
          <caption>Prix moyen du kilo. Touche un produit pour comparer les villes.</caption>
          <tbody>
            {b.produits.map((p) => {
              const ici = p.prix[ville.id];
              return (
                <tr key={p.id}>
                  <th scope="row">
                    <button type="button" aria-pressed={p.id === choix} onClick={() => setChoix(p.id)}>
                      {p.nom}
                      {p.precision && <small> {p.precision}</small>}
                    </button>
                  </th>
                  <td>
                    {ici ? francs(ici[2]) : 'n.d.'}
                    {ici && ici[0] !== ici[1] && <small>{fourchette(ici[0], ici[1])}</small>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <Preuve p={b} />
      </Bloc3D>
      <Bloc3D id="comparer" fond="#f5b32a" encre="#2b1a2e" flex="1.9 1 480px" rang={1}>
        <h2 id={`${id}-t`}>{produit.nom}, ville par ville</h2>
        <p className={styles.resume} aria-live="polite">
          Le moins cher{INSECABLE}: {francs(bas)} {noms(bas)}. Le plus cher{INSECABLE}: {francs(haut)} {noms(haut)}.
        </p>
        <ol className={styles.rang} aria-labelledby={`${id}-t`}>
          {rang.map((v) => (
            <li key={v.id} className={v.id === ville.id ? styles.ici : undefined} title={v.mini === v.maxi ? undefined : `${v.nom}, ${fourchette(v.mini, v.maxi)}`}>
              <span>{v.nom}</span>
              <i aria-hidden="true">
                <i style={{ width: `${(v.moyen / haut) * 100}%` }} />
              </i>
              <b>{francs(v.moyen)}</b>
            </li>
          ))}
        </ol>
        {absentes.length > 0 && <p className={styles.absentes}>Pas de prix cette semaine{INSECABLE}: {absentes.join(', ')}.</p>}
      </Bloc3D>
    </>
  );
}

const SurPlace = ({ liste }: { liste: PreuvePrix & { releves: ReleveMarche[] } }) => (
  <>
    <p className={prix.periode}>Relevé le {jour(liste.releves[0]!.date)}</p>
    <Tableau titre="Lieu" colonne={`Le ${liste.releves[0]!.unite}`} lignes={liste.releves.map((r) => ({ nom: r.lieu, montant: r.montant }))} />
    <Preuve p={liste} />
  </>
);

export default function Marche() {
  const marche = use(lire());
  useAncre();
  const { bulletin, pain, huile_raffinee: raffinee, huile_rouge: rouge, attieke } = marche;
  return (
    <Cadre pleinEcran>
      <title>{`Prix du marché · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Combien au marché{INSECABLE}?</h1>
            {ancien(bulletin.fin, aujourdhui()) ? (
              <p className={prix.perime}>Relevés {semaine(bulletin.debut, bulletin.fin)}. Les prix ont pu changer.</p>
            ) : (
              <p>Relevés {semaine(bulletin.debut, bulletin.fin)}, dans {bulletin.villes.length} villes.</p>
            )}
          </div>
          <div className={`${prix.caisses} ${styles.caisses}`}>
            <Bulletin b={bulletin} />
          </div>
          <div className={`${prix.caisses} ${styles.caisses}`}>
            <Bloc3D id="pain" fond="#b8350f" encre="#ffffff" flex="1 1 220px" rang={2}>
              <h2>Pain</h2>
              <p className={prix.periode}>Prix fixé, partout dans le pays</p>
              <Tableau titre="Baguette" colonne="Prix" lignes={pain.baguettes.map((b) => ({ nom: `${b.grammes}${INSECABLE}g`, montant: b.montant }))} />
              <Preuve p={pain} />
            </Bloc3D>
            <Bloc3D id="huile" fond="#1f57a4" encre="#ffffff" flex="1 1 220px" rang={3}>
              <h2>Huile raffinée</h2>
              <p className={prix.periode}>Prix maximum de 2022, à confirmer</p>
              <Tableau titre="Bouteille" colonne="Au plus" lignes={raffinee.bouteilles.map((b) => ({ nom: `${nombre(b.litres, 1)}${INSECABLE}L`, montant: b.montant }))} />
              <Preuve p={raffinee} />
            </Bloc3D>
            <Bloc3D id="huile-rouge" fond="#8f2a4a" encre="#ffffff" flex="1 1 220px" rang={4}>
              <h2>Huile rouge</h2>
              <SurPlace liste={rouge} />
            </Bloc3D>
            <Bloc3D id="attieke" fond="#6d3a83" encre="#ffffff" flex="1 1 220px" rang={5}>
              <h2>Attiéké</h2>
              {attieke ? (
                <SurPlace liste={attieke} />
              ) : (
                <>
                  <p className={styles.inconnu}>
                    <strong>n.d.</strong>
                  </p>
                  <p>Aucun relevé officiel ne donne son prix. Tu en achètes{INSECABLE}? Dis-nous le prix, la quantité, le marché et la date.</p>
                  <p>
                    <Lien vers={LIENS.ajouterDonnee} className={styles.envoyer}>
                      Donner un prix
                    </Lien>
                  </p>
                </>
              )}
            </Bloc3D>
          </div>
        </div>

        <div className={communs.fond}>
          <section id="methode" className={communs.section}>
            <h2>Méthode et sources</h2>
            <div className={communs.explications}>
              <p>
                <b>Prix au kilo</b>{INSECABLE}: chaque semaine, l'OCPV, un service du ministère du Commerce, relève les prix sur les marchés. Nous reprenons son prix moyen, avec le plus bas et le plus haut. Pour Abidjan, il réunit plusieurs marchés du district. Le riz importé est celui de grande consommation.
              </p>
              <p>
                <b>Une seule source</b>{INSECABLE}: d'autres relevés donnent parfois des prix différents dans la même ville. Prends ces chiffres comme un repère, pas comme le prix exact de ton marché.
              </p>
              <p>
                <b>Un prix écarté</b>{INSECABLE}: le bulletin donne la tomate de 1{INSECABLE}300 à 13{INSECABLE}000{INSECABLE}F à Aboisso. C'est sans doute une faute de frappe, nous écrivons n.d.
              </p>
              <p>
                <b>Pain</b>{INSECABLE}: 150{INSECABLE}F la baguette de 174{INSECABLE}g et 200{INSECABLE}F celle de 232{INSECABLE}g, depuis 2022. Ces prix ont été rappelés en août 2026, pendant un contrôle à Cocody.
              </p>
              <p>
                <b>Huile raffinée</b>{INSECABLE}: les montants viennent de la grille de l'État et de la presse de 2022. Le plafond existe toujours en 2026, mais nous n'avons pas trouvé de grille plus récente.
              </p>
              <p>
                <b>On te vend plus cher que le maximum{INSECABLE}?</b> Le ministère du Commerce répond gratuitement au 1343. Nous n'avons vérifié aucun prix sur place. Projet indépendant, sans lien avec les services cités.
              </p>
            </div>
            <ListeSources sources={sourcesDuMarche(marche)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
