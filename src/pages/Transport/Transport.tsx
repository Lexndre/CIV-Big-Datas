import { use, useState } from 'react';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { LIENS } from '../../config';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { PreuvePrix, TrajetsFixes, Transport as Donnees } from '../../data/types';
import { fourchette } from '../../domaines/marche';
import { francs, jour, nombre } from '../../domaines/outils';
import { comparer } from '../../domaines/transport';
import { Bloc3D } from '../../ui/Bloc3D';
import { Lien } from '../../ui/Lien';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import { ListeSources } from '../ListeSources';
import marche from '../Marche/Marche.module.css';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { Quantite, lireNombre } from '../Quantite';
import { Tableau } from '../Tableau';
import communs from '../pratique.module.css';
import { sourcesDuTransport } from '../sources';
import { Temps, type BasesDuTrajet } from './Temps';
import styles from './Transport.module.css';

let lecture: Promise<{ transport: Donnees } & BasesDuTrajet> | null = null;
const lire = () => (lecture ??= Promise.all([charger('transport'), charger('temps-de-trajet'), charger('nos-trajets'), charger('releves')]).then(([transport, temps, nos, { regles }]) => ({ transport, temps, nos, regles })));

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

const Fixes = ({ liste }: { liste: PreuvePrix & TrajetsFixes }) => (
  <>
    <p className={prix.periode}>Depuis le {jour(liste.debut)}</p>
    <Tableau titre={`De ${liste.depart} à`} colonne="Trajet" lignes={liste.trajets.map((t) => ({ nom: t.arrivee, montant: t.montant }))} />
  </>
);

export default function Transport() {
  const { transport, temps, nos, regles } = use(lire());
  useAncre();
  const { tickets, abonnements, gbaka, woro_woro: woro, cars, peages } = transport;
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
              <a href="#bus">Les prix</a>
              <a href="#temps">Le temps de trajet</a>
              <a href="#dix-trajets">Les trajets à chronométrer</a>
              <a href="#methode">Méthode</a>
            </p>
          </div>
          <div className={`${prix.caisses} ${marche.caisses}`}>
            <Bus tickets={tickets} abonnements={abonnements} />
          </div>
          <div className={`${prix.caisses} ${marche.caisses}`}>
            <Bloc3D id="gbaka" fond="#0f7a4c" encre="#ffffff" flex="1 1 230px" rang={2}>
              <h2>Gbaka</h2>
              <Fixes liste={gbaka} />
              <p>Prix fixés par la mairie, même aux heures de pointe. Ailleurs, aucun tarif officiel trouvé.</p>
              <Preuve p={gbaka} />
            </Bloc3D>
            <Bloc3D id="woro-woro" fond="#6d3a83" encre="#ffffff" flex="1 1 230px" rang={3}>
              <h2>Wôrô-wôrô</h2>
              {woro ? (
                <>
                  <Fixes liste={woro} />
                  <Preuve p={woro} />
                </>
              ) : (
                <>
                  <p className={marche.inconnu}>
                    <strong>n.d.</strong>
                  </p>
                  <p>Aucun tarif officiel publié, pour le taxi compteur non plus. Tu en prends{INSECABLE}? Dis-nous le départ, l'arrivée, le prix et l'heure.</p>
                  <p>
                    <Lien vers={LIENS.ajouterDonnee} className={marche.envoyer}>
                      Donner un prix
                    </Lien>
                  </p>
                </>
              )}
            </Bloc3D>
            <Bloc3D id="cars" fond="#1f57a4" encre="#ffffff" flex="1.35 1 290px" rang={4}>
              <h2>Car</h2>
              <p className={prix.periode}>Estimations, à confirmer à la gare</p>
              <Tableau titre={`D'${cars.depart} à`} colonne="Aller simple" lignes={cars.trajets.map((t) => ({ nom: t.arrivee, montant: fourchette(t.mini, t.maxi).replace(/^de\s/, '') }))} />
              <Preuve p={cars} />
            </Bloc3D>
          </div>
          <div className={`${prix.caisses} ${marche.caisses}`}>
            <Bloc3D id="peages" fond="#8f2a4a" encre="#ffffff" flex="1 1 100%" rang={5}>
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
                <b>Gbaka</b>{INSECABLE}: à Bingerville, la mairie et les transporteurs ont fixé les prix en octobre 2026. Un article cite Djambé à la place d'Adjamé, au même prix.
              </p>
              <p>
                <b>Cars</b>{INSECABLE}: les compagnies ne publient pas leurs prix. Nous donnons le plus bas et le plus haut trouvés sur deux sites, qui ne sont pas toujours d'accord.
              </p>
              <p>
                <b>Péages</b>{INSECABLE}: les prix viennent des annonces du ministère, reprises par la presse. Celui du 3e pont date de son ouverture. Les camions et les cars paient plus cher.
              </p>
              <p>
                <b>Temps moyen</b>{INSECABLE}: les 33 et 78 minutes viennent de la Banque mondiale, en 2019. Le temps d'une famille est notre calcul{INSECABLE}: 33 minutes pour chacun des 6 trajets environ qu'elle fait en un jour.
              </p>
              <p>
                <b>Yopougon</b>{INSECABLE}: un chercheur a roulé sur sept voies avec un chronomètre, de 6 h à 9 h et de 17 h à 20 h, du lundi au vendredi. L'étude ne dit pas combien de fois. Le 4e pont n'existait pas encore.
              </p>
              <p>
                <b>Bassam, Bingerville, Dabou</b>{INSECABLE}: une thèse a interrogé 300 travailleurs. C'est ancien, et 100 personnes ne parlent pas pour toute une ville.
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
