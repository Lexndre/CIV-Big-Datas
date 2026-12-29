import { use, useState } from 'react';
import { Link } from 'react-router';
import { useParametre } from '../../app/useParametre';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { Logement as Donnees, PreuvePrix, PrixOfficiels } from '../../data/types';
import { motsDeLaPage } from '../../domaines/demenagements';
import { coutAppareil, litresParJour, MESURES, MOTS, prixDuKwh, type Mesure } from '../../domaines/logement';
import { derniereAnnee } from '../../domaines/nature';
import { enPart, francs, nombre } from '../../domaines/outils';
import { gros, signe } from '../../domaines/telephone';
import { Bloc3D } from '../../ui/Bloc3D';
import { Courbe } from '../../ui/Courbe';
import { useAnnee } from '../annees';
import culture from '../Culture/Culture.module.css';
import { Choix, Faits } from '../Culture/Faits';
import marche from '../Marche/Marche.module.css';
import { Mots } from '../Mots';
import { PageSujet, Rangee } from '../PageSujet';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import communs from '../pratique.module.css';
import { Preuve } from '../Preuve';
import { Factures } from '../Prix/Factures';
import { lireNombre, Quantite } from '../Quantite';
import { sourcesDeLEauEtDuCourant } from '../sources';
import telephone from '../Telephone/Telephone.module.css';
import styles from './Logement.module.css';

let lecture: Promise<[Donnees, PrixOfficiels]> | null = null;

const lire = () => (lecture ??= Promise.all([charger('logement'), charger('prix-officiels')]));

/** La preuve d'une caisse qui montre aussi quelques chiffres d'un autre relevé. */
const avec = (p: PreuvePrix, autre: PreuvePrix): PreuvePrix => ({ ...p, sources: [...p.sources, ...autre.sources] });

const Courant = ({ courant, compteurs }: Donnees) => (
  <Bloc3D id="courant" fond="#b8350f" encre="#ffffff" flex="1.3 1 440px" rang={0}>
    <h2>D'où vient le courant{INSECABLE}?</h2>
    <p className={marche.resume}>
      {nombre(courant.total)}
      {INSECABLE}GWh produits en 2025
    </p>
    <Parts titre="Électricité produite, par source" lignes={courant.production.map((p) => ({ nom: p.nom, part: (p.gwh / courant.total) * 100 }))} max={100} ecrire={enPart} />
    <Faits
      lignes={[
        ['Vendu aux pays voisins', `${nombre(courant.exporte)}${INSECABLE}GWh`],
        [
          'Les abonnés',
          <>
            {gros(courant.abonnes)}
            <small>contre {gros(courant.abonnes_2011)} en 2011</small>
          </>,
        ],
        [
          'Les localités reliées',
          <>
            {enPart(courant.part_localites)}
            <small>contre {enPart(courant.part_localites_2011)} en 2011</small>
          </>,
        ],
        [
          'Les coupures, en un an',
          <>
            {nombre(courant.coupures, 1)} heures
            <small>
              contre {courant.coupures_2010} heures en 2010. Prévu pour {courant.coupures_but.annee}{INSECABLE}: {courant.coupures_but.heures} heures
            </small>
          </>,
        ],
        [
          'Utilisé par habitant, en 2024',
          <>
            {nombre(courant.par_habitant)}
            {INSECABLE}kWh
            <small>dans le monde{INSECABLE}: {nombre(courant.par_habitant_monde)}</small>
          </>,
        ],
        [
          "Peuvent payer d'avance, en 2022",
          <>
            plus de {compteurs.prepayes}{INSECABLE}%
            <small>{nombre(compteurs.a_distance / 1e6, 1)} millions de compteurs lus à distance</small>
          </>,
        ],
      ]}
    />
    <p>Une localité reliée, ce n'est pas toute la localité branchée.</p>
    <Preuve p={{ ...courant, sources: [...courant.sources, ...compteurs.sources] }} />
  </Bloc3D>
);

