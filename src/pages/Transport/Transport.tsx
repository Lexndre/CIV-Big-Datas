import { use, useState } from 'react';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { Transport as Donnees } from '../../data/types';
import { francs, jour, nombre } from '../../domaines/outils';
import type { BasesDeLaPart } from '../../domaines/part-du-trajet';
import { comparer } from '../../domaines/transport';
import { Bloc3D } from '../../ui/Bloc3D';
import marche from '../Marche/Marche.module.css';
import { PageSujet, Rangee } from '../PageSujet';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { lireNombre, Quantite } from '../Quantite';
import { sourcesDuTransport } from '../sources';
import { Cars, DansLaCommune, NumerosDeBus, PointeEtMoto, Taxi, TaxisDeCocody } from './Collectifs';
import { Part } from './Part';
import styles from './Transport.module.css';

let lecture: Promise<BasesDeLaPart> | null = null;
const lire = () => (lecture ??= Promise.all([charger('transport'), charger('temps-de-trajet'), charger('budget-du-mois'), charger('prix-officiels'), charger('travail')]).then(([transport, temps, budget, officiels, travail]) => ({ transport, temps, budget, prix: officiels, travail })));

const MAX_PAR_JOUR = 20;

const JOURS = 31;

/** Le ticket choisi d'un côté, le mois qu'il coûte de l'autre. */
function Bus({ tickets, abonnements }: Pick<Donnees, 'tickets' | 'abonnements'>) {
  const [choix, setChoix] = useState(tickets.lignes[0]!.id);
  const [parJour, setParJour] = useState('2');
  const [jours, setJours] = useState('22');
  const ligne = tickets.lignes.find((l) => l.id === choix)!;
  const trajets = (lireNombre(parJour, MAX_PAR_JOUR) ?? 0) * (lireNombre(jours, JOURS) ?? 0);
  return (
    <>
      <Bloc3D id="bus" fond="#b8350f" encre="#ffffff" flex="1 1 320px" rang={0}>
        <h2>Bus et bateau</h2>
        <p className={prix.periode}>Tickets de la SOTRA, liste du {jour(tickets.debut)}</p>
        <table className={marche.produits}>
          <caption>Touche un ticket pour calculer ton mois.</caption>
          <tbody>
            {tickets.lignes.map((l) => (
              <tr key={l.id}>
                <th scope="row">
                  <button type="button" aria-pressed={l.id === choix} onClick={() => setChoix(l.id)}>
                    {l.nom}
                    {l.detail && <small> {l.detail}</small>}
                  </button>
                </th>
                <td>{francs(l.montant)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Preuve p={tickets} />
      </Bloc3D>
      <Bloc3D id="mois" fond="#f5b32a" encre="#2b1a2e" flex="1.7 1 440px" rang={1}>
        <h2>Ton mois en {ligne.nom}</h2>
        <div className={styles.calcul}>
          <div className={prix.saisie}>
            <Quantite nom="Trajets par jour" valeur={parJour} max={MAX_PAR_JOUR} changer={setParJour} />
            <Quantite nom="Jours par mois" valeur={jours} max={JOURS} changer={setJours} />
          </div>
          <p aria-live="polite">
            {trajets ? (
              <>
                <strong>{francs(trajets * ligne.montant)}</strong> {nombre(trajets)} trajet{trajets > 1 && 's'} à {francs(ligne.montant)}
              </>
            ) : (
              'Écris tes trajets pour voir le prix.'
            )}
          </p>
        </div>
        <table className={styles.formules}>
          <caption>Gains possibles si la formule couvre ta ligne et tes jours. Demande au guichet avant de payer.</caption>
          <thead>
            <tr>
              <th scope="col">Abonnement</th>
              <th scope="col">Par mois</th>
              <th scope="col">Pour toi</th>
            </tr>
          </thead>
          <tbody>
            {abonnements.formules.map((f) => (
              <tr key={f.id} className={trajets * ligne.montant > f.montant ? styles.gagnant : undefined}>
                <th scope="row">{f.nom}</th>
                <td>{francs(f.montant)}</td>
                <td>{comparer(f.montant, ligne.montant, trajets)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Preuve p={abonnements} />
      </Bloc3D>
    </>
  );
}

export default function Transport() {
  const bases = use(lire());
  const { transport } = bases;
  const { tickets, abonnements, peages } = transport;
  const nord = peages.routes[0]!;
  return (
    <PageSujet
      id="transport"
      titre={`Combien le trajet${INSECABLE}?`}
      phrase={"Le bus, le wôrô-wôrô, le gbaka, le taxi, le car, et la part du salaire que ça prend."}
      sommaire={[
        ['bus', 'Bus et bateau'],
        ['taxis-cocody', 'Taxis de Cocody'],
        ['woro-woro', 'Wôrô-wôrô et gbaka'],
        ['cars', 'Les cars'],
        ['taxi', 'Taxi et péages'],
        ['part', 'La part du salaire'],
      ]}
      voisines={['temps-de-trajet', 'quartier', 'villes']}
      methode={
        <>
          <p>
            <b>Tickets de bus</b>{INSECABLE}: la SOTRA a publié cette liste en juillet 2024. Des sites donnent d'autres prix pour 2026, sans dire d'où ils viennent. Nous gardons la liste de la SOTRA.
          </p>
          <p>
            <b>Abonnements</b>{INSECABLE}: les montants viennent de la presse de novembre 2026. La SOTRA confirme celui des élèves et des étudiants. La carte s'achète en plus.
          </p>
          <p>
            <b>Wôrô-wôrô</b>{INSECABLE}: la mairie de Cocody a fixé les lignes et les prix par un arrêté. Nous les recopions de la presse. À la ligne Cocody – Angré, un arrêt plus loin coûte moins cher que celui d'avant{INSECABLE}: c'est publié comme ça. En décembre 2025, KOACI écrivait que des conducteurs ne respectaient pas l'arrêté.
          </p>
          <p>
            <b>Prix payés à Cocody et numéros de bus</b>{INSECABLE}: une personne qui prend ces transports nous les a donnés en décembre 2026. C'est une seule source. Pour les bus, ils collent avec les tickets à 200, 300 et 500{INSECABLE}F de la SOTRA. Pour les taxis, le prix peut changer selon l'heure et le chauffeur. Entre Petro Ivoire et le 22e, nous avons deux prix différents selon le sens{INSECABLE}: à confirmer.
          </p>
          <p>
            <b>Taxi communal</b>{INSECABLE}: les transporteurs l'ont confirmé en 2022 pour Abidjan. En novembre 2026, le maire de Bondoukou parlait encore de 250{INSECABLE}F comme du tarif national.
          </p>
          <p>
            <b>Gbaka</b>{INSECABLE}: à Bingerville, la mairie et les transporteurs ont fixé les prix en octobre 2026. Un article cite Djambé à la place d'Adjamé, au même prix.
          </p>
          <p>
            <b>Quand le prix monte</b>{INSECABLE}: trois exemples cités dans deux articles de mai 2023. Ces prix ont pu changer.
          </p>
          <p>
            <b>Taxi compteur et moto-taxi</b>{INSECABLE}: nous n'avons trouvé aucun texte officiel. Les prix depuis l'aéroport viennent d'un seul site, qui les dit affichés à l'arrivée. Ceux des motos viennent de deux reportages.
          </p>
          <p>
            <b>Cars</b>{INSECABLE}: nous lisons les billets en vente sur Yango Bus et les tarifs de la gare SBTA de Bouaké. D'autres compagnies existent. Pour San-Pédro et Man, nous donnons le plus bas et le plus haut trouvés sur deux sites de voyage. La durée est celle annoncée, souvent plus longue en vrai.
          </p>
          <p>
            <b>Péages</b>{INSECABLE}: les prix viennent des annonces du ministère, reprises par la presse. Celui du 3e pont date de son ouverture. Les camions et les cars paient plus cher.
          </p>
          <p>
            <b>Part du salaire</b>{INSECABLE}: notre calcul prend un aller-retour pendant 22 jours. Le SMIG est compté avant les retenues, sans la prime de transport. Pour un agent de l'État, c'est le salaire du milieu. Les 17 et 30{INSECABLE}% de la Banque mondiale comptent toute la famille et toutes ses dépenses{INSECABLE}: ils ne se comparent pas exactement à nos barres.
          </p>
          <p>
            <b>Temps pour payer le trajet</b>{INSECABLE}: le prix de l'aller-retour, divisé par ce que rapporte une minute de travail. Avec un salaire plus haut, il faut moins de minutes pour le même ticket.
          </p>
          <p>
            <b>Nous n'avons vérifié aucun prix sur place.</b> Le calcul du mois compte tous les trajets au même prix.
          </p>
        </>
      }
      sources={sourcesDuTransport(transport, bases.temps)}
    >
      <Rangee className={marche.caisses}>
        <Bus tickets={tickets} abonnements={abonnements} />
      </Rangee>
      <Rangee className={marche.caisses}>
        <NumerosDeBus numeros={transport.lignes_bus} />
        <TaxisDeCocody taxis={transport.taxis_cocody} />
      </Rangee>
      <Rangee className={marche.caisses}>
        <DansLaCommune woro_woro={transport.woro_woro} communal={transport.communal} gbaka={transport.gbaka} />
      </Rangee>
      <Rangee className={marche.caisses}>
        <PointeEtMoto pointe={transport.pointe} moto_taxi={transport.moto_taxi} />
      </Rangee>
      <Rangee className={marche.caisses}>
        <Cars cars={transport.cars} cars_bouake={transport.cars_bouake} cars_estimes={transport.cars_estimes} />
      </Rangee>
      <Rangee className={marche.caisses}>
        <Taxi taxi={transport.taxi} />
        <Bloc3D id="peages" fond="#8a4f00" encre="#ffffff" flex="1.2 1 380px" rang={9}>
          <h2>Péages</h2>
          <p className={prix.periode}>
            Pour une voiture, à chaque poste. Sur l'autoroute du Nord, tu passes {nord.postes.length} postes jusqu'à Bouaké{INSECABLE}: {francs(nord.postes.length * nord.montant)} l'aller.
          </p>
          <ul className={styles.routes}>
            {peages.routes.map((r) => (
              <li key={r.id}>
                <span>
                  <b>{r.nom}</b>
                  <small>{r.postes.join(', ')}</small>
                </span>
                <strong>{francs(r.montant)}</strong>
              </li>
            ))}
          </ul>
          <Preuve p={peages} />
        </Bloc3D>
      </Rangee>
      <Part bases={bases} />
    </PageSujet>
  );
}
