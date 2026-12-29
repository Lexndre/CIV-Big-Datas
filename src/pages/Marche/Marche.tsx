import { useId, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { chezToiDans, useChezToi } from '../../app/useChezToi';
import { INSECABLE } from '../../contenu/format';
import type { PreuvePrix, PrixMarche, ReleveMarche } from '../../data/types';
import { classer, fourchette, lieux, VILLE_PAR_DEFAUT } from '../../domaines/marche';
import { francs, jour } from '../../domaines/outils';
import { Bloc3D } from '../../ui/Bloc3D';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { Tableau } from '../Tableau';
import styles from './Marche.module.css';

/** Le bulletin de la semaine : ta ville d'un côté, toutes les villes de l'autre. */
export function Bulletin({ b }: { b: PrixMarche['bulletin'] }) {
  const id = useId();
  const { hash } = useLocation();
  const naviguer = useNavigate();
  const chezMoi = useChezToi();
  const [choix, setChoix] = useState(b.produits[0]!.id);
  const ville = b.villes.find((v) => v.id === hash.slice(1)) ?? chezToiDans(chezMoi, b.villes) ?? b.villes.find((v) => v.id === VILLE_PAR_DEFAUT)!;
  const produit = b.produits.find((p) => p.id === choix)!;
  const rang = classer(b.villes, produit);
  const bas = rang[0]!.moyen;
  const haut = rang.at(-1)!.moyen;
  const noms = (montant: number) => lieux(rang.filter((v) => v.moyen === montant).map((v) => v.nom));
  const absentes = b.villes.filter((v) => !produit.prix[v.id]).map((v) => v.nom);
  return (
    <>
      <Bloc3D id="villes" fond="#0f7a4c" encre="#ffffff" flex="1 1 320px" rang={0}>
        <label className={styles.ville}>
          <span>Ta ville</span>
          <select value={ville.id} onChange={(e) => void naviguer(`#${e.target.value}`, { replace: true, preventScrollReset: true })}>
            {b.villes
              .toSorted((x, y) => x.nom.localeCompare(y.nom, 'fr'))
              .map((v) => (
                <option key={v.id} value={v.id}>
                  {v.nom}
                </option>
              ))}
          </select>
        </label>
        <table className={styles.produits}>
          <caption>Prix moyen du kilo. Touche un produit pour comparer les villes.</caption>
          <tbody>
            {b.produits.map((p) => {
              const ici = p.prix[ville.id];
              return (
                <tr key={p.id}>
                  <th scope="row">
                    <button type="button" aria-pressed={p.id === choix} onClick={() => setChoix(p.id)}>
                      {p.nom}
                      {p.precision && <small> {p.precision}</small>}
                    </button>
                  </th>
                  <td>
                    {ici ? francs(ici[2]) : 'n.d.'}
                    {ici && ici[0] !== ici[1] && <small>{fourchette(ici[0], ici[1])}</small>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <Preuve p={b} />
      </Bloc3D>
      <Bloc3D id="comparer" fond="#f5b32a" encre="#2b1a2e" flex="1.9 1 480px" rang={1}>
        <h2 id={`${id}-t`}>{produit.nom}, ville par ville</h2>
        <p className={styles.resume} aria-live="polite">
          Le moins cher{INSECABLE}: {francs(bas)} {noms(bas)}. Le plus cher{INSECABLE}: {francs(haut)} {noms(haut)}.
        </p>
        <ol className={styles.rang} aria-labelledby={`${id}-t`}>
          {rang.map((v) => (
            <li key={v.id} className={v.id === ville.id ? styles.ici : undefined} title={v.mini === v.maxi ? undefined : `${v.nom}, ${fourchette(v.mini, v.maxi)}`}>
              <span>{v.nom}</span>
              <i aria-hidden="true">
                <i style={{ width: `${(v.moyen / haut) * 100}%` }} />
              </i>
              <b>{francs(v.moyen)}</b>
            </li>
          ))}
        </ol>
        {absentes.length > 0 && <p className={styles.absentes}>Pas de prix cette semaine{INSECABLE}: {absentes.join(', ')}.</p>}
      </Bloc3D>
    </>
  );
}

/** Un prix noté sur place, un marché après l'autre. */
export const SurPlace = ({ liste }: { liste: PreuvePrix & { releves: ReleveMarche[] } }) => (
  <>
    <p className={prix.periode}>Relevé le {jour(liste.releves[0]!.date)}</p>
    <Tableau titre="Lieu" colonne={`Le ${liste.releves[0]!.unite}`} lignes={liste.releves.map((r) => ({ nom: r.lieu, montant: r.montant }))} />
    <Preuve p={liste} />
  </>
);
