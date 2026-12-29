import { use } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { chezToiDans, useChezToi } from '../../app/useChezToi';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { choisirDeux, citer, dire, mettreCoteACote, ouvrirComparaison, SORTES, type Comparable, type Comparaison, type Cote } from '../../domaines/comparer';
import { DESSINS } from '../../domaines/dessins';
import { estUnCalcul } from '../../domaines/marques';
import { nombre } from '../../domaines/outils';
import { cheminComparer } from '../../domaines/registre';
import { Marque } from '../../ui/Marque';
import commune from '../Abidjan/Commune.module.css';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import communs from '../pratique.module.css';
import styles from './Comparer.module.css';

type Deux = readonly [Comparable, Comparable];
/** Le premier lieu est orange, le second bleu, partout sur la page. */
const TEINTES = [styles.un, styles.deux] as const;

/** Où sont les deux lieux. Le reste de la carte est là pour se repérer. */
function PetiteCarte({ fond, lieux }: { fond: Comparaison['fond']; lieux: Deux }) {
  const { x, y, l, h } = fond.cadre;
  const bord = l * 0.03;
  return (
    <svg className={styles.carte} viewBox={[x - bord, y - bord, l + 2 * bord, h + 2 * bord].join(' ')} role="img" aria-label={`Carte : ${lieux[0].nom} en orange, ${lieux[1].nom} en bleu`}>
      <path d={fond.surface} className={styles.surface} />
      <path d={fond.lignes} className={styles.lignes} />
      {lieux.map((v, i) => (v.trace ? <path key={v.id} d={v.trace} className={TEINTES[i]} /> : v.point && <circle key={v.id} cx={v.point[0]} cy={v.point[1]} r={l * 0.032} className={TEINTES[i]} />))}
    </svg>
  );
}

function Choix({ comparaison, lieux, i, choisir }: { comparaison: Comparaison; lieux: Deux; i: 0 | 1; choisir: (i: 0 | 1, id: string) => void }) {
  const lieu = lieux[i];
  return (
    <div className={styles.choix}>
      <i className={TEINTES[i]} />
      <select aria-label={i === 0 ? 'Premier lieu' : 'Deuxième lieu'} value={lieu.id} onChange={(e) => choisir(i, e.target.value)}>
        {comparaison.lieux
          .toSorted((a, b) => a.nom.localeCompare(b.nom, 'fr'))
          .map((l) => (
            <option key={l.id} value={l.id}>
              {l.nom}
            </option>
          ))}
      </select>
      <p>
        <b>{nombre(lieu.habitants)}</b> habitants
      </p>
      <Link to={lieu.suite.lien}>{lieu.suite.texte}</Link>
    </div>
  );
}

const Case = ({ c, i }: { c: Cote; i: 0 | 1 }) => (
  <td>
    <b>{c.valeur}</b>
    {c.pour && <small>{c.pour}</small>}
    <span className={styles.barre} aria-hidden="true">
      <i className={TEINTES[i]} style={{ transform: `scaleX(${c.part.toFixed(3)})` }} />
    </span>
  </td>
);

function Theme({ theme, lieux }: { theme: Comparaison['themes'][number]; lieux: Deux }) {
  const { rangees } = mettreCoteACote(theme.mesures, lieux);
  if (rangees.length === 0) return null;
  const limites = [...new Set(rangees.flatMap(({ mesure: m }) => m.limite ?? []))];
  return (
    <section className={styles.theme} aria-labelledby={`theme-${theme.id}`}>
      <h2 id={`theme-${theme.id}`}>
        <svg viewBox="0 0 96 96" aria-hidden="true">
          {DESSINS[theme.dessin]}
        </svg>
        {theme.nom}
      </h2>
      <table>
        <thead>
          <tr>
            <th scope="col">{lieux[0].nom}</th>
            <td />
            <th scope="col">{lieux[1].nom}</th>
          </tr>
        </thead>
        <tbody>
          {rangees.map(({ mesure, cotes, ecart }) => (
            <tr key={mesure.id} id={mesure.id}>
              <Case c={cotes[0]} i={0} />
              <th scope="row">
                {mesure.nom}
                {estUnCalcul(mesure.source) && (
                  <div className={styles.marque}>
                    <Marque />
                  </div>
                )}
                <small>{ecart && (ecart.cote === null ? ecart.texte : `${lieux[ecart.cote].nom}${INSECABLE}: ${ecart.texte}`)}</small>
              </th>
              <Case c={cotes[1]} i={1} />
            </tr>
          ))}
        </tbody>
      </table>
      <details>
        <summary>Ce que compte chaque ligne</summary>
        <ul>
          {rangees.map(({ mesure: m }) => (
            <li key={m.id}>
              <b>{m.nom}</b>
              {INSECABLE}: {m.unite}.
            </li>
          ))}
          {limites.map((l) => (
            <li key={l}>
              <b>À savoir</b>
              {INSECABLE}: {l}
            </li>
          ))}
        </ul>
      </details>
      <p className={styles.sources}>Sources{INSECABLE}: {citer(rangees.map((r) => r.mesure))}.</p>
    </section>
  );
}

