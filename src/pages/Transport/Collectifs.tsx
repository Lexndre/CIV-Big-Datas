import { useState } from 'react';
import { INSECABLE } from '../../contenu/format';
import type { Transport } from '../../data/types';
import { francs, jour, nombre } from '../../domaines/outils';
import { CHEMIN_TRAJET } from '../../domaines/registre';
import { duree } from '../../domaines/trajets';
import { billets, dela } from '../../domaines/transport';
import { Bloc3D } from '../../ui/Bloc3D';
import { Lien } from '../../ui/Lien';
import marche from '../Marche/Marche.module.css';
import { NotreCalcul } from '../NotreCalcul';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { Tableau } from '../Tableau';
import styles from './Transport.module.css';

const JOURS_DE_TRAVAIL = 22;
/** « de 8 000 à 8 100 F » devient « 8 000 à 8 100 F » : le tableau dit déjà d'où à où. */
const court = (mini: number, maxi: number) => dela(mini, maxi).replace(/^de\s/, '');

export function DansLaCommune({ woro_woro: woro, communal, gbaka }: Pick<Transport, 'woro_woro' | 'communal' | 'gbaka'>) {
  const [choix, setChoix] = useState(woro.lignes[0]!.id);
  const ligne = woro.lignes.find((l) => l.id === choix)!;
  const bout = ligne.arrets.findLast((a) => a.montant !== null)!;
  return (
    <>
      <Bloc3D id="woro-woro" fond="#6d3a83" encre="#ffffff" flex="1.5 1 340px" rang={2}>
        <h2>Wôrô-wôrô à {woro.commune}</h2>
        <p className={prix.periode}>Prix fixés par la mairie en août 2025</p>
        <label className={`${marche.ville} ${styles.ligne}`}>
          Ligne
          <select value={choix} onChange={(e) => setChoix(e.target.value)}>
            {woro.lignes.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nom}
              </option>
            ))}
          </select>
        </label>
        <div aria-live="polite">
          <Tableau titre={`Départ : ${ligne.depart}`} colonne="Jusqu'à l'arrêt" lignes={ligne.arrets.map((a) => ({ nom: a.nom, montant: a.montant ?? 'n.d.' }))} />
        </div>
        <NotreCalcul p={woro}>
          Aller-retour jusqu'à «{INSECABLE}
          {bout.nom}
          {INSECABLE}», {JOURS_DE_TRAVAIL} jours{INSECABLE}: {francs(bout.montant! * 2 * JOURS_DE_TRAVAIL)} par mois.
        </NotreCalcul>
      </Bloc3D>
      <div className={styles.pile}>
        <Bloc3D id="communal" fond="#f5b32a" encre="#2b1a2e" flex="1 1 auto" rang={3}>
          <h2>Taxi communal</h2>
          <p className={styles.gros}>
            <strong>{francs(communal.montant)}</strong> la course dans ta commune, le prix officiel
          </p>
          <p>À Cocody, la mairie a ses propres prix. Ailleurs, si on te demande plus, rappelle ce prix.</p>
          <Preuve p={communal} />
        </Bloc3D>
        <Bloc3D id="gbaka" fond="#0f7a4c" encre="#ffffff" flex="1 1 auto" rang={4}>
          <h2>Gbaka</h2>
          <p className={prix.periode}>Depuis le {jour(gbaka.debut)}</p>
          <Tableau titre={`De ${gbaka.depart} à`} colonne="Trajet" lignes={gbaka.trajets.map((t) => ({ nom: t.arrivee, montant: t.montant }))} />
          <p>Prix fixés par la mairie, même aux heures de pointe. Ailleurs, aucun tarif officiel trouvé.</p>
          <Preuve p={gbaka} />
        </Bloc3D>
      </div>
    </>
  );
}

