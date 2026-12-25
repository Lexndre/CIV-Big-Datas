import { useState } from 'react';
import { INSECABLE } from '../../contenu/format';
import type { Population } from '../../data/types';
import { nombre, somme } from '../../domaines/outils';
import { dixieme, jourDeNaissance, partFine } from '../../domaines/population';
import { Bloc3D } from '../../ui/Bloc3D';
import marche from '../Marche/Marche.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import styles from './Population.module.css';

/** En dessous de 1 %, l'enquête compte trop peu de personnes pour les montrer ici. */
const PART_MINIMUM = 1;
const pourCent = (n: number) => `${dixieme(n)}${INSECABLE}%`;

function Langues({ langues }: Population) {
  const montrees = langues.liste.filter((l) => l.ensemble >= PART_MINIMUM);
  const francais = montrees[0]!;
  return (
    <Bloc3D id="langues" fond="#0f7a4c" encre="#ffffff" flex="1.9 1 480px" rang={0}>
      <h2>La langue qu'on parle le plus à la maison</h2>
      <p className={marche.resume}>
        {francais.nom}{INSECABLE}: {pourCent(francais.ville)} en ville, {pourCent(francais.village!)} au village. Réponses de {nombre(langues.personnes)} adultes, à {langues.marge}{INSECABLE}points près.
      </p>
      <table className={styles.langues}>
        <thead>
          <tr>
            <th scope="col">Langue</th>
            <td />
            <th scope="col">En ville</th>
            <th scope="col">Au village</th>
            <th scope="col">Ensemble</th>
          </tr>
        </thead>
        <tbody>
          {montrees.map((l) => (
            <tr key={l.nom}>
              <th scope="row">{l.nom}</th>
              <td>
                <i style={{ width: `${(l.ensemble / francais.ensemble) * 100}%` }} />
              </td>
              <td>{dixieme(l.ville)}</td>
              <td>{l.village === null ? 'n.d.' : dixieme(l.village)}</td>
              <td>{pourCent(l.ensemble)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Preuve p={langues} />
    </Bloc3D>
  );
}

function Prenoms({ prenoms }: Population) {
  const [date, setDate] = useState('');
  const rang = jourDeNaissance(date);
  const mien = rang === null ? null : prenoms.jours[rang]!;
  // La semaine commence le lundi.
  const semaine = [...prenoms.jours.slice(1), prenoms.jours[0]!];
  return (
    <Bloc3D id="prenoms" fond="#b8350f" encre="#ffffff" flex="1 1 300px" rang={1}>
      <h2>Ton prénom baoulé</h2>
      <label className={`${marche.ville} ${styles.recherche} ${styles.date}`}>
        <span>Ta date de naissance</span>
        <input type="date" value={date} min="1900-01-01" max="2099-12-31" onChange={(e) => setDate(e.target.value)} />
      </label>
      <p className={marche.resume} aria-live="polite">
        {mien ? (
          <>
            C'est un {mien.jour}{INSECABLE}: {mien.garcon} pour un garçon, {mien.fille} pour une fille.
          </>
        ) : (
          "Chez les Baoulé, le jour de la naissance donne un prénom à l'enfant."
        )}
      </p>
      <table className={styles.jours}>
        <thead>
          <tr>
            <th scope="col">Jour</th>
            <th scope="col">Garçon</th>
            <th scope="col">Fille</th>
          </tr>
        </thead>
        <tbody>
          {semaine.map((j) => (
            <tr key={j.jour} className={j === mien ? styles.mien : undefined}>
              <th scope="row">{j.jour}</th>
              <td>{j.garcon}</td>
              <td>{j.fille}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Preuve p={prenoms} />
    </Bloc3D>
  );
}

const Peuples = ({ peuples }: Population) => (
  <Bloc3D id="peuples" fond="#f5b32a" encre="#2b1a2e" flex="1 1 340px" rang={2}>
    <h2>Les peuples</h2>
    <p className={marche.resume}>Les {nombre(peuples.ivoiriens)} Ivoiriens de 2021, par grand groupe.</p>
    <table className={styles.reperes}>
      <thead>
        <tr>
          <th scope="col">Groupe</th>
          <th scope="col">Personnes</th>
          <th scope="col">Part</th>
        </tr>
      </thead>
      <tbody>
        {peuples.liste.map((p) => (
          <tr key={p.id}>
            <th scope="row">
              {p.nom}
              <small>{p.exemples.join(', ')}…</small>
            </th>
            <td>{nombre(p.en_2021)}</td>
            <td>{pourCent((p.en_2021 / peuples.ivoiriens) * 100)}</td>
          </tr>
        ))}
      </tbody>
    </table>
    <Preuve p={peuples} />
  </Bloc3D>
);

function Religions({ religions }: Population) {
  const totaux = religions.annees.map((_, i) => somme(religions.liste, (r) => r.valeurs[i]));
  return (
    <Bloc3D id="religions" fond="#1f57a4" encre="#ffffff" flex="1 1 340px" rang={3}>
      <h2>Les religions</h2>
      <p className={marche.resume}>Pour 100 habitants, à chaque recensement.</p>
      <table className={styles.reperes}>
        <thead>
          <tr>
            <th scope="col">Religion</th>
            {religions.annees.map((a) => (
              <th key={a} scope="col">
                {a}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {religions.liste.map((r) => (
            <tr key={r.id}>
              <th scope="row">{r.nom}</th>
              {r.valeurs.map((v, i) => (
                <td key={religions.annees[i]}>{v === null ? 'n.d.' : dixieme((v / totaux[i]!) * 100)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <Preuve p={religions} />
    </Bloc3D>
  );
}

const Nationalites = ({ pays, nationalites }: Population) => (
  <Bloc3D id="nationalites" fond="#6d3a83" encre="#ffffff" flex="1 1 340px" rang={4}>
    <h2>Les autres nationalités</h2>
    <p className={marche.resume}>
      {nombre(nationalites.total)} habitants, soit {partFine(nationalites.total / pays.habitants)} du pays.
    </p>
    <table className={styles.reperes}>
      <thead>
        <tr>
          <th scope="col">Pays</th>
          <th scope="col">1998</th>
          <th scope="col">2021</th>
        </tr>
      </thead>
      <tbody>
        {nationalites.liste.map((n) => (
          <tr key={n.nom}>
            <th scope="row">{n.nom}</th>
            <td>{nombre(n.en_1998)}</td>
            <td>{nombre(n.en_2021)}</td>
          </tr>
        ))}
      </tbody>
    </table>
    <Preuve p={nationalites} />
  </Bloc3D>
);

export const Cultures = (donnees: Population) => (
  <section id="cultures" className={`${styles.evolution} ${styles.cultures}`}>
    <h2>Langues et cultures</h2>
    <div className={prix.caisses}>
      <Prenoms {...donnees} />
      <Langues {...donnees} />
    </div>
    <div className={prix.caisses}>
      <Peuples {...donnees} />
      <Religions {...donnees} />
      <Nationalites {...donnees} />
    </div>
  </section>
);