const Barrages = ({ barrages, courant }: Donnees) => (
  <Bloc3D id="barrages" fond="#1f57a4" encre="#ffffff" flex="1 1 360px" rang={1}>
    <h2>Les huit barrages</h2>
    <p className={marche.resume}>Leur force, en mégawatts</p>
    <Parts titre="Barrages, en mégawatts" lignes={barrages.liste.map((b) => ({ nom: `${b.nom}, ${b.annee}`, part: b.mw }))} max={barrages.liste[0]!.mw} ecrire={(n) => nombre(n)} />
    <p>
      Avec le gaz et le soleil, toutes les centrales font {nombre(courant.puissance)}
      {INSECABLE}MW. C'était {nombre(courant.puissance_2011)} en 2011.
    </p>
    <Preuve p={avec(barrages, courant)} />
  </Bloc3D>
);

function Appareil({ appareil, kwh }: { appareil: Donnees['appareils']['liste'][number]; kwh: number }) {
  const [watts, setWatts] = useState(String(appareil.watts));
  const [heures, setHeures] = useState(String(appareil.heures));
  const cout = coutAppareil(lireNombre(watts, 10_000) ?? 0, lireNombre(heures, 24) ?? 0, kwh);
  return (
    <div className={telephone.deux}>
      <div className={`${population.age} ${styles.champs}`} style={{ alignContent: 'start', justifyContent: 'start' }}>
        <Quantite nom="Watts" valeur={watts} max={10_000} changer={setWatts} />
        <Quantite nom="Heures par jour" valeur={heures} max={24} changer={setHeures} />
        <p className={telephone.unite}>Les watts sont écrits sur l'étiquette de l'appareil. Un frigo s'arrête et repart{INSECABLE}: il ne tourne vraiment que 8 heures par jour environ.</p>
      </div>
      <div className={culture.edition} aria-live="polite">
        <strong className={culture.compte}>{francs(Math.round(cout.francs))}</strong>
        <p className={telephone.unite}>par mois, pour {nombre(cout.kwh, 1)}{INSECABLE}kWh</p>
        <p>Au tarif général, à {francs(kwh)} le kWh, sans l'abonnement ni les taxes.</p>
        <p>
          <Link className={telephone.lien} to="#facture-courant">
            Calcule ta facture
          </Link>
        </p>
      </div>
    </div>
  );
}

function Appareils({ appareils, kwh }: Pick<Donnees, 'appareils'> & { kwh: number }) {
  const [demande, choisir] = useParametre('appareil');
  const appareil = appareils.liste.find((a) => a.id === demande) ?? appareils.liste[1]!;
  return (
    <Bloc3D id="appareils" fond="#0f7a4c" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Combien coûte un appareil{INSECABLE}?</h2>
      <Choix nom="Choisis un appareil" options={appareils.liste} choisi={appareil.id} choisir={choisir} />
      <Appareil key={appareil.id} appareil={appareil} kwh={kwh} />
      <Preuve p={appareils} />
    </Bloc3D>
  );
}

function Robinet({ robinet }: Donnees) {
  const [demande, choisir] = useParametre('zone');
  const zone = robinet.zones.find((z) => z.id === demande) ?? robinet.zones[0]!;
  return (
    <Bloc3D id="robinet" fond="#1b6f80" encre="#ffffff" flex="1.1 1 400px" rang={0}>
      <h2>L'eau du robinet</h2>
      <Choix nom="Choisis une zone" options={robinet.zones} choisi={zone.id} choisir={choisir} />
      <div className={culture.edition} style={{ flex: 1 }} aria-live="polite">
        <strong className={culture.compte}>{gros(zone.clients)}</strong>
        <p className={telephone.unite}>de clients de la SODECI, fin 2025</p>
        <Faits
          lignes={[
            ['Nouveaux clients en un an', signe(zone.clients - zone.avant, nombre)],
            ["L'eau produite dans l'année", `${gros(zone.produit)} de m³`],
            ["L'eau vendue", `${gros(zone.facture)} de m³`],
            ['Produite, mais pas facturée', enPart((1 - zone.facture / zone.produit) * 100)],
            ['Par client et par jour', `${nombre(Math.round(litresParJour(zone) / 10) * 10)} litres`],
          ]}
        />
      </div>
      <p>Un client, c'est un compteur. Il peut servir à toute une cour.</p>
      <Preuve p={robinet} />
    </Bloc3D>
  );
}