/** Un prix à gauche, tout ce qu'on a pour ce prix à droite. */
const ParPrix = ({ lignes }: { lignes: readonly { montant: number; quoi: readonly string[]; detail?: string }[] }) => (
  <dl className={styles.parPrix}>
    {lignes.map(({ montant, quoi, detail }) => (
      <div key={montant}>
        <dt>{francs(montant)}</dt>
        <dd>
          {quoi.map((q) => (
            <span key={q}>{q}</span>
          ))}
          {detail && <small>{detail}</small>}
        </dd>
      </div>
    ))}
  </dl>
);

export const NumerosDeBus = ({ numeros }: { numeros: Transport['lignes_bus'] }) => (
  <Bloc3D id="numeros-bus" fond="#0b6b7a" encre="#ffffff" flex="1 1 280px" rang={2}>
    <h2>Le prix par numéro de bus</h2>
    <p className={prix.periode}>En décembre 2026, donné par une personne qui prend ces lignes.</p>
    <ParPrix lignes={numeros.prix.map((p) => ({ montant: p.montant, quoi: p.lignes, detail: `${francs(p.montant * 2 * JOURS_DE_TRAVAIL)} par mois` }))} />
    <p>
      {Object.entries(numeros.anciens).map(([n, avant]) => `La ${n}, c'est l'ancien ${avant}. `)}
      Les autres lignes{INSECABLE}: n.d.
    </p>
    <NotreCalcul p={numeros}>Le mois{INSECABLE}: un aller-retour pendant {JOURS_DE_TRAVAIL} jours, au ticket.</NotreCalcul>
  </Bloc3D>
);

export function TaxisDeCocody({ taxis }: { taxis: Transport['taxis_cocody'] }) {
  const [choix, setChoix] = useState(taxis.departs[0]!.nom);
  const depart = taxis.departs.find((d) => d.nom === choix)!;
  return (
    <Bloc3D id="taxis-cocody" fond="#1f57a4" encre="#ffffff" flex="1.8 1 380px" rang={3}>
      <h2>{taxis.commune}{INSECABLE}: ce qu'on paie en taxi communal</h2>
      <p className={prix.periode}>La place, en décembre 2026. Donné par une personne qui prend ces taxis.</p>
      <label className={`${marche.ville} ${styles.ligne}`}>
        Tu pars de
        <select value={choix} onChange={(e) => setChoix(e.target.value)}>
          {taxis.departs.map((d) => (
            <option key={d.nom}>{d.nom}</option>
          ))}
        </select>
      </label>
      <div aria-live="polite">
        <ParPrix lignes={depart.prix.map((p) => ({ montant: p.montant, quoi: p.vers }))} />
      </div>
      <p>La liste n'est pas finie. Entre Saint-Jean et le 22e, la mairie a fixé 700{INSECABLE}F en 2025{INSECABLE}: ici, on paie 500{INSECABLE}F.</p>
      <Preuve p={taxis} />
    </Bloc3D>
  );
}

