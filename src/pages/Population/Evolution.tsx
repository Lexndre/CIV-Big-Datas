import { useState } from 'react';
import { INSECABLE } from '../../contenu/format';
import type { Population } from '../../data/types';
import { nombre } from '../../domaines/outils';
import { bebes, dixieme, fois } from '../../domaines/population';
import { Bloc3D } from '../../ui/Bloc3D';
import { Courbe } from '../../ui/Courbe';
import marche from '../Marche/Marche.module.css';
import { NotreCalcul } from '../NotreCalcul';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { Quantite, lireNombre } from '../Quantite';
import styles from './Population.module.css';

const ANNEE_PAR_DEFAUT = 1990;
const GRANDE_VILLE = 100_000;
const millions = (n: number) => `${nombre(n / 1e6, 1)}${INSECABLE}millions`;

/** Un trait plein pour un recensement, des pointillés pour une projection. */
function Croissance({ croissance }: Population) {
  const { recensements, projections } = croissance;
  const max = projections.at(-1)!.habitants;
  const premier = recensements[0]!;
  const dernier = recensements.at(-1)!;
  return (
    <Bloc3D id="croissance" fond="#f5b32a" encre="#2b1a2e" flex="1 1 300px" rang={0}>
      <h2>Le pays grandit</h2>
      <p className={marche.resume}>
        {fois(dernier.habitants / premier.habitants)} plus d'habitants en {dernier.annee} qu'en {premier.annee}.
      </p>
      <ol className={styles.croissance}>
        {[...recensements, ...projections].map((r, i) => (
          <li key={r.annee}>
            <span>
              {r.annee}
              {i >= recensements.length && <small>projection</small>}
            </span>
            <i aria-hidden="true" className={i >= recensements.length ? styles.prevu : undefined} style={{ width: `${(r.habitants / max) * 100}%` }} />
            <b>{millions(r.habitants)}</b>
          </li>
        ))}
      </ol>
      <Preuve p={croissance} />
    </Bloc3D>
  );
}

function AnneeDeNaissance({ annees }: Population) {
  const { liste } = annees;
  const debut = liste[0]!.annee;
  const fin = liste.at(-1)!.annee;
  const [saisie, setSaisie] = useState(String(ANNEE_PAR_DEFAUT));
  const lue = lireNombre(saisie, fin);
  const annee = lue !== null && lue >= debut ? lue : null;
  const an = liste[(annee ?? fin) - debut]!;
  const commun = { debut, annee: an.annee, annees: [1960, 1980, 2000, 2020], choisir: (a: number) => setSaisie(String(a)) };
  return (
    <Bloc3D id="annee" fond="#8f2a4a" encre="#ffffff" flex="1.9 1 480px" rang={1}>
      <div className={styles.age}>
        <h2>L'année de ta naissance</h2>
        <Quantite nom="Année" valeur={saisie} max={fin} changer={setSaisie} />
      </div>
      <div aria-live="polite">
        {annee ? (
          <p className={marche.resume}>
            En {annee}, le pays comptait {millions(an.habitants)} d'habitants. Environ {nombre(bebes(an))} bébés y sont nés, soit {nombre(Math.round(bebes(an) / 3650) * 10)} par jour. Sur 1{INSECABLE}000 enfants, {nombre(an.avant_5_ans)} mouraient avant 5{INSECABLE}ans.
          </p>
        ) : (
          <p className={marche.resume}>
            Écris une année entre {debut} et {fin}. En attendant, voici {fin}.
          </p>
        )}
        <div className={styles.courbes}>
          <div>
            <h3>
              Enfants par femme <b>{nombre(an.enfants, 1)}</b>
            </h3>
            <Courbe {...commun} valeurs={liste.map((a) => a.enfants)} min={0} max={8} reperes={[0, 4, 8]} />
          </div>
          <div>
            <h3>
              Espérance de vie{' '}
              <b>
                {nombre(an.vie, 1)}
                {INSECABLE}ans
              </b>
            </h3>
            <Courbe {...commun} valeurs={liste.map((a) => a.vie)} min={0} max={70} reperes={[0, 35, 70]} />
          </div>
        </div>
      </div>
      <NotreCalcul p={annees}>
        Les bébés{INSECABLE}: les habitants × le taux de natalité.
      </NotreCalcul>
    </Bloc3D>
  );
}

const Reperes = ({ reperes }: Population) => (
  <Bloc3D id="reperes" fond="#1b6f80" encre="#ffffff" flex="1 1 360px" rang={2}>
    <h2>Naître, vivre, se marier</h2>
    <table className={styles.reperes}>
      <thead>
        <tr>
          <th scope="col">Mesure</th>
          {reperes.annees.map((a) => (
            <th key={a} scope="col">
              {a}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {reperes.indicateurs.map((r) => (
          <tr key={r.id}>
            <th scope="row">
              {r.nom}
              <small>{r.unite}</small>
            </th>
            {r.valeurs.map((v, i) => (
              <td key={reperes.annees[i]}>{dixieme(v)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
    <Preuve p={reperes} />
  </Bloc3D>
);

function Villes({ villes_seules }: Population) {
  const grandes = villes_seules.liste
    .filter((v) => v.en_2014 >= GRANDE_VILLE && v.en_1975)
    .map((v) => ({ ...v, depuis: v.en_1975!, facteur: v.en_2014 / v.en_1975! }))
    .sort((a, b) => b.facteur - a.facteur);
  const max = grandes[0]!.facteur;
  return (
    <Bloc3D id="croissance-villes" fond="#6d3a83" encre="#ffffff" flex="1.3 1 400px" rang={3}>
      <h2>Les grandes villes, de 1975 à 2014</h2>
      <p className={marche.resume}>
        {grandes[0]!.nom} a le plus grandi{INSECABLE}: {fois(max)} plus d'habitants. Ici, la ville est comptée sans ses villages.
      </p>
      <table className={styles.grandes}>
        <thead>
          <tr>
            <th scope="col">Ville</th>
            <td />
            <th scope="col">Croissance</th>
          </tr>
        </thead>
        <tbody>
          {grandes.map((v) => (
            <tr key={v.nom}>
              <th scope="row">
                {v.nom}
                <small>
                  de {nombre(v.depuis)} à {nombre(v.en_2014)}
                </small>
              </th>
              <td>
                <i style={{ width: `${(v.facteur / max) * 100}%` }} />
              </td>
              <td>
                ×{INSECABLE}
                {dixieme(v.facteur)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Preuve p={villes_seules} />
    </Bloc3D>
  );
}

export const Evolution = (donnees: Population) => (
  <section id="evolution" className={styles.evolution}>
    <h2>Comment ça change{INSECABLE}?</h2>
    <div className={`${prix.caisses} ${styles.remplies}`}>
      <Croissance {...donnees} />
      <AnneeDeNaissance {...donnees} />
    </div>
    <div className={`${prix.caisses} ${styles.remplies}`}>
      <Reperes {...donnees} />
      <Villes {...donnees} />
    </div>
  </section>
);
