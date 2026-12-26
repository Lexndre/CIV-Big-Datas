import { Fragment } from 'react';
import { Link } from 'react-router';
import { cheminCommune, CHOIX, FAMILLES, fiabiliteDe, GENRES, idCommune, precision, SERVICES, type Commune, type Lieux, type Quartier, type Service } from '../../carte/abidjan';
import type { Cible } from '../../carte/Carte';
import { couleur } from '../../carte/couleurs';
import { INSECABLE } from '../../contenu/format';
import { jour, nombre } from '../../domaines/outils';
import styles from './Abidjan.module.css';

/** Retrouve une commune ou un quartier d'après l'adresse (#…). */
export function trouver({ communes, quartiers, services }: Lieux, id: string): Cible | null {
  const commune = communes.find((c) => c.id === id);
  if (commune) return { sorte: 'commune', commune };
  const quartier = quartiers.find((q) => q.id === id);
  if (quartier) return { sorte: 'quartier', quartier };
  const service = services.find((s) => s.id === id);
  return service ? { sorte: 'service', service } : null;
}

export const Pastille = ({ commune }: { commune: string }) => <i className={styles.pastille} style={{ background: couleur(commune) }} />;

export function FicheCommune({ c, points }: { c: Commune; points: readonly Service[] }) {
  const ici = points.filter((s) => s.commune === c.nom);
  const grands = c.quartiers.filter((q) => !q.parent);
  return (
    <>
      <h2>
        <Pastille commune={c.nom} />
        {c.nom}
      </h2>
      <p className={styles.note}>
        {nombre(c.population)} habitants en 2021, {nombre(c.superficie, 1)} km².
        {c.nom === 'Anyama' && ' Avec la sous-préfecture de Brofodoumé.'}
      </p>
      <Link to={cheminCommune(c.nom)} className={styles.page}>
        Ouvre la page de la commune
      </Link>
      {ici.length > 0 && (
        <>
          <h3>
            {CHOIX.find((f) => f.type === ici[0]!.type)!.nom}
            {INSECABLE}: {nombre(ici.length)}
          </h3>
          <ul className={styles.noms}>
            {ici.map((s) => (
              <li key={s.id}>
                <Link to={`#${s.id}`}>
                  {s.nom}
                  {s.quartier && <small>, {s.quartier.nom}</small>}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      <h3>
        {nombre(c.quartiers.length)} {c.quartiers.length > 1 ? 'quartiers, cités et villages' : 'quartier'} sur la carte
      </h3>
      <ul className={styles.noms}>
        {grands.map((q) => {
          const petits = c.quartiers.filter((p) => p.parent === q);
          return (
            <li key={q.id}>
              <Link to={`#${q.id}`}>{q.nom}</Link>
              {petits.length > 0 && (
                <ul>
                  {petits.map((p) => (
                    <li key={p.id}>
                      <Link to={`#${p.id}`}>{p.nom}</Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
      {FAMILLES.map((f) => {
        const lieux = c.services.filter((s) => f.types.includes(s.type) && s.type !== ici[0]?.type);
        return (
          lieux.length > 0 && (
            <Fragment key={f.nom}>
              <h3>{f.nom}</h3>
              <ul className={styles.noms}>
                {lieux.map((s) => (
                  <li key={s.id}>
                    <Link to={`#${s.id}`}>{s.nom}</Link>
                  </li>
                ))}
              </ul>
            </Fragment>
          )
        );
      })}
      {c.nonPlaces.length > 0 && (
        <>
          <h3>Aussi cités par le décret de 1980</h3>
          <p className={styles.note}>{c.nonPlaces.join(', ')}. La carte ne les place pas encore.</p>
        </>
      )}
    </>
  );
}

/** La commune d'un lieu. Inutile de mener à elle quand la page n'en montre qu'une. */
const Appartient = ({ sorte, commune, seule }: { sorte: string; commune: string; seule?: boolean }) => (
  <p className={styles.appartient}>
    {sorte}{' '}
    {seule ? (
      commune
    ) : (
      <Link to={`#${idCommune(commune)}`}>
        <Pastille commune={commune} />
        {commune}
      </Link>
    )}
  </p>
);

/** `seule` : la carte ne montre qu'une commune. */
export function FicheQuartier({ q, seule }: { q: Quartier; seule?: boolean }) {
  return (
    <>
      <h2>{q.nom}</h2>
      <Appartient sorte={`${GENRES[q.genre]} de la commune de`} commune={q.commune} seule={seule} />
      {q.parent && (
        <p className={styles.note}>
          Dans le quartier <Link to={`#${q.parent.id}`}>{q.parent.nom}</Link>
        </p>
      )}
      {q.desaccord ? (
        <p className={styles.attention}>
          Les sources se contredisent. OpenStreetMap le place à {q.commune}, le décret de 1980 le donne à {q.desaccord}, sous le nom « {q.decret} ».
        </p>
      ) : (
        q.decret && <p className={styles.note}>Confirmé par le décret de 1980{q.decret === q.nom ? '.' : `, sous le nom « ${q.decret} ».`}</p>
      )}
      {q.homonymes.map((h) => (
        <p key={h.id} className={styles.attention}>
          Ne confonds pas{INSECABLE}: il y a {h.commune === q.commune ? 'un autre' : 'aussi'} <Link to={`#${h.id}`}>{h.nom}</Link> à {h.commune}.
        </p>
      ))}
      {q.trompeur && (
        <p className={styles.attention}>
          Malgré son nom, ce n'est pas la commune de {q.trompeur}.
        </p>
      )}
      <p className={styles.note}>
        {precision(q)}
        {q.trace ? ' sur OpenStreetMap.' : q.zone ? `${INSECABLE}: les pâtés de maisons les plus proches de son point, à 800 m au plus.` : `${INSECABLE}: son contour n'est pas connu.`}
        {q.autres && ` Aussi écrit ${q.autres.join(', ')}.`}
      </p>
      {q.appuis && (
        <p className={styles.note}>
          OpenStreetMap ne nomme pas ce quartier. Nous l'avons placé au milieu de {q.appuis.length} lieux qui portent son nom{INSECABLE}: {q.appuis.join(', ')}.
        </p>
      )}
    </>
  );
}

export function FicheService({ s, date, seule }: { s: Service; date: string; seule?: boolean }) {
  return (
    <>
      <h2>{s.nom}</h2>
      <Appartient sorte={`${SERVICES[s.type]}, commune de`} commune={s.commune} seule={seule} />
      {s.quartier && (
        <p className={styles.note}>
          {s.quartier.trace ? 'Dans le quartier' : 'Vers le quartier'} <Link to={`#${s.quartier.id}`}>{s.quartier.nom}</Link>
        </p>
      )}
      {s.doute && (
        <p className={styles.attention}>
          Position à vérifier{INSECABLE}: OpenStreetMap le place à deux endroits, à {nombre(s.doute)} m l'un de l'autre.
        </p>
      )}
      {s.note && (
        <p className={styles.attention}>
          {s.note.texte} Source{INSECABLE}: <a href={s.note.lien}>{s.note.source}</a>.
        </p>
      )}
      <p className={styles.note}>
        Source{INSECABLE}: OpenStreetMap, extrait du {jour(date)}. Vérifié le{INSECABLE}: n.d. Fiabilité{INSECABLE}: {{ B: 'B, deux sources. Sa place vient seulement d’OpenStreetMap', C: 'C, une seule source', D: 'D, douteux' }[fiabiliteDe(s)]}.
      </p>
    </>
  );
}
