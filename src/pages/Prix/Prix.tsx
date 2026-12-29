import { use } from 'react';
import { LIENS } from '../../config';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { PrixMarche, PrixOfficiels } from '../../data/types';
import { ancien, semaine } from '../../domaines/marche';
import { francs, nombre } from '../../domaines/outils';
import { mois } from '../../domaines/prix';
import { Bloc3D } from '../../ui/Bloc3D';
import { Lien } from '../../ui/Lien';
import { Bulletin, SurPlace } from '../Marche/Marche';
import auMarche from '../Marche/Marche.module.css';
import { PageSujet, Rangee } from '../PageSujet';
import { Preuve } from '../Preuve';
import { sourcesDesCourses } from '../sources';
import { Tableau } from '../Tableau';
import { Periode } from './Periode';
import styles from './Prix.module.css';

let lecture: Promise<[PrixMarche, PrixOfficiels]> | null = null;
const lire = () => (lecture ??= Promise.all([charger('prix-marche'), charger('prix-officiels')]));

/** Abidjan est à l'heure universelle. */
const aujourdhui = () => new Date().toISOString().slice(0, 10);

const nomDuMois = (date: string) => mois(date).split(' ')[0]!;

function Carburant({ carburant }: PrixOfficiels) {
  const dates = carburant.produits[0]!.historique.map((h) => h.depuis);
  return (
    <Bloc3D id="carburant" fond="#b8350f" encre="#ffffff" flex="1.35 1 330px" rang={0}>
      <h2>Carburant</h2>
      <Periode p={carburant} />
      <table className={styles.carburant}>
        <thead>
          <tr>
            <th scope="col">Le litre</th>
            {dates.map((d, i) => (
              <th key={d} scope="col">
                {i === dates.length - 1 ? `Depuis ${nomDuMois(d)}` : nomDuMois(d)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {carburant.produits.map((p) => (
            <tr key={p.id}>
              <th scope="row">{p.nom}</th>
              {p.historique.map((h) => (
                <td key={h.depuis}>{francs(h.montant)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <Preuve p={carburant} />
    </Bloc3D>
  );
}

const Gaz = ({ gaz }: PrixOfficiels) => (
  <Bloc3D id="gaz" fond="#1f57a4" encre="#ffffff" flex="1.1 1 280px" rang={1}>
    <h2>Gaz butane</h2>
    <Periode p={gaz} />
    <table className={styles.gaz}>
      <thead>
        <tr>
          <th scope="col">Bouteille</th>
          <th scope="col">Recharge</th>
          <th scope="col">Le kilo</th>
        </tr>
      </thead>
      <tbody>
        {gaz.bouteilles.map((b) => (
          <tr key={b.id}>
            <th scope="row">{nombre(b.kilos, 1)}{INSECABLE}kg</th>
            <td>{francs(b.montant)}</td>
            <td>{francs(Math.round(b.montant / b.kilos))}</td>
          </tr>
        ))}
      </tbody>
    </table>
    <Preuve p={gaz} />
  </Bloc3D>
);

export default function Prix() {
  const [marche, officiels] = use(lire());
  const { bulletin, pain, huile_raffinee: raffinee, huile_rouge: rouge, attieke } = marche;
  return (
    <PageSujet
      id="prix"
      titre={`Combien ça coûte${INSECABLE}?`}
      phrase={
        <>
          Le riz, l'huile, l'essence et le gaz.{' '}
          {ancien(bulletin.fin, aujourdhui()) ? <span className={styles.perime}>Au marché, relevés {semaine(bulletin.debut, bulletin.fin)}. Les prix ont pu changer.</span> : `Au marché, relevés ${semaine(bulletin.debut, bulletin.fin)}, dans ${bulletin.villes.length} villes.`}
        </>
      }
      sommaire={[
        ['villes', 'Au marché'],
        ['comparer', 'Ville par ville'],
        ['pain', 'Pain et huile'],
        ['carburant', 'Carburant'],
        ['gaz', 'Gaz'],
      ]}
      voisines={['eau-et-courant', 'manger', 'supermarches']}
      methode={
        <>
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
            <b>Carburant et gaz</b>{INSECABLE}: l'État publie de nouveaux prix maximum chaque mois. Nous les relevons dans deux médias qui citent la Direction générale des hydrocarbures. Une fois le mois passé, la page le signale.
          </p>
          <p>
            <b>On te vend plus cher que le maximum{INSECABLE}?</b> Le ministère du Commerce répond gratuitement au 1343. Nous n'avons vérifié aucun prix sur place.
          </p>
        </>
      }
      sources={sourcesDesCourses(marche, officiels)}
    >
      <Rangee className={auMarche.caisses}>
        <Bulletin b={bulletin} />
      </Rangee>
      <Rangee className={auMarche.caisses}>
        <Bloc3D id="pain" fond="#b8350f" encre="#ffffff" flex="1 1 220px" rang={2}>
          <h2>Pain</h2>
          <p className={styles.periode}>Prix fixé, partout dans le pays</p>
          <Tableau titre="Baguette" colonne="Prix" lignes={pain.baguettes.map((b) => ({ nom: `${b.grammes}${INSECABLE}g`, montant: b.montant }))} />
          <Preuve p={pain} />
        </Bloc3D>
        <Bloc3D id="huile" fond="#1f57a4" encre="#ffffff" flex="1 1 220px" rang={3}>
          <h2>Huile raffinée</h2>
          <p className={styles.periode}>Prix maximum de 2022, à confirmer</p>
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
              <p className={auMarche.inconnu}>
                <strong>n.d.</strong>
              </p>
              <p>Aucun relevé officiel ne donne son prix. Tu en achètes{INSECABLE}? Dis-nous le prix, la quantité, le marché et la date.</p>
              <p>
                <Lien vers={LIENS.ajouterDonnee} className={auMarche.envoyer}>
                  Donner un prix
                </Lien>
              </p>
            </>
          )}
        </Bloc3D>
      </Rangee>
      <Rangee>
        <Carburant {...officiels} />
        <Gaz {...officiels} />
      </Rangee>
    </PageSujet>
  );
}
