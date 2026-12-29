import { useState } from 'react';
import { useParametre } from '../../app/useParametre';
import { INSECABLE } from '../../contenu/format';
import type { Agriculture } from '../../data/types';
import { PARTAGES, champDeCacao, prixDuKilo } from '../../domaines/agriculture';
import { echelle, francs, nombre } from '../../domaines/outils';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Courbe } from '../../ui/Courbe';
import { Champ } from '../Champ';
import { Choix, Faits } from '../Culture/Faits';
import education from '../Education/Education.module.css';
import famille from '../Famille/Famille.module.css';
import { NotreCalcul } from '../NotreCalcul';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { lireNombre } from '../Quantite';
import styles from './Agriculture.module.css';

const tonnes = (n: number) => `${nombre(n)}${INSECABLE}tonnes`;

export function Planteur({ planteur: p, cultures }: Agriculture) {
  const [voulu, choisir] = useParametre('partage');
  const [saisie, setSaisie] = useState('3');
  const partage = PARTAGES.find((x) => x.id === voulu) ?? PARTAGES[0];
  const hectares = lireNombre(saisie, 1000) ?? 0;
  const cacao = cultures.find((c) => c.id === 'cacao')!;
  const kilo = prixDuKilo(cacao).prix;
  const champ = champDeCacao(hectares, kilo, partage.part, p);
  return (
    <Bloc3D id="planteur" fond="#8f2a4a" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Ce qui reste au planteur de cacao</h2>
      <div className={famille.deux}>
        <div>
          <div className={famille.champs}>
            <Champ nom="Ton champ" unite="hectares" valeur={saisie} changer={setSaisie} />
          </div>
          <Choix nom="Qui travaille le champ" options={PARTAGES} choisi={partage.id} choisir={choisir} />
          <div className={population.total} aria-live="polite">
            <GrosChiffre taille={52}>{hectares ? francs(Math.round(champ.garde)) : 'n.d.'}</GrosChiffre>
            <p className={prix.periode}>par an pour le propriétaire, avant les produits, le matériel et le transport.</p>
          </div>
          <Faits
            lignes={[
              ['La récolte', `${nombre(Math.round(champ.kilos))} kilos`],
              [`Vendue à ${francs(kilo)} le kilo`, francs(Math.round(champ.vente))],
              ...(champ.metayer ? [['Pour le métayer', francs(Math.round(champ.metayer))] as const] : []),
              ['Le travail', `${nombre(champ.jours)} jours par an`],
            ]}
          />
        </div>
        <div>
          <h3>Ce qu'un kilo coûte, ce qu'il rapporte</h3>
          <Parts titre="Le kilo de cacao" lignes={[...p.couts.map((c) => ({ nom: 'Le coût d\u2019un kilo', detail: c.nom, part: c.kilo })), { nom: "Le prix payé aujourd'hui", part: kilo, repere: true }].map((l, i) => ({ ...l, nom: i === 1 ? 'Le coût d\u2019un kilo, travail mieux payé' : l.nom }))} max={Math.max(kilo, ...p.couts.map((c) => c.kilo))} ecrire={francs} />
          <p>
            Le coût compte tout{INSECABLE}: les produits, le transport, la terre et le travail de la famille. Quand le prix passe en dessous, la famille travaille pour moins que ça.
          </p>
          <p>
            {p.metayers} planteurs sur 100 confient leur champ à un métayer. Il prend le tiers de la récolte, ou la moitié quand la plantation est vieille.
          </p>
        </div>
      </div>
      <NotreCalcul p={{ ...p, sources: [...p.sources, ...cacao.prix.sources.slice(0, 1)] }}>
        Les hectares × {p.rendement} kilos × le prix. Vu dans {p.plantations} plantations{INSECABLE}: une plantation bien soignée donne plus.
      </NotreCalcul>
    </Bloc3D>
  );
}

function Elevage({ elevage: e }: Agriculture) {
  const [voulue, choisirBete] = useParametre('bete');
  const [saisie, choisirAnnee] = useParametre('an');
  const espece = e.especes.find((x) => x.id === voulue) ?? e.especes[0]!;
  const fin = e.debut_serie + espece.tetes.length - 1;
  const lue = Number(saisie);
  const annee = lue >= e.debut_serie && lue <= fin ? lue : fin;
  const reperes = echelle(Math.max(...espece.tetes));
  return (
    <Bloc3D id="elevage" fond="#b8350f" encre="#ffffff" flex="1.3 1 460px" rang={0}>
      <h2>Les bêtes du pays</h2>
      <Choix nom="Choisis des bêtes" options={e.especes} choisi={espece.id} choisir={choisirBete} />
      <div className={`${education.examen} ${education.rentree} ${styles.releve}`} aria-live="polite">
        <h3>
          <b>{nombre(espece.tetes[annee - e.debut_serie]!)}</b>
        </h3>
        <p>
          {espece.nom.toLowerCase()} en {annee}. Touche la courbe pour changer d'année.
        </p>
        <Courbe valeurs={espece.tetes} debut={e.debut_serie} annee={annee} annees={[2015, 2018, 2021, 2024]} min={0} max={reperes[2]} reperes={reperes} choisir={(a) => choisirAnnee(String(a))} />
      </div>
      <Faits
        lignes={[
          ['Viande achetée à l\u2019étranger', `${e.importe} kilos sur 100`],
          ['Volaille élevée ici', `${e.volaille[0]} à ${e.volaille[1]} kilos sur 100`],
        ]}
      />
      <Preuve p={e} />
    </Bloc3D>
  );
}

const Peche = ({ peche: p }: Agriculture) => (
  <Bloc3D id="peche" fond="#1f57a4" encre="#ffffff" flex="1 1 380px" rang={1}>
    <h2>La pêche</h2>
    <div className={population.total}>
      <GrosChiffre taille={52}>{`${p.couvert} sur 100`}</GrosChiffre>
      <p className={prix.periode}>poissons mangés viennent d'ici. Le reste arrive congelé, par bateau.</p>
    </div>
    <Parts titre={`Poisson pêché en ${p.debut}`} lignes={p.origines.map((o) => ({ nom: o.nom, part: o.tonnes }))} max={p.origines[0]!.tonnes} ecrire={tonnes} />
    <Faits
      lignes={[
        ['Poisson élevé en étang, 2019', tonnes(p.elevage_2019)],
        ['Poisson élevé en étang, 2024', tonnes(p.elevage_2024)],
      ]}
    />
    <Preuve p={p} />
  </Bloc3D>
);

export const Betes = (agriculture: Agriculture) => (
  <section id="betes" className={population.evolution}>
    <h2>Élevage et pêche</h2>
    <div className={prix.caisses}>
      <Elevage {...agriculture} />
      <Peche {...agriculture} />
    </div>
  </section>
);