const Corvee = ({ corvee, branchement }: Donnees) => (
  <Bloc3D id="corvee" fond="#8f2a4a" encre="#ffffff" flex="1 1 380px" rang={1}>
    <h2>Qui va chercher l'eau{INSECABLE}?</h2>
    <p className={marche.resume}>Sur 100 habitants qui n'ont pas l'eau chez eux, en 2021</p>
    <Parts titre="Qui va chercher l'eau" lignes={corvee.qui} max={100} ecrire={(n) => nombre(n)} />
    <Faits
      lignes={[
        ['Au village, à plus de 30 minutes', `${nombre(corvee.loin_village)} foyers sur 100`],
        [
          'Se brancher à la SODECI',
          <>
            {francs(branchement.normal)}
            <small>compteur compris, en {branchement.delai} jours</small>
          </>,
        ],
        [
          'Le branchement aidé',
          <>
            {francs(branchement.social)}
            <small>si tu habites ta maison, avec 3 robinets au plus</small>
          </>,
        ],
      ]}
    />
    <Preuve p={avec(corvee, branchement)} />
  </Bloc3D>
);

function Suivi({ logement, mesure }: { logement: Donnees; mesure: Mesure }) {
  const serie = logement.evolution[mesure.id];
  const fin = derniereAnnee(serie);
  const { saisie, setSaisie, annee, consigne } = useAnnee(serie.debut_serie, fin, null);
  const i = annee - serie.debut_serie;
  const ecrire = (n: number | null | undefined) => (n == null ? 'n.d.' : nombre(n));
  const pas = 10;
  const premiere = Math.ceil(serie.debut_serie / pas) * pas;
  return (
    <>
      <div className={telephone.deux}>
        <div className={`${telephone.courbe} ${styles.courbe}`}>
          <p>
            Sur 100, de {serie.debut_serie} à {fin}
          </p>
          <p className={telephone.legende}>
            <span>Côte d'Ivoire</span>
            <span>Monde</span>
          </p>
          <Courbe valeurs={serie.valeurs} autre={serie.monde} debut={serie.debut_serie} annee={annee} min={0} max={100} reperes={[0, 50, 100]} annees={Array.from({ length: Math.floor((fin - premiere) / pas) + 1 }, (_, n) => premiere + n * pas)} choisir={(x) => setSaisie(String(x))} />
        </div>
        <div className={culture.edition}>
          <div className={population.age}>
            <Quantite nom="Année" valeur={saisie} max={fin} changer={setSaisie} />
          </div>
          <div className={culture.edition} style={{ flex: 1 }} aria-live="polite">
            {consigne && <p>{consigne}</p>}
            <strong className={culture.compte}>{ecrire(serie.valeurs[i])}</strong>
            <p className={telephone.unite}>{mesure.unite}</p>
            <Faits
              lignes={[
                ['Le monde, la même année', ecrire(serie.monde[i])],
                ...(serie.ville.at(-1) == null
                  ? []
                  : [['En ville', ecrire(serie.ville[i])] as const, ['Au village', ecrire(serie.village[i])] as const]),
                ['Dix ans plus tôt', ecrire(serie.valeurs[i - 10])],
              ]}
            />
          </div>
        </div>
      </div>
      <Preuve p={serie} />
    </>
  );
}

