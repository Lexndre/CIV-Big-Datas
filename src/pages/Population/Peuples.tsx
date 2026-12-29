import { use, useState } from 'react';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { Population, VieCulturelle } from '../../data/types';
import { nombre, somme } from '../../domaines/outils';
import { dixieme, jourDeNaissance, partFine } from '../../domaines/population';
import { Bloc3D } from '../../ui/Bloc3D';
import { Nouchi } from '../Culture/Nouchi';
import marche from '../Marche/Marche.module.css';
import { PageSujet, Rangee } from '../PageSujet';
import { Preuve } from '../Preuve';
import { sourcesDesPeuples } from '../sources';
import styles from './Population.module.css';

let lecture: Promise<[Population, VieCulturelle]> | null = null;
const lire = () => (lecture ??= Promise.all([charger('population'), charger('culture')]));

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

export default function LesPeuples() {
  const [donnees, culture] = use(lire());
  return (
    <PageSujet
      id="peuples"
      titre={`Quelles langues, quels peuples, quelles croyances${INSECABLE}?`}
      phrase={"Ce qu'on parle, d'où viennent les prénoms, et qui vit ensemble dans le pays."}
      sommaire={[
        ['langues', 'Les langues'],
        ['nouchi', 'Le nouchi'],
        ['prenoms', 'Les prénoms'],
        ['peuples', 'Les peuples'],
        ['religions', 'Les religions'],
        ['nationalites', 'Les nationalités'],
      ]}
      voisines={['population', 'traditions', 'famille']}
      methode={
        <>
          <p>
            <b>Langues</b>{INSECABLE}: une enquête d'Afrobaromètre en janvier 2024, auprès de {nombre(donnees.langues.personnes)} adultes. C'est un ordre de grandeur, pas un comptage. Fin 2021, la même question donnait {nombre(donnees.langues.francais_2021, 1)}{INSECABLE}% pour le français. Nous montrons les langues citées par au moins 1{INSECABLE}% des personnes.
          </p>
          <p>
            <b>Prénoms</b>{INSECABLE}: ceux du jour de naissance chez les Baoulé, donnés à l'identique par trois sites. D'autres sources décalent tout d'un jour, et l'usage change d'un peuple à l'autre. Nous n'avons trouvé aucun classement officiel des prénoms les plus donnés dans le pays.
          </p>
          <p>
            <b>Peuples</b>{INSECABLE}: les cinq groupes du recensement, d'après la réponse de chacun. S'y ajoutent {nombre(donnees.peuples.naturalises)} personnes naturalisées et {nombre(donnees.peuples.sans_precision)} sans précision. Les exemples viennent d'un article de Fraternité Matin et ne citent pas tous les peuples.
          </p>
          <p>
            <b>Religions</b>{INSECABLE}: les parts portent sur les personnes de ce tableau, un peu moins nombreuses que tous les habitants en 2021. Les chrétiens réunissent {nombre(donnees.religions.catholiques)} catholiques et toutes les autres Églises.
          </p>
          <p>
            <b>Nationalités</b>{INSECABLE}: les dix pays les plus représentés parmi ceux que l'ANStat détaille. Une personne née en Côte d'Ivoire peut avoir une autre nationalité.
          </p>
          <p>
            <b>Le nouchi</b>{INSECABLE}: une langue de la rue change vite. Un mot d'ici peut avoir un autre sens dans ton quartier.
          </p>
        </>
      }
      sources={sourcesDesPeuples(donnees, culture)}
    >
      <div className={styles.cultures}>
        <Rangee>
          <Prenoms {...donnees} />
          <Langues {...donnees} />
        </Rangee>
        <Rangee>
          <Peuples {...donnees} />
          <Religions {...donnees} />
          <Nationalites {...donnees} />
        </Rangee>
      </div>
      <Rangee>
        <Nouchi {...culture} />
      </Rangee>
    </PageSujet>
  );
}
