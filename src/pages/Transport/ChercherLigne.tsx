import { use, useId, useMemo, useState } from 'react';
import { useParametre } from '../../app/useParametre';
import { cadre, chemin, projeter } from '../../carte/projection';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { CarteAbidjan, Lignes, Point, Transport } from '../../data/types';
import { chercherLigne, lireLignes, nomDeLigne, SORTES, type Ligne, type Sorte } from '../../domaines/lignes';
import { francs, nombre } from '../../domaines/outils';
import { duree } from '../../domaines/trajets';
import { Bloc3D } from '../../ui/Bloc3D';
import agriculture from '../Agriculture/Agriculture.module.css';
import culture from '../Culture/Culture.module.css';
import marche from '../Marche/Marche.module.css';
import { Preuve } from '../Preuve';
import styles from './Lignes.module.css';

const VISIBLES = 8;
/** La carte ne s'approche jamais plus que ça : sinon on ne sait plus où on est. */
const LARGE = 70;
const RAPPORT = 0.86;

let lecture: Promise<readonly [CarteAbidjan, Point[][][]]> | null = null;
const lireCarte = () => (lecture ??= Promise.all([charger('abidjan'), charger('lignes-traces').then((t) => t.traces)]));

/** Le trajet d'une ligne sur les communes, vu d'assez loin pour se repérer. */
function CarteDeLigne({ ligne }: { ligne: Ligne }) {
  const [{ communes }, traces] = use(lireCarte());
  const titre = useId();
  const contours = useMemo(() => communes.map((c) => ({ nom: c.nom, d: chemin([c.trace]), cadre: cadre(c.trace) })), [communes]);
  const trace = traces[ligne.rang] ?? [];
  const vu = cadre(trace.flat());
  const l = Math.max(vu.l * 1.25, (vu.h * 1.25) / RAPPORT, LARGE);
  const [x, y] = [vu.x + vu.l / 2 - l / 2, vu.y + vu.h / 2 - (l * RAPPORT) / 2];
  const taille = l * 0.034;
  const bouts = [trace[0]![0]!, trace.at(-1)!.at(-1)!].map(([lon, lat]) => projeter(lon, lat));
  return (
    <svg className={styles.carte} viewBox={[x, y, l, l * RAPPORT].map((v) => v.toFixed(1)).join(' ')} role="img" aria-labelledby={titre}>
      <title id={titre}>{`${nomDeLigne(ligne)}, de ${ligne.de} à ${ligne.a}, sur la carte d'Abidjan`}</title>
      {contours.map((c) => (
        <path key={c.nom} className={styles.commune} d={c.d} />
      ))}
      <path className={styles.trace} d={chemin(trace, false)} />
      {bouts.map(([cx, cy], i) => (
        <circle key={i} className={styles.bout} cx={cx} cy={cy} r={taille * 0.55} />
      ))}
      {contours.map((c) => {
        const [mx, my] = [c.cadre.x + c.cadre.l / 2, c.cadre.y + c.cadre.h / 2];
        const loin = taille * c.nom.length * 0.32;
        return mx > x + loin && mx < x + l - loin && my > y + taille && my < y + l * RAPPORT - taille ? (
          <text key={c.nom} className={styles.nom} x={mx} y={my} fontSize={taille} strokeWidth={taille * 0.2}>
            {c.nom}
          </text>
        ) : null;
      })}
    </svg>
  );
}

export function ChercherLigne({ fichier, numeros }: { fichier: Lignes; numeros: Transport['lignes_bus'] }) {
  const lignes = useMemo(() => lireLignes(fichier), [fichier]);
  const [voulue, choisirSorte] = useParametre('sorte');
  const [choisie, choisirLigne] = useParametre('ligne');
  const [demande, setDemande] = useState('');
  const sorte: Sorte = SORTES.find((s) => s.id === voulue)?.id ?? 'bus';
  const trouvees = chercherLigne(lignes, sorte, demande);
  const demandee = lignes[Number(choisie ?? NaN)];
  const ligne = demandee?.sorte === sorte && (demande === '' || trouvees.includes(demandee)) ? demandee : trouvees[0];
  // La ligne ouverte reste visible, même quand elle est loin dans la liste.
  const montrees = ligne && !trouvees.slice(0, VISIBLES).includes(ligne) ? [ligne, ...trouvees.slice(0, VISIBLES - 1)] : trouvees.slice(0, VISIBLES);
  const dessinee = ligne && (ligne.sorte === 'bus' || ligne.sorte === 'bateau');
  const prix = ligne?.sorte === 'bus' ? numeros.prix.find((p) => p.lignes.includes(ligne.numero ?? ''))?.montant : undefined;
  return (
    <Bloc3D id="chercher" fond="#2b1a2e" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Quelle ligne prendre{INSECABLE}?</h2>
      <div className={`${agriculture.choix} ${culture.boutons}`} style={{ flexWrap: 'wrap' }} role="group" aria-label="Moyen de transport">
        {SORTES.map((s) => (
          <button key={s.id} type="button" aria-pressed={s.id === sorte} onClick={() => choisirSorte(s.id)}>
            {s.nom}
          </button>
        ))}
      </div>
      <div className={styles.deux}>
        <div>
          <label className={styles.demande}>
            <span>Un quartier, une gare, un numéro</span>
            <input type="search" autoComplete="off" placeholder="Angré Plateau" value={demande} onChange={(e) => setDemande(e.target.value)} />
          </label>
          <p className={marche.resume} aria-live="polite">
            {trouvees.length === 0 ? "Aucune ligne notée. Essaie un seul mot, ou un autre moyen de transport." : `${nombre(trouvees.length)} ligne${trouvees.length > 1 ? 's' : ''}${trouvees.length > VISIBLES ? '. Écris un lieu pour trier.' : ''}`}
          </p>
          <ul className={styles.lignes}>
            {montrees.map((l) => (
              <li key={l.rang}>
                <button type="button" aria-pressed={l === ligne} onClick={() => choisirLigne(String(l.rang))}>
                  {l.numero && <b>{l.numero}</b>}
                  <span>
                    {l.de} – {l.a}
                    {!l.numero && l.zone && <small>{l.zone}</small>}
                  </span>
                  <em>{l.minutes === null ? 'n.d.' : duree(l.minutes)}</em>
                </button>
              </li>
            ))}
          </ul>
        </div>
        {ligne && (
          <div>
            <p className={styles.ouverte} aria-live="polite">
              <b>{nomDeLigne(ligne)}</b>
              {ligne.de} – {ligne.a}
              <small>
                {ligne.minutes === null ? 'Durée : n.d.' : `${duree(ligne.minutes)} d'un bout à l'autre`}
                {prix !== undefined && `, ticket à ${francs(prix)}`}
              </small>
            </p>
            {dessinee ? <CarteDeLigne ligne={ligne} /> : <p className={styles.sans}>Le chemin exact n'est pas encore dessiné. Il change souvent selon le chauffeur et les bouchons.</p>}
          </div>
        )}
      </div>
      <Preuve p={fichier} />
    </Bloc3D>
  );
}
