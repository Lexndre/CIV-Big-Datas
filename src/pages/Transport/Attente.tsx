import { useState, type ReactNode } from 'react';
import type { TempsDeTrajet } from '../../data/types';
import { jour, nombre } from '../../domaines/outils';
import { attenteVue, dOuVientLAttente, duree, enAttente, nomDuMoment, nosAttentes } from '../../domaines/trajets';
import { Bloc3D } from '../../ui/Bloc3D';
import { Marque } from '../../ui/Marque';
import { Faits } from '../Culture/Faits';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { lireNombre, Quantite } from '../Quantite';
import type { BasesDuTrajet } from './bases';
import styles from './Transport.module.css';

const MAX = { minutes: 480, fois: 20, jours: 31 };

function TonAttente({ temps: { attente_bus: bus }, nos, regles }: BasesDuTrajet) {
  const [minutes, setMinutes] = useState(String(bus.minutes));
  const [fois, setFois] = useState('2');
  const [jours, setJours] = useState('22');
  const total = enAttente(lireNombre(minutes, MAX.minutes) ?? 0, lireNombre(fois, MAX.fois) ?? 0, lireNombre(jours, MAX.jours) ?? 0);
  const publiees = nosAttentes(nos, regles, new Date().toISOString().slice(0, 10));
  return (
    <Bloc3D id="attente" fond="#f5b32a" encre="#2b1a2e" flex="1.3 1 440px" rang={4}>
      <h2>Ton attente à l'arrêt</h2>
      <div className={styles.calcul}>
        <div className={prix.saisie}>
          <Quantite nom="Minutes d'attente" valeur={minutes} max={MAX.minutes} changer={setMinutes} />
          <Quantite nom="Fois par jour" valeur={fois} max={MAX.fois} changer={setFois} />
          <Quantite nom="Jours par mois" valeur={jours} max={MAX.jours} changer={setJours} />
        </div>
        <p aria-live="polite">
          {total.mois ? (
            <>
              <strong>{duree(total.mois)}</strong> par mois. C'est {nombre(total.journees, 1)} journée{total.journees >= 2 && 's'} de travail de 8 heures.
            </>
          ) : (
            'Écris ton attente pour voir le total.'
          )}
        </p>
      </div>
      <Faits
        lignes={[
          ['Un bus de la SOTRA, en moyenne, en 2013', duree(bus.minutes)],
          ...nos.attendre.flatMap((moyen): [ReactNode, string][] => {
            const ici = publiees.filter((a) => a.moyen === moyen);
            return ici.length
              ? ici.map((a) => [
                  <>
                    {moyen}, {nomDuMoment(a.moment, nos.heures).toLowerCase()}
                    <small>
                      {dOuVientLAttente(a)}
                      {a.ancien && '. Temps ancien'}
                    </small>
                  </>,
                  duree(a.milieu),
                ])
              : [[`${moyen}, nos relevés`, 'n.d.']];
          }),
        ]}
      />
      <p>
        <Marque /> Les minutes × les fois × les jours. En 2013, le gbaka et le wôrô-wôrô venaient bien plus vite que le bus, dit la Banque mondiale, sans donner de minutes.
      </p>
      <Preuve p={bus} />
    </Bloc3D>
  );
}

const Vues = ({ vues }: { vues: TempsDeTrajet['attentes_vues'] }) => (
  <Bloc3D id="attentes-vues" fond="#b8350f" encre="#ffffff" flex="1 1 380px" rang={5}>
    <h2>Combien ils ont attendu</h2>
    <p className={prix.periode}>Raconté par la presse, entre 2021 et 2026.</p>
    <Faits
      lignes={vues.cas.map((c) => [
        <>
          {c.nom}
          <small>
            {c.lieu}, {jour(c.quand)}
          </small>
        </>,
        attenteVue(c),
      ])}
    />
    <p>La presse raconte surtout les mauvais jours. Ce ne sont pas des moyennes.</p>
    <p>
      Sur la lagune, une pinasse part toutes les {duree(vues.pinasse.minutes)} environ aux heures de pointe, dès qu'elle est pleine.
    </p>
    <Preuve p={vues} />
  </Bloc3D>
);

/** L'attente à l'arrêt et à la gare. */
export const Attente = ({ temps, nos, regles }: BasesDuTrajet) => (
  <>
    <TonAttente temps={temps} nos={nos} regles={regles} />
    <Vues vues={temps.attentes_vues} />
  </>
);
