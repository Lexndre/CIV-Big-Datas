import { Link } from 'react-router';
import { ecrireCalcul, ecrirePart, type Bloc, type PartieDeSujet, type SujetEnDonnees } from '../domaines/sujets';
import { Bloc3D, GrosChiffre } from '../ui/Bloc3D';
import { propre } from './Culture/propre';
import { CourbeChoisie } from './CourbeChoisie';
import styles from './EnDonnees.module.css';
import { NotreCalcul } from './NotreCalcul';
import { Partie, Rangee } from './Partie';
import { Parts } from './Parts';
import { Preuve } from './Preuve';
import { regrouperSources } from './sources';

/** Fond et encre, à tour de rôle : deux blocs voisins n'ont jamais la même couleur. */
const COULEURS = [
  ['#b8350f', '#ffffff'],
  ['#1b6f80', '#ffffff'],
  ['#f5b32a', '#2b1a2e'],
  ['#6d3a83', '#ffffff'],
  ['#0f7a4c', '#ffffff'],
  ['#2b1a2e', '#ffffff'],
  ['#1f57a4', '#ffffff'],
] as const;

/** Ce que pèse un bloc : un bloc long prend plus de largeur que son voisin. */
const poids = (b: Bloc) => Math.min(2, 1 + ((b.courbe ? 8 : 0) + (b.parts?.lignes.length ?? 0) + (b.lignes?.length ?? 0) + (b.etapes?.length ?? 0) * 2 + [b.texte ?? []].flat().join('').length / 90) / 14).toFixed(2);

function UnBloc({ b, couleur, rang }: { b: Bloc; couleur: number; rang: number }) {
  const [fond, encre] = COULEURS[couleur % COULEURS.length]!;
  return (
    <Bloc3D id={b.id} fond={fond} encre={encre} flex={b.large ? '1 1 100%' : `${poids(b)} 1 300px`} rang={rang}>
      <h2>{propre(b.titre)}</h2>
      {b.gros && (
        <div className={styles.gros}>
          <GrosChiffre taille={b.gros.valeur.length > 12 ? 40 : 56}>{propre(b.gros.valeur)}</GrosChiffre>
          <p>{propre(b.gros.phrase)}</p>
        </div>
      )}
      {b.etapes && (
        <ol className={styles.etapes}>
          {b.etapes.map((e) => (
            <li key={e}>{propre(e)}</li>
          ))}
        </ol>
      )}
      {[b.texte ?? []].flat().map((t) => (
        <p key={t}>{propre(t)}</p>
      ))}
      {b.parts && (
        <div className={styles.parts}>
          <Parts
            titre={propre(b.parts.titre)}
            lignes={b.parts.lignes.map(([nom, part, detail]) => ({ nom: propre(nom), part, ...(detail && { detail: propre(detail) }) }))}
            max={b.parts.max ?? Math.max(...b.parts.lignes.map(([, part]) => part ?? 0))}
            ecrire={ecrirePart(b.parts.unite)}
            colonnes={b.large && b.parts.lignes.length > 7}
          />
        </div>
      )}
      {b.courbe && <CourbeChoisie id={b.id} {...b.courbe} />}
      {b.lignes && (
        <dl className={styles.lignes}>
          {b.lignes.map(([nom, valeur]) => (
            <div key={nom}>
              <dt>{propre(nom)}</dt>
              <dd>{propre(valeur)}</dd>
            </div>
          ))}
        </dl>
      )}
      {b.lien &&
        (b.lien[1].startsWith('/') || b.lien[1].startsWith('#') ? (
          <Link to={b.lien[1]} className={styles.lien}>
            {propre(b.lien[0])}
          </Link>
        ) : (
          <a href={b.lien[1]} className={styles.lien} rel="noreferrer">
            {propre(b.lien[0])}
          </a>
        ))}
      {b.calcul ? <NotreCalcul p={b.preuve}>{propre(ecrireCalcul(b.calcul))}</NotreCalcul> : <Preuve p={b.preuve} />}
    </Bloc3D>
  );
}

export function PartiesEnDonnees({ parties }: { parties: readonly PartieDeSujet[] }) {
  let couleur = 0;
  return parties.map((p) => (
    <Partie key={p.id} id={p.id} titre={propre(p.titre)}>
      <Rangee>
        {p.blocs.map((b, i) => (
          <UnBloc key={b.id} b={b} couleur={couleur++} rang={i % 3} />
        ))}
      </Rangee>
    </Partie>
  ));
}

export const sourcesDuSujet = ({ parties }: SujetEnDonnees) => regrouperSources(parties.flatMap((p) => p.blocs.map((b) => ({ quoi: propre(b.titre), sources: b.preuve.sources }))));
