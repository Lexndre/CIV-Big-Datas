import { useState } from 'react';
import { INSECABLE } from '../../contenu/format';
import { preuveDuCalcul } from '../../domaines/calculs';
import { SALONS_MIN, auMilieu, coupesParCommune, enTravail, entre, preuveDesServices, repas, type BasesDuCout, type Plat } from '../../domaines/cout';
import { aCommune, enPart, francs } from '../../domaines/outils';
import { Bloc3D } from '../../ui/Bloc3D';
import smig from '../Calculs/Smig.module.css';
import { Faits } from '../Culture/Faits';
import { NotreCalcul } from '../NotreCalcul';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { lireNombre } from '../Quantite';
import styles from './CoutDeLaVie.module.css';
import { Produits } from './Produits';

const CHAMPS = [
  { id: 'montant', nom: 'Prix de la coiffure', unite: 'F', max: 200_000 },
  { id: 'fois', nom: 'Fois par mois', unite: 'au plus 31', max: 31 },
  { id: 'personnes', nom: 'Personnes', unite: 'au plus 20', max: 20 },
] as const;

const ou0 = (n: number) => (n ? francs(n) : `0${INSECABLE}F`);

/** La coiffure de toute la maison, sur un an. */
function Annee({ bases }: { bases: BasesDuCout }) {
  const coupe = auMilieu(bases.cout.coupes.salons).milieu!;
  const [saisies, setSaisies] = useState({ montant: String(coupe), fois: '2', personnes: '1' });
  const [montant, fois, personnes] = CHAMPS.map((c) => lireNombre(saisies[c.id], c.max) ?? 0) as [number, number, number];
  const { mois, an, part } = repas(bases, montant, fois, personnes);
  return (
    <Bloc3D id="coiffure" fond="#8f2a4a" encre="#ffffff" flex="1.7 1 520px" rang={0}>
      <h2>Se coiffer, combien par an{INSECABLE}?</h2>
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
          Tu paies <strong>{ou0(an)}</strong> par an
        </p>
        <Faits
          lignes={[
            ['Par mois', ou0(mois)],
            ['Part du SMIG', mois ? enPart(part) : `0${INSECABLE}%`],
            ['Travail au SMIG pour une fois', montant ? enTravail(bases, montant) : `0${INSECABLE}min`],
          ]}
        />
      </div>
      <NotreCalcul p={preuveDesServices(bases)}>Au départ, la coupe homme à {francs(coupe)}. Deux fois par mois, c'est notre exemple.</NotreCalcul>
    </Bloc3D>
  );
}

function Coupe({ bases }: { bases: BasesDuCout }) {
  const { coupes } = bases.cout;
  const tous = auMilieu(coupes.salons);
  return (
    <Bloc3D id="coupe-homme" fond="#1f57a4" encre="#ffffff" flex="1 1 340px" rang={1}>
      <h2>La coupe homme</h2>
      <p className={styles.grand}>
        <strong>{francs(tous.milieu!)}</strong> le prix du milieu, à Abidjan
      </p>
      <Faits
        lignes={[
          ...coupesParCommune(bases.cout).map((c) => [
            <>
              {c.commune}
              <small>{c.milieu === null ? `${c.salons} salons, il en faut ${SALONS_MIN}` : `${c.salons} salons`}</small>
            </>,
            c.milieu === null ? 'n.d.' : francs(c.milieu),
          ] as const),
          ['Du moins cher au plus cher', entre([tous.bas, tous.haut])],
        ]}
      />
      <NotreCalcul p={preuveDuCalcul(coupes)}>Le prix du centre, entre {tous.salons} salons qui affichent leurs prix en ligne.</NotreCalcul>
    </Bloc3D>
  );
}

