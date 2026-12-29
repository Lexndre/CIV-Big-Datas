import { useState } from 'react';
import { chezToiDans, useChezToi } from '../../app/useChezToi';
import type { Pays } from '../../carte/pays';
import { INSECABLE } from '../../contenu/format';
import type { Population } from '../../data/types';
import { arrondir } from '../../domaines/economie';
import { VILLE_PAR_DEFAUT } from '../../domaines/marche';
import { francs, nombre } from '../../domaines/outils';
import { avecUnSmig, classerPar, mesures, panier, paniers, preuveDesPaniers, preuveIci, regionDe, sans, type Classee } from '../../domaines/panier';
import type { BasesDuMois } from '../../domaines/smig';
import { duree, gainParHeure, heuresDuMois } from '../../domaines/temps';
import { Bloc3D } from '../../ui/Bloc3D';
import { Faits } from '../Culture/Faits';
import marche from '../Marche/Marche.module.css';
import { NotreCalcul } from '../NotreCalcul';
import population from '../Population/Population.module.css';
import prix from '../Prix/Prix.module.css';
import saisie from './Smig.module.css';
import styles from './Villes.module.css';

/** Du moins cher au plus cher, sur le fond sombre de la caisse. */
const TEINTES = ['#6b4a2b', '#96651f', '#c4861f', '#f5b32a', '#ffe3a1'];
const VILLE_DE_DEPART = 'korhogo';

export interface BasesDesVilles extends BasesDuMois {
  population: Population;
  pays: Pays;
}

interface CarteProps {
  pays: Pays;
  regions: Population['regions']['liste'];
  classement: readonly Classee[];
  ville: string;
  choisir: (id: string) => void;
}

/** La carte répète le classement : la liste « Ta ville » fait la même chose au clavier. */
function Carte({ pays, regions, classement, ville, choisir }: CarteProps) {
  const { x, y, l, h } = pays.cadre;
  const connues = classement.filter((c) => c.valeur !== null);
  const parRegion = new Map(classement.map((c) => [regionDe(c.region, regions), c]));
  const teinte = (c: Classee | undefined) => (c && c.valeur !== null ? TEINTES[Math.floor((connues.indexOf(c) / connues.length) * TEINTES.length)]! : 'rgb(255 255 255 / 14%)');
  const ici = pays.lieux.regions.find((r) => parRegion.get(r.id)?.id === ville);
  return (
    <svg className={styles.carte} viewBox={`${x - 0.6} ${y - 0.6} ${l + 1.2} ${h + 1.2}`} aria-hidden="true">
      {pays.lieux.regions.map((r) => {
        const c = parRegion.get(r.id);
        return (
          <path key={r.id} d={r.trace} fill={teinte(c)} className={c ? styles.touche : undefined} onClick={c && (() => choisir(c.id))}>
            <title>{c ? `${c.nom} : ${c.valeur === null ? 'n.d.' : francs(arrondir(c.valeur))}` : `${r.nom} : pas de ville relevée`}</title>
          </path>
        );
      })}
      {ici && <path d={ici.trace} className={styles.contour} />}
      {ici && (
        <text x={ici.centre[0]} y={ici.centre[1]}>
          {classement.find((c) => c.id === ville)!.nom}
        </text>
      )}
    </svg>
  );
}

