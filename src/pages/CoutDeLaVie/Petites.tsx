import { useState } from 'react';
import { Link } from 'react-router';
import { INSECABLE } from '../../contenu/format';
import { preuveDuCalcul } from '../../domaines/calculs';
import { auKilo, laCouche, moisEnClair, petitesDepenses, preuveDesPetites, robinetOuSachet, telephoneDuMois, type BasesDuCout, type Habitudes, type Plat } from '../../domaines/cout';
import { arrondir } from '../../domaines/economie';
import { aCommune, enPart, francs, nombre } from '../../domaines/outils';
import { Bloc3D } from '../../ui/Bloc3D';
import smig from '../Calculs/Smig.module.css';
import { Faits } from '../Culture/Faits';
import { NotreCalcul } from '../NotreCalcul';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import prix from '../Prix/Prix.module.css';
import { lireNombre } from '../Quantite';
import styles from './CoutDeLaVie.module.css';
import { Produits } from './Produits';

const CHAMPS = [
  { id: 'eau', nom: "Sachets d'eau", unite: 'par jour', max: 50 },
  { id: 'couches', nom: 'Couches', unite: 'par jour', max: 30 },
  { id: 'savon', nom: 'Savons', unite: 'par mois', max: 50 },
  { id: 'lessive', nom: 'Paquets de lessive', unite: 'par mois', max: 20 },
  { id: 'telephone', nom: 'Téléphone', unite: 'F par mois', max: 200_000 },
] as const satisfies readonly { id: keyof Habitudes; nom: string; unite: string; max: number }[];

const ou0 = (n: number) => (n ? francs(n) : `0${INSECABLE}F`);

/** Des petites sommes, ajoutées sur un mois. */
function PetitAPetit({ bases }: { bases: BasesDuCout }) {
  const [saisies, setSaisies] = useState<Record<keyof Habitudes, string>>({ eau: '2', couches: '0', savon: '2', lessive: '1', telephone: String(telephoneDuMois(bases)) });
  const habitudes = Object.fromEntries(CHAMPS.map((c) => [c.id, lireNombre(saisies[c.id], c.max) ?? 0])) as unknown as Habitudes;
  const { lignes, total, part } = petitesDepenses(bases, habitudes);
  return (
    <Bloc3D id="petit-a-petit" fond="#0f7a4c" encre="#ffffff" flex="1.7 1 520px" rang={0}>
      <h2>Petit à petit, combien{INSECABLE}?</h2>
      <div className={styles.champs}>
        {CHAMPS.map((c) => (
          <label key={c.id} className={smig.champ}>
            <span>{c.nom}</span>
            <input type="text" inputMode="numeric" value={saisies[c.id]} onChange={(e) => setSaisies({ ...saisies, [c.id]: e.target.value })} />
            <small>{c.unite}</small>
          </label>
        ))}
      </div>
      <div className={styles.compte} aria-live="polite">
        <p className={styles.total}>
          Tu paies <strong>{ou0(total)}</strong> par mois, soit {total ? enPart(part) : `0${INSECABLE}%`} du SMIG
        </p>
        <Parts titre="Les petites dépenses du mois" lignes={lignes.map((l) => ({ nom: l.nom, part: l.cout }))} max={Math.max(...lignes.map((l) => l.cout), 1)} ecrire={ou0} />
      </div>
      <NotreCalcul p={preuveDesPetites(bases)}>Les quantités sont nos exemples{INSECABLE}: mets les tiennes. Un mois compte 30 jours.</NotreCalcul>
    </Bloc3D>
  );
}

function Sachet({ bases }: { bases: BasesDuCout }) {
  const { eau } = bases.cout;
  const { robinet, sachets, milleLitres, fois } = robinetOuSachet(bases);
  return (
    <Bloc3D id="sachet" fond="#1b6f80" encre="#ffffff" flex="1 1 340px" rang={1}>
      <h2>L'eau en sachet ou au robinet{INSECABLE}?</h2>
      <p className={styles.grand}>
        <strong>{nombre(Math.round(fois))} fois</strong> plus chère en sachet
      </p>
      <Faits
        lignes={[
          [`Un sachet, ${aCommune(eau.lieu)}`, francs(eau.sachet)],
          [`Déjà en ${eau.avant.annee}`, francs(eau.avant.sachet)],
          ['Mille litres en sachets', francs(milleLitres)],
          ['Mille litres au robinet', francs(Math.round(robinet))],
          [`Le paquet de ${eau.pack.sachets}, pour le vendeur`, francs(eau.pack.prix)],
        ]}
      />
      <NotreCalcul p={preuveDuCalcul(eau, bases.prix.eau)}>
        Un sachet fait un demi-litre. Pour {francs(Math.round(robinet))}, tu as mille litres au robinet, ou {sachets} sachets.
      </NotreCalcul>
    </Bloc3D>
  );
}