export function PointeEtMoto({ pointe, moto_taxi: moto }: Pick<Transport, 'pointe' | 'moto_taxi'>) {
  const plus = Math.min(...pointe.trajets.map((t) => t.plus - t.normal));
  return (
    <>
      <Bloc3D id="pointe" fond="#8f2a4a" encre="#ffffff" flex="1.7 1 380px" rang={5}>
        <h2>Quand le prix monte</h2>
        <p className={prix.periode}>Raconté par la presse en mai 2023</p>
        <table className={styles.pointe}>
          <thead>
            <tr>
              <th scope="col">Trajet</th>
              <th scope="col">Normal</th>
              <th scope="col">Plus cher</th>
            </tr>
          </thead>
          <tbody>
            {pointe.trajets.map((t) => (
              <tr key={t.id}>
                <th scope="row">
                  {t.nom}
                  <small>
                    {t.moyen}, plus cher {t.quand}
                  </small>
                </th>
                <td>{francs(t.normal)}</td>
                <td>{francs(t.plus)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <NotreCalcul p={pointe}>
          {francs(plus)} de plus, deux fois par jour, {JOURS_DE_TRAVAIL} jours{INSECABLE}: {francs(plus * 2 * JOURS_DE_TRAVAIL)} de plus par mois.
        </NotreCalcul>
      </Bloc3D>
    <Bloc3D id="moto-taxi" fond="#14606b" encre="#ffffff" flex="1 1 240px" rang={6}>
      <h2>Moto-taxi</h2>
      <p className={prix.periode}>Vu par la presse en 2026</p>
      <Tableau titre="Quartier" colonne="La course" lignes={moto.lieux.map((l) => ({ nom: l.nom, montant: court(l.mini, l.maxi) }))} />
      <p>À Anyama, c'est souvent pour rejoindre la grande voie. À N'Dotré, c'est un conducteur qui parle. Aucun tarif officiel trouvé.</p>
        <p>
          <Lien vers={CHEMIN_TRAJET} className={marche.envoyer}>
            Noter un prix payé
          </Lien>
        </p>
      <Preuve p={moto} />
    </Bloc3D>
    </>
  );
}

export const Taxi = ({ taxi }: Pick<Transport, 'taxi'>) => (
  <Bloc3D id="taxi" fond="#b8350f" encre="#ffffff" flex="1 1 380px" rang={8}>
    <h2>Taxi compteur</h2>
    <p className={prix.periode}>Estimations. En ville, une course coûte {dela(taxi.course.mini, taxi.course.maxi)}.</p>
    <Tableau titre="De l'aéroport à" colonne="La course" lignes={taxi.aeroport.map((z) => ({ nom: z.nom, montant: court(z.mini, z.maxi) }))} />
    <p>À l'aéroport, compare avec l'affiche des tarifs avant de monter. Prix du compteur au kilomètre{INSECABLE}: n.d.</p>
    <Preuve p={taxi} />
  </Bloc3D>
);

interface Trajet {
  nom: string;
  detail: string | null;
  montant: string;
  vip: number | null;
}

export function Cars({ cars, cars_bouake: bouake, cars_estimes: estimes }: Pick<Transport, 'cars' | 'cars_bouake' | 'cars_estimes'>) {
  const [depart, setDepart] = useState(cars.depart);
  const dAbidjan = depart === cars.depart;
  const trajets: Trajet[] = dAbidjan
    ? [
        ...cars.trajets.map((t) => {
          const { mini, maxi, vip } = billets(t);
          return { nom: t.arrivee, detail: `${duree(t.minutes)}, ${t.departs} départs/jour`, montant: court(mini, maxi), vip };
        }),
        ...estimes.trajets.map((t) => ({ nom: t.arrivee, detail: 'estimation', montant: court(t.mini, t.maxi), vip: null })),
      ]
    : bouake.trajets.map((t) => ({ nom: t.arrivee, detail: null, montant: francs(t.montant), vip: null }));
  const vip = cars.trajets.map((t) => billets(t).vip).find((v) => v !== null)!;
  return (
    <Bloc3D id="cars" fond="#1f57a4" encre="#ffffff" flex="1 1 100%" rang={7}>
      <h2>Car</h2>
      <div className={styles.departs} role="group" aria-label="Ville de départ">
        {[cars.depart, bouake.depart].map((v) => (
          <button key={v} type="button" aria-pressed={v === depart} onClick={() => setDepart(v)}>
            Depuis {v}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <p className={prix.periode}>
          {dAbidjan
            ? `Billets en vente sur internet le ${jour(cars.debut)}, compagnies AVS, ETV, SIDO et STB. Le car VIP coûte ${francs(vip)}, même si tu descends à Yamoussoukro.`
            : `Tarifs de la gare SBTA, lus le ${jour(bouake.debut)}. ${nombre(bouake.trajets.length)} villes, aller simple.`}
        </p>
        <ul className={styles.villes}>
          {trajets.map((t) => (
            <li key={t.nom}>
              <span>
                <b>{t.nom}</b>
                {t.detail && <small>{t.detail}</small>}
              </span>
              <span>
                <strong>{t.montant}</strong>
                {t.vip && <small>VIP {francs(t.vip)}</small>}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <Preuve p={dAbidjan ? cars : bouake} />
    </Bloc3D>
  );
}
