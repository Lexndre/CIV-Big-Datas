import { useState } from 'react';
import { Link } from 'react-router';
import { INSECABLE } from '../../contenu/format';
import type { FicheDeReleve, NosReleves, Releves } from '../../data/types';
import { moisEnClair } from '../../domaines/cout';
import { ecart, ensemble, indice, preuveDeLIndice, suivre, type Suivi } from '../../domaines/indice';
import { aCommune, francs, nombre } from '../../domaines/outils';
import { Bloc3D } from '../../ui/Bloc3D';
import { Marque } from '../../ui/Marque';
import smig from '../Calculs/Smig.module.css';
import { Faits } from '../Culture/Faits';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { lireNombre } from '../Quantite';
import styles from './CoutDeLaVie.module.css';

export interface BasesDeLIndice {
  nos: NosReleves;
  fiche: FicheDeReleve;
  regles: Releves['regles'];
}

const PRIX_MAX = 100_000;
/** Au-delà, la liste devient trop longue : on garde les derniers mois. */
const MOIS_MONTRES = 12;
const majuscule = (t: string) => t[0]!.toUpperCase() + t.slice(1);
const rond = (n: number) => nombre(Math.round(n));

function Commune({ suivi: c, produit, regles }: { suivi: Suivi; produit: string; regles: Releves['regles'] }) {
  const premier = c.mois[0];
  const dernier = c.mois.at(-1);
  const montres = c.mois.slice(-MOIS_MONTRES);
  return (
    <li>
      <h3>{c.commune}</h3>
      <div className={styles.grand}>
        <strong>{dernier ? rond(dernier.indice) : 'n.d.'}</strong>
        {!dernier
          ? 'Pas encore de premier mois'
          : c.mois.length === 1
            ? `Le départ, ${moisEnClair(dernier.mois)}, à ${francs(dernier.prix)}`
            : `${ecart(dernier.indice)} depuis ${moisEnClair(premier!.mois)}`}
      </div>
      {c.mois.length > 1 && (
        <div className={styles.mois}>
          <Parts titre={`L'indice ${aCommune(c.commune)}, mois par mois`} lignes={montres.map((m) => ({ nom: `${majuscule(moisEnClair(m.mois))}, ${francs(m.prix)}`, part: m.indice }))} max={Math.max(...montres.map((m) => m.indice))} ecrire={rond} />
        </div>
      )}
      <p>
        Ce mois-ci{INSECABLE}: {c.ceMois} vendeur{c.ceMois > 1 ? 's' : ''} sur {regles.prix.vendeurs}
      </p>
      <Link to={c.lien} className={styles.noter}>
        Relever {aCommune(c.commune)}
      </Link>
      {dernier && <Preuve p={preuveDeLIndice(produit, c)} />}
    </li>
  );
}

function LeSuivi({ nos, fiche, regles }: BasesDeLIndice) {
  const { produit, communes } = suivre(nos, fiche, regles, 'garba', new Date().toISOString().slice(0, 10));
  const ville = ensemble(communes, regles).at(-1);
  const pretes = communes.filter((c) => c.mois.length).length;
  return (
    <Bloc3D id="suivi" fond="#2b1a2e" encre="#ffffff" flex="1.7 1 520px" rang={0}>
      <h2>Le même plat, mois après mois</h2>
      <p className={styles.sous}>{produit.precision}. Le premier mois compte pour 100.</p>
      <ul className={`${styles.plats} ${styles.deux}`}>
        {communes.map((c) => (
          <Commune key={c.commune} suivi={c} produit={produit.nom} regles={regles} />
        ))}
      </ul>
      <Faits
        lignes={[
          [
            <>
              Toutes les communes ensemble
              <small>{ville ? `${ville.communes} communes, ${moisEnClair(ville.mois)}` : `Il en faut ${regles.prix.communes}, il y en a ${pretes}`}</small>
            </>,
            ville ? rond(ville.indice) : 'n.d.',
          ],
        ]}
      />
      <p>
        <Marque sorte="releve" /> Cinq vendeurs par commune, chaque mois.
      </p>
    </Bloc3D>
  );
}

/** Le même prix deux fois au départ : c'est le visiteur qui fait bouger l'indice. */
function Lire({ depart }: { depart: number }) {
  const [saisies, setSaisies] = useState({ avant: String(depart), apres: String(depart) });
  const avant = lireNombre(saisies.avant, PRIX_MAX);
  const apres = lireNombre(saisies.apres, PRIX_MAX);
  const valeur = avant && apres ? indice(avant, apres) : null;
  const champ = (nom: string, cle: keyof typeof saisies) => (
    <label className={smig.champ}>
      <span>{nom}</span>
      <input type="text" inputMode="numeric" value={saisies[cle]} onChange={(e) => setSaisies({ ...saisies, [cle]: e.target.value })} />
      <small>F</small>
    </label>
  );
  const change = valeur === null ? 0 : Math.round(valeur) - 100;
  return (
    <Bloc3D id="lire" fond="#f5b32a" encre="#2b1a2e" flex="1 1 320px" rang={1}>
      <h2>Un indice, c'est quoi{INSECABLE}?</h2>
      <p className={styles.sous}>
        Il dit si un prix monte ou baisse. <b>100</b>, c'est le départ. <b>110</b>, c'est 10{INSECABLE}% plus cher. <b>90</b>, c'est 10{INSECABLE}% moins cher.
      </p>
      <p>Change le deuxième prix pour voir.</p>
      <div className={`${styles.champs} ${styles.deux}`}>
        {champ('Le premier mois', 'avant')}
        {champ('Aujourd\'hui', 'apres')}
      </div>
      <div className={styles.grand} aria-live="polite">
        <strong>{valeur === null ? 'n.d.' : rond(valeur)}</strong>
        {valeur === null ? 'Il faut deux prix.' : change ? `Le prix a ${change > 0 ? 'monté' : 'baissé'} de ${nombre(Math.abs(change))}${INSECABLE}%.` : 'Le prix est le même.'}
      </div>
    </Bloc3D>
  );
}

export const Indice = ({ depart, ...bases }: BasesDeLIndice & { depart: number }) => (
  <section id="indice" className={population.evolution}>
    <h2>Notre indice du garba</h2>
    <div className={prix.caisses}>
      <LeSuivi {...bases} />
      <Lire depart={depart} />
    </div>
  </section>
);