function Menage({ bases }: { bases: BasesDuCout }) {
  const { menage } = bases.cout;
  const articles = [...menage.savons, menage.lessive].map((a) => ({ ...a, kilo: auKilo(a) }));
  return (
    <Bloc3D id="menage" fond="#6d3a83" encre="#ffffff" flex="1.2 1 340px" rang={3}>
      <h2>Le savon et la lessive, au kilo</h2>
      <p className={styles.sous}>Au supermarché, sans les promotions</p>
      <Parts titre="Le prix au kilo" lignes={articles.map((a) => ({ nom: `${a.nom}, ${a.grammes}${INSECABLE}g à ${francs(a.prix)}`, part: a.kilo }))} max={Math.max(...articles.map((a) => a.kilo))} ecrire={francs} />
      <NotreCalcul p={preuveDuCalcul(menage)}>Le prix ÷ le poids. Prix de {moisEnClair(menage.savons.at(-1)!.date)} à {moisEnClair(menage.debut)}.</NotreCalcul>
    </Bloc3D>
  );
}

const COUCHES_PAR_JOUR = 5;

function Bebe({ bases }: { bases: BasesDuCout }) {
  const { couches } = bases.cout;
  const unites = couches.liste.map(laCouche);
  return (
    <Bloc3D id="bebe" fond="#8f2a4a" encre="#ffffff" flex="1 1 320px" rang={4}>
      <h2>Une couche, combien{INSECABLE}?</h2>
      <Faits
        lignes={[
          ...couches.liste.map((c) => [
            <>
              {c.nom}
              <small>
                {c.nombre} à {francs(c.prix)}, chez {c.vendeur}
              </small>
            </>,
            francs(laCouche(c)),
          ] as const),
          [`${COUCHES_PAR_JOUR} par jour, pendant un mois`, `${nombre(arrondir(Math.min(...unites) * COUCHES_PAR_JOUR * 30))} à ${francs(arrondir(Math.max(...unites) * COUCHES_PAR_JOUR * 30))}`],
        ]}
      />
      <NotreCalcul p={preuveDuCalcul(couches)}>Le paquet ÷ le nombre de couches, sans les promotions. Cinq par jour, c'est notre exemple.</NotreCalcul>
    </Bloc3D>
  );
}

function Credit({ bases }: { bases: BasesDuCout }) {
  const { telephone } = bases;
  const mois = telephoneDuMois(bases);
  const petit = telephone.forfaits.flatMap((o) => o.liste.map((f) => ({ ...f, nom: o.nom }))).toSorted((a, b) => a.prix - b.prix)[0]!;
  return (
    <Bloc3D id="credit" fond="#1f57a4" encre="#ffffff" flex="1 1 300px" rang={5}>
      <h2>Le crédit de téléphone</h2>
      <p className={styles.grand}>
        <strong>{francs(mois)}</strong> par mois et par ligne
      </p>
      <Faits
        lignes={[
          ['Par jour', francs(Math.round(mois / 30))],
          [`Le plus petit forfait internet, ${petit.nom}`, francs(petit.prix)],
        ]}
      />
      <p>
        C'est une moyenne, hors taxes. <Link to="/telephone#forfaits" className={styles.vers}>Compare les forfaits</Link>
      </p>
      <NotreCalcul p={telephone.usages}>L'argent encaissé par le mobile, de juillet à septembre 2026, ÷ 3 mois ÷ le nombre de lignes.</NotreCalcul>
    </Bloc3D>
  );
}

export const Petites = ({ bases, liste }: { bases: BasesDuCout; liste: readonly Plat[] }) => (
  <section id="petites" className={population.evolution}>
    <h2>Les petites dépenses</h2>
    <div className={prix.caisses}>
      <PetitAPetit bases={bases} />
      <Sachet bases={bases} />
    </div>
    <div className={prix.caisses}>
      <Produits id="courses" titre="Quatre achats de tous les jours" liste={liste} rang={2} />
    </div>
    <div className={prix.caisses}>
      <Menage bases={bases} />
      <Bebe bases={bases} />
      <Credit bases={bases} />
    </div>
  </section>
);