function Evolution({ logement }: { logement: Donnees }) {
  const [demande, choisir] = useParametre('mesure');
  const mesure = MESURES.find((m) => m.id === demande) ?? MESURES[0];
  return (
    <Bloc3D id="evolution" fond="#b8350f" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Ce qui a changé avec les années</h2>
      <Choix nom="Choisis une mesure" options={MESURES} choisi={mesure.id} choisir={choisir} />
      <Suivi key={mesure.id} logement={logement} mesure={mesure} />
    </Bloc3D>
  );
}

export default function EauEtCourant() {
  const [logement, prixOfficiels] = use(lire());
  return (
    <PageSujet
      id="eau-et-courant"
      titre={`Combien pour l'eau et le courant${INSECABLE}?`}
      phrase={"Ta facture au tarif de l'État, les coupures, d'où vient le courant, et qui a l'eau chez lui."}
      sommaire={[
        ['factures', 'Ta facture'],
        ['courant', 'Le courant'],
        ['appareils', 'Tes appareils'],
        ['robinet', "L'eau"],
        ['evolution', 'Avec les années'],
        ['mots', 'Les mots compliqués'],
      ]}
      voisines={['logement', 'quartier', 'prix']}
      methode={
        <>
          <p>
            <b>La facture de courant</b>{INSECABLE}: la grille est celle de la CIE pour les compteurs payés après usage. Elle dépasse de 10{INSECABLE}% celle du régulateur de 2019, ce qui correspond à la hausse de janvier 2024. Pour les compteurs prépayés, nous n'avons pas de grille à jour.
          </p>
          <p>
            <b>La facture d'eau</b>{INSECABLE}: le décret de 2004 s'applique encore, d'après la SODECI en décembre 2026. Les prix avec assainissement viennent d'une facture expliquée en 2018. Le gouvernement prévoit de réviser ce tarif en 2027.
          </p>
          <p>
            <b>Les factures calculées sont des estimations.</b> Notre calcul retrouve les exemples publiés par le régulateur, à environ 20 francs près. Mais les arrondis et tes dates de relevé peuvent changer le total.
          </p>
          <p>
            <b>Le courant</b>{INSECABLE}: CI-ENERGIES donne deux nombres de localités reliées, 8{INSECABLE}507 et 9{INSECABLE}472. Nous gardons le premier, présenté en décembre 2026. Les heures de coupure sont une moyenne{INSECABLE}: certains quartiers en ont bien plus.
          </p>
          <p>
            <b>Les barrages</b>{INSECABLE}: la liste vient de Wikipédia. L'année est celle de la mise en route.
          </p>
          <p>
            <b>Les appareils</b>{INSECABLE}: les watts sont des exemples pris au Sénégal. Lis ceux de ton appareil et change le nombre.
          </p>
          <p>
            <b>D'une année à l'autre</b>{INSECABLE}: la Banque mondiale compte des habitants, l'enquête compte des foyers. Les deux nombres ne sont donc pas tout à fait les mêmes.
          </p>
          <p>
            <b>Ce qui manque</b>{INSECABLE}: les coupures quartier par quartier et les compteurs prépayés. Tu as un document{INSECABLE}? Dis-le-nous.
          </p>
        </>
      }
      sources={sourcesDeLEauEtDuCourant(logement, prixOfficiels)}
      aPart={
        <section id="factures" className={communs.section}>
          <h2>Calcule ta facture</h2>
          <Factures prix={prixOfficiels} />
        </section>
      }
    >
      <Rangee>
        <Courant {...logement} />
        <Barrages {...logement} />
      </Rangee>
      <Rangee>
        <Appareils appareils={logement.appareils} kwh={prixDuKwh(prixOfficiels)} />
      </Rangee>
      <Rangee>
        <Robinet {...logement} />
        <Corvee {...logement} />
      </Rangee>
      <Rangee>
        <Evolution logement={logement} />
      </Rangee>
      <Rangee>
        <Mots mots={motsDeLaPage('/eau-et-courant', '/logement', MOTS)} fond="#8f2a4a" />
      </Rangee>
    </PageSujet>
  );
}
