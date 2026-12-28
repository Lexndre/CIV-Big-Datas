import { Link } from 'react-router';
import { INSECABLE } from '../../contenu/format';
import { moisEnClair, montantPublie, type Plat } from '../../domaines/cout';
import { francs } from '../../domaines/outils';
import { Bloc3D } from '../../ui/Bloc3D';
import { Marque } from '../../ui/Marque';
import { Faits } from '../Culture/Faits';
import styles from './CoutDeLaVie.module.css';

interface ProduitsProps {
  id: string;
  titre: string;
  liste: readonly Plat[];
  rang: number;
}

/** Les produits de la fiche : le prix lu ailleurs, le nôtre, et un bouton pour en noter un. */
export const Produits = ({ id, titre, liste, rang }: ProduitsProps) => (
  <Bloc3D id={id} fond="#2b1a2e" encre="#ffffff" flex="1 1 100%" rang={rang}>
    <h2>{titre}</h2>
    <p className={styles.sous}>Tu connais un prix{INSECABLE}? Note-le sur la fiche. Il faut cinq vendeurs dans une commune pour publier.</p>
    <ul className={`${styles.plats} ${liste.length === 4 ? styles.quatre : ''}`}>
      {liste.map((p) => (
        <li key={p.id} id={p.id}>
          <h3>{p.nom}</h3>
          <p>{p.precision}</p>
          <Faits
            lignes={[
              [
                <>
                  Prix publié
                  <small>{p.publie ? `${p.publie.quoi}, ${moisEnClair(p.publie.debut)}` : 'Aucun avec un lieu et une date'}</small>
                </>,
                p.publie ? montantPublie(p.publie) : 'n.d.',
              ],
              ...(p.anous.length
                ? p.anous.map((a) => [<span key={a.cle}><Marque sorte="releve" /> {a.commune}</span>, <Link key={a.cle} to="/releves#nos-prix">{francs(a.milieu)}</Link>] as const)
                : [['Notre relevé', 'n.d.'] as const]),
            ]}
          />
          <Link to={p.lien} className={styles.noter}>
            Noter un prix<span className={styles.cache}>{INSECABLE}: {p.nom}</span>
          </Link>
        </li>
      ))}
    </ul>
  </Bloc3D>
);