function Contenu({ comparaison }: { comparaison: Comparaison }) {
  const [params, setParams] = useSearchParams();
  const chezMoi = useChezToi();
  const lieux = choisirDeux(comparaison, params.get('a') ?? (params.has('b') ? null : (chezToiDans(chezMoi, comparaison.lieux)?.id ?? null)), params.get('b'));
  const vides = comparaison.themes.flatMap((t) => mettreCoteACote(t.mesures, lieux).vides);
  const choisir = (i: 0 | 1, id: string) => {
    // On lit l'adresse au moment du choix : la page peut avoir un instant de retard sur elle.
    const ici = new URLSearchParams(window.location.search);
    const deux = ici.has('a') || ici.has('b') ? choisirDeux(comparaison, ici.get('a'), ici.get('b')).map((l) => l.id) : lieux.map((l) => l.id);
    // Choisir le lieu d'en face échange les deux.
    if (deux[1 - i] === id) deux[1 - i] = deux[i]!;
    deux[i] = id;
    setParams({ a: deux[0]!, b: deux[1]! }, { replace: true, preventScrollReset: true });
  };
  return (
    <>
      <title>{`${lieux[0].nom} et ${lieux[1].nom}, côte à côte · ${NOM_SITE}`}</title>
      <main>
        <div className={commune.ouverture}>
          <div className={commune.tete}>
            <h1>Compare deux lieux</h1>
            <nav className={styles.sortes} aria-label="Que veux-tu comparer ?">
              {SORTES.map((s) => (
                <Link key={s.id} to={cheminComparer(s.id)} aria-current={s.id === comparaison.sorte ? 'page' : undefined}>
                  {s.nom}
                </Link>
              ))}
            </nav>
          </div>
          <div className={styles.duel}>
            <Choix comparaison={comparaison} lieux={lieux} i={0} choisir={choisir} />
            <PetiteCarte fond={comparaison.fond} lieux={lieux} />
            <Choix comparaison={comparaison} lieux={lieux} i={1} choisir={choisir} />
          </div>
          <p className={styles.phrase} aria-live="polite">
            {comparaison.sorte === 'villes' && 'Avec les villages autour, '}
            {dire(lieux)}
          </p>
        </div>
        <div className={commune.fond}>
          <div className={commune.corps}>
            <div className={styles.themes}>
              {comparaison.themes.map((t) => (
                <Theme key={t.id} theme={t} lieux={lieux} />
              ))}
            </div>
            {vides.length > 0 && (
              <p className={styles.vides}>
                <b>Pas de chiffre pour ces deux lieux{INSECABLE}:</b> {vides.map((m) => m.nom).join(`${INSECABLE}; `)}.
              </p>
            )}
            <section id="methode" className={styles.methode}>
              <h2>Méthode</h2>
              <div className={communs.explications}>
                <p>
                  <b>Lire les barres.</b> À chaque ligne, la barre la plus longue est celle du plus grand nombre. Le plus grand n'est pas toujours le mieux{INSECABLE}: plus il y a d'habitants pour une pharmacie, moins le lieu est bien servi.
                </p>
                <p>
                  <b>Deux lieux de taille différente.</b> Un grand lieu a presque toujours plus de tout. Regarde plutôt les lignes ramenées aux habitants, comme «{INSECABLE}Habitants par pharmacie{INSECABLE}». «{INSECABLE}n.d.{INSECABLE}» veut dire que la source ne donne pas de chiffre.
                </p>
              </div>
            </section>
          </div>
        </div>
        <Contribuer />
      </main>
    </>
  );
}

function Ouverte({ promesse }: { promesse: Promise<Comparaison> }) {
  return <Contenu comparaison={use(promesse)} />;
}

/** Deux villes, deux régions ou deux communes d'Abidjan, avec les mêmes chiffres côte à côte. */
export default function Comparer() {
  const chezMoi = useChezToi();
  const promesse = ouvrirComparaison(useParams().sorte ?? (chezMoi ? (`${chezMoi.sorte}s` as const) : 'villes'));
  if (!promesse) return <Navigate to={cheminComparer('villes')} replace />;
  return (
    <Cadre pleinEcran>
      <Entete />
      <Ouverte promesse={promesse} />
    </Cadre>
  );
}