function Nattes({ bases }: { bases: BasesDuCout }) {
  const { tresses } = bases.cout;
  const nattes = auMilieu(tresses.nattes);
  const meches = auMilieu(tresses.meches);
  return (
    <Bloc3D id="nattes" fond="#f5b32a" encre="#2b1a2e" flex="1 1 300px" rang={3}>
      <h2>Nattes ou tresses{INSECABLE}?</h2>
      <Faits
        lignes={[
          [<>Nattes simples<small>Prix du milieu, {nattes.salons} salons</small></>, francs(nattes.milieu!)],
          ['Du moins cher au plus cher', entre([nattes.bas, nattes.haut])],
          [<>Tresses avec mèches<small>Prix du milieu, {meches.salons} salons</small></>, francs(meches.milieu!)],
          ['Du moins cher au plus cher', entre([meches.bas, meches.haut])],
        ]}
      />
      <NotreCalcul p={preuveDuCalcul(tresses)}>Demande si les mèches sont comprises{INSECABLE}: les salons ne le disent pas toujours.</NotreCalcul>
    </Bloc3D>
  );
}

function Couturier({ bases }: { bases: BasesDuCout }) {
  const { couturier: c } = bases.cout;
  return (
    <Bloc3D id="couturier" fond="#0f7a4c" encre="#ffffff" flex="1 1 300px" rang={4}>
      <h2>Chez un couturier, {aCommune(c.lieu)}</h2>
      <Faits
        lignes={[
          [<>Une chemise<small>Tissu compris</small></>, entre(c.chemise)],
          [<>Une tunique<small>Tissu compris</small></>, francs(c.tunique)],
          [<>Le tissu<small>Le mètre, acheté par lot</small></>, entre(c.tissu)],
        ]}
      />
      <p>Un seul couturier, qui coud d'avance et vend au marché. Sur mesure, le prix change.</p>
      <Preuve p={c} />
    </Bloc3D>
  );
}

function Reparation({ bases }: { bases: BasesDuCout }) {
  const { reparation: r } = bases.cout;
  return (
    <Bloc3D id="reparation" fond="#6d3a83" encre="#ffffff" flex="1 1 340px" rang={5}>
      <h2>Réparer un téléphone</h2>
      <p className={styles.sous}>La pièce la moins chère, sans la pose</p>
      <Parts titre="Le prix de départ des pièces" lignes={r.pieces.map((x) => ({ nom: x.nom, part: x.prix }))} max={Math.max(...r.pieces.map((x) => x.prix))} ecrire={(n) => `dès ${francs(n)}`} />
      <p>
        Le prix dépend du modèle. Un seul réparateur, {aCommune(r.lieu)}. Il vient chercher le téléphone et le ramène pour {francs(r.domicile)}.
      </p>
      <Preuve p={r} />
    </Bloc3D>
  );
}

function Plombier({ bases }: { bases: BasesDuCout }) {
  const { plombier: p } = bases.cout;
  return (
    <Bloc3D id="plombier" fond="#1b6f80" encre="#ffffff" flex="1 1 340px" rang={6}>
      <h2>Appeler un plombier</h2>
      <Faits lignes={p.travaux.map((t) => [t.nom, entre(t.montant)] as const)} />
      <p>Le déplacement est souvent payé en plus. Demande le prix total avant de dire oui.</p>
      <Preuve p={p} />
    </Bloc3D>
  );
}

export const Services = ({ bases, liste }: { bases: BasesDuCout; liste: readonly Plat[] }) => (
  <section id="services" className={population.evolution}>
    <h2>Les services</h2>
    <div className={prix.caisses}>
      <Annee bases={bases} />
      <Coupe bases={bases} />
    </div>
    <div className={prix.caisses}>
      <Produits id="demandes" titre={`Six services, combien${INSECABLE}?`} liste={liste} rang={2} />
    </div>
    <div className={prix.caisses}>
      <Nattes bases={bases} />
      <Couturier bases={bases} />
    </div>
    <div className={prix.caisses}>
      <Reparation bases={bases} />
      <Plombier bases={bases} />
    </div>
  </section>
);