export function Villes({ depart, ...bases }: BasesDesVilles & { depart: string | null }) {
  const { budget, prix: tarifs, logement } = bases;
  const { villes } = bases.marche.bulletin;
  const chezMoi = useChezToi();
  const [ville, setVille] = useState(villes.some((v) => v.id === depart) ? depart! : (chezToiDans(chezMoi, villes)?.id ?? VILLE_DE_DEPART));
  const [mesure, setMesure] = useState('panier');

  const classement = classerPar(bases, mesure);
  const connues = classement.filter((c) => c.valeur !== null);
  const max = connues.at(-1)!.valeur!;
  const tous = paniers(bases);
  const ici = panier(bases, ville);
  const abidjan = panier(bases, VILLE_PAR_DEFAUT);
  // Sans les aliments qui n'ont pas de prix ici, pour comparer la même marmite.
  const memeMarmite = abidjan.lignes.reduce((t, l, i) => t + (ici.lignes[i]!.cout === null ? 0 : l.cout!), 0);
  const ecart = Math.round((ici.total / memeMarmite - 1) * 100);
  const seul = avecUnSmig(bases, ville, 1);
  const famille = avecUnSmig(bases, ville, 5);
  const { semaine } = budget.duree;
  const terrain = logement.terrains.lieux.find((l) => l.id === ville);
  const rond = (n: number) => (n < 0 ? `− ${francs(arrondir(-n))}` : francs(arrondir(n)));

  return (
    <section id="villes" className={population.evolution}>
      <h2>Et dans ta ville{INSECABLE}?</h2>
      <div className={prix.caisses}>
        <Bloc3D id="carte-des-prix" fond="#2b1a2e" encre="#ffffff" flex="1 1 100%" rang={0}>
          <h2>La même marmite, ville par ville</h2>
          <div className={styles.choix}>
            <label className={saisie.champ}>
              <span>Ta ville</span>
              <select value={ville} onChange={(e) => setVille(e.target.value)}>
                {villes
                  .toSorted((a, b) => a.nom.localeCompare(b.nom, 'fr'))
                  .map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.nom}
                    </option>
                  ))}
              </select>
            </label>
            <label className={saisie.champ}>
              <span>Que comparer{INSECABLE}?</span>
              <select value={mesure} onChange={(e) => setMesure(e.target.value)}>
                {mesures(bases).map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nom}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className={styles.deux}>
            <div>
              <Carte pays={bases.pays} regions={bases.population.regions.liste} classement={classement} ville={ville} choisir={setVille} />
              <p className={styles.legende}>
                <span>{francs(arrondir(connues[0]!.valeur!))}</span>
                {TEINTES.map((t) => (
                  <i key={t} style={{ background: t }} />
                ))}
                <span>{francs(arrondir(max))}</span>
              </p>
              <p>Une ville relevée par région. En gris, il manque un prix.</p>
            </div>
            <ol className={styles.rangs} aria-label="Les villes, de la moins chère à la plus chère">
              {classement.map((c) => (
                <li key={c.id} className={c.id === ville ? styles.ici : undefined}>
                  <span>{c.nom}</span>
                  <i aria-hidden="true">
                    <i style={{ width: `${((c.valeur ?? 0) / max) * 100}%` }} />
                  </i>
                  <b>{c.valeur === null ? 'n.d.' : francs(arrondir(c.valeur))}</b>
                </li>
              ))}
            </ol>
          </div>
          <NotreCalcul p={preuveDesPaniers(bases)}>
            {mesure === 'panier' ? "Les quantités d'un mois pour une personne × les prix du marché de la semaine, avec le riz le moins cher." : 'Le prix moyen du kilo cette semaine-là.'}
          </NotreCalcul>
        </Bloc3D>
      </div>
      <div className={prix.caisses}>
        <Bloc3D id="ici" fond="#f5b32a" encre="#2b1a2e" flex="1.5 1 440px" rang={1}>
          <h2>La marmite à {ici.nom}</h2>
          <div aria-live="polite" className={styles.bilan}>
            <strong>{francs(arrondir(ici.total))}</strong>
            <p>
              pour une personne et un mois{ici.manque.length > 0 && `, ${sans(ici.manque)}`}.{' '}
              {ville !== VILLE_PAR_DEFAUT && (ecart ? `C'est ${nombre(Math.abs(ecart))}${INSECABLE}% ${ecart < 0 ? 'de moins' : 'de plus'} qu'à Abidjan.` : "C'est comme à Abidjan.")}
            </p>
          </div>
          <ol className={styles.bandes} aria-label="Le prix du kilo ici et ailleurs">
            {ici.lignes
              .filter((l) => l.prix !== 'pain' && l.prix !== 'huile')
              .map((l) => {
                const autres = tous.map((p) => p.lignes.find((x) => x.id === l.id)!.kilo).filter((n) => n !== null);
                const [bas, haut] = [Math.min(...autres), Math.max(...autres)];
                const place = (n: number) => `${((n - bas) / (haut - bas)) * 100}%`;
                return (
                  <li key={l.id}>
                    <span>{l.nom}</span>
                    <b>{l.kilo === null ? 'n.d.' : `${francs(l.kilo)} le kilo`}</b>
                    <i aria-hidden="true">
                      {autres.map((n, i) => (
                        <i key={i} style={{ left: place(n) }} />
                      ))}
                      {l.kilo !== null && <u style={{ left: place(l.kilo) }} />}
                    </i>
                    <small>{francs(bas)}</small>
                    <small>{francs(haut)}</small>
                  </li>
                );
              })}
          </ol>
          <NotreCalcul p={preuveDesPaniers(bases)}>Un point par ville, de la moins chère à la plus chère. Le grand rond, c'est {ici.nom}.</NotreCalcul>
        </Bloc3D>
        <Bloc3D id="smig-ici" fond="#1f57a4" encre="#ffffff" flex="1 1 320px" rang={2}>
          <h2>Un SMIG à {ici.nom}</h2>
          <p className={marche.resume}>Un mois, pour une personne seule, sans prime</p>
          <Faits
            lignes={[
              ['Reçu, après les retenues', rond(seul.net)],
              ['Nourriture', `− ${rond(seul.nourriture)}`],
              ['Courant, gaz et eau', `− ${rond(seul.charges)}`],
              ['Reste avant le loyer', <strong key="reste" className={saisie.net}>{rond(seul.reste)}</strong>],
              ['Avec cinq personnes', rond(famille.reste)],
              ['Travail pour la marmite', duree(ici.total / gainParHeure(tarifs.smig.montant, semaine), heuresDuMois(semaine))],
              ['Un mètre carré de terrain', terrain ? (terrain.min === null ? `au plus ${francs(terrain.max)}` : `dès ${francs(terrain.min)}`) : 'n.d.'],
            ]}
          />
          <p>
            {ville === VILLE_PAR_DEFAUT
              ? `La prime de transport ajoute ${francs(budget.prime.abidjan)}, si l'employeur la paie.`
              : `Le loyer et les trajets ne sont pas relevés ici. La prime de transport ajoute ${nombre(budget.prime.ailleurs[0])} à ${francs(budget.prime.ailleurs[1])} selon la ville, si l'employeur la paie.`}
            {!seul.complet && ` La marmite est comptée ${sans(ici.manque)}.`}
          </p>
          <NotreCalcul p={preuveIci(bases)}>Le SMIG net, moins la marmite et les charges, aux mêmes quantités partout.</NotreCalcul>
        </Bloc3D>
      </div>
    </section>
  );
}
