import { use, useState } from 'react';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { Transport as Donnees } from '../../data/types';
import { francs, jour, nombre } from '../../domaines/outils';
import { comparer } from '../../domaines/transport';
import { Bloc3D } from '../../ui/Bloc3D';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import { ListeSources } from '../ListeSources';
import marche from '../Marche/Marche.module.css';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { Quantite, lireNombre } from '../Quantite';
import communs from '../pratique.module.css';
import { sourcesDuTransport } from '../sources';
import { Cars, DansLaCommune, NumerosDeBus, PointeEtMoto, Taxi, TaxisDeCocody } from './Collectifs';
import type { BasesDeLaPart } from '../../domaines/part-du-trajet';
import { Part } from './Part';
import { Temps, type BasesDuTrajet } from './Temps';
import styles from './Transport.module.css';

let lecture: Promise<BasesDeLaPart & BasesDuTrajet> | null = null;
const lire = () => (lecture ??= Promise.all([charger('transport'), charger('temps-de-trajet'), charger('nos-trajets'), charger('releves'), charger('budget-du-mois'), charger('prix-officiels'), charger('travail')]).then(([transport, temps, nos, { regles }, budget, officiels, travail]) => ({ transport, temps, nos, regles, budget, prix: officiels, travail })));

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
  const { transport, temps, nos, regles } = bases;
  useAncre();
  const { tickets, abonnements, peages } = transport;
  const nord = peages.routes[0]!;
  return (
    <Cadre pleinEcran>
      <title>{`Transport · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Combien le trajet{INSECABLE}?</h1>
            <p className={population.sauts}>
              <a href="#bus">Bus et bateau</a>
              <a href="#taxis-cocody">Taxis de Cocody</a>
              <a href="#woro-woro">Wôrô-wôrô et gbaka</a>
              <a href="#cars">Les cars</a>
              <a href="#taxi">Taxi et péages</a>
              <a href="#temps">Le temps de trajet</a>
              <a href="#attente">L'attente</a>
              <a href="#dix-trajets">Les trajets à chronométrer</a>
              <a href="#part">La part du salaire</a>
              <a href="#methode">Méthode</a>
            </p>
          </div>
          <div className={`${prix.caisses} ${marche.caisses}`}>
            <Bus tickets={tickets} abonnements={abonnements} />
          </div>
          <div className={`${prix.caisses} ${marche.caisses}`}>
            <NumerosDeBus numeros={transport.lignes_bus} />
            <TaxisDeCocody taxis={transport.taxis_cocody} />
          </div>
          <div className={`${prix.caisses} ${marche.caisses}`}>
            <DansLaCommune woro_woro={transport.woro_woro} communal={transport.communal} gbaka={transport.gbaka} />
          </div>
          <div className={`${prix.caisses} ${marche.caisses}`}>
            <PointeEtMoto pointe={transport.pointe} moto_taxi={transport.moto_taxi} />
          </div>
          <div className={`${prix.caisses} ${marche.caisses}`}>
            <Cars cars={transport.cars} cars_bouake={transport.cars_bouake} cars_estimes={transport.cars_estimes} />
          </div>
          <div className={`${prix.caisses} ${marche.caisses}`}>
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
          </div>
          <Temps temps={temps} nos={nos} regles={regles} />
          <Part bases={bases} />
        </div>

        <div className={communs.fond}>
          <section id="methode" className={communs.section}>
            <h2>Méthode et sources</h2>
            <div className={communs.explications}>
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
                <b>Temps moyen</b>{INSECABLE}: les 33 et 78 minutes viennent de la Banque mondiale, en 2019. Le temps d'une famille est notre calcul{INSECABLE}: 33 minutes pour chacun des 6 trajets environ qu'elle fait en un jour.
              </p>
              <p>
                <b>Part du salaire</b>{INSECABLE}: notre calcul prend un aller-retour pendant 22 jours. Le SMIG est compté avant les retenues, sans la prime de transport. Pour un agent de l'État, c'est le salaire du milieu. Les 17 et 30{INSECABLE}% de la Banque mondiale comptent toute la famille et toutes ses dépenses{INSECABLE}: ils ne se comparent pas exactement à nos barres.
              </p>
              <p>
                <b>Temps pour payer le trajet</b>{INSECABLE}: le prix de l'aller-retour, divisé par ce que rapporte une minute de travail. Avec un salaire plus haut, il faut moins de minutes pour le même ticket.
              </p>
              <p>
                <b>Yopougon</b>{INSECABLE}: un chercheur a roulé sur sept voies avec un chronomètre, de 6 h à 9 h et de 17 h à 20 h, du lundi au vendredi. L'étude ne dit pas combien de fois. Le 4e pont n'existait pas encore.
              </p>
              <p>
                <b>Bassam, Bingerville, Dabou</b>{INSECABLE}: une thèse a interrogé 300 travailleurs. C'est ancien, et 100 personnes ne parlent pas pour toute une ville.
              </p>
              <p>
                <b>Attente du bus</b>{INSECABLE}: 30 minutes en moyenne en 2013, écrit la Banque mondiale en 2019. C'est ancien, et le nombre de bus a changé depuis. Nous n'avons trouvé aucune moyenne plus récente, ni pour le gbaka, ni pour le wôrô-wôrô.
              </p>
              <p>
                <b>Attentes racontées</b>{INSECABLE}: six cas lus dans la presse, un par article. Deux sont des articles d'opinion. Aucun ne vaut pour toute la ligne, ni pour tous les jours.
              </p>
              <p>
                <b>Attentes relevées</b>{INSECABLE}: l'attente du milieu, par moyen et par moment, tous les arrêts ensemble. Mêmes règles que pour nos trajets. Le temps d'un trajet comprend déjà l'attente{INSECABLE}: ne l'ajoute pas une deuxième fois.
              </p>
              <p>
                <b>Nos trajets</b>{INSECABLE}: le temps du milieu, attente comprise, pour le même trajet, au même moment et avec le même moyen. Nous choisissons {regles.trajets.nombre} trajets sur {regles.trajets.jours} jours au moins. Avec si peu de trajets, un jour de pluie ou un accident peut peser. Un temps de plus de {regles.age.find((a) => a.id === 'services')!.frais} mois est marqué ancien.
              </p>
              <p>
                <b>Nous n'avons vérifié aucun prix sur place.</b> Le calcul du mois compte tous les trajets au même prix. Projet indépendant, sans lien avec les services cités.
              </p>
            </div>
            <ListeSources sources={sourcesDuTransport(transport, temps)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
