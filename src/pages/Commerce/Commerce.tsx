import { use, useState, type CSSProperties } from 'react';
import { useSearchParams } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { useParametre } from '../../app/useParametre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { CommerceExterieur as Donnees, ProduitEchange, Sens } from '../../data/types';
import { MOTS, ecart, enOrdre, milliards, nomDuProduit, resteDe } from '../../domaines/commerce';
import { echelle, enPart, nombre } from '../../domaines/outils';
import { Bloc3D } from '../../ui/Bloc3D';
import { Courbe } from '../../ui/Courbe';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import agriculture from '../Agriculture/Agriculture.module.css';
import economie from '../Economie/Economie.module.css';
import education from '../Education/Education.module.css';
import { ListeSources } from '../ListeSources';
import marche from '../Marche/Marche.module.css';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { Quantite, lireNombre } from '../Quantite';
import { Lignes, anneesRondes, useAnnee } from '../annees';
import communs from '../pratique.module.css';
import { sourcesDuCommerce } from '../sources';
import travail from '../Travail/Travail.module.css';
import styles from './Commerce.module.css';

let lecture: Promise<Donnees> | null = null;
const lire = () => (lecture ??= charger('commerce-exterieur'));

const RELEVE = `${education.examen} ${education.rentree} ${agriculture.releve}`;
const SOMME_MAX = 100_000_000;
/** Les premiers produits du calcul ; le reste tient sur une ligne. */
const PREMIERS = 6;

const CHOIX: readonly { id: Sens; nom: string }[] = [
  { id: 'ventes', nom: "Ce qu'il vend" },
  { id: 'achats', nom: "Ce qu'il achète" },
];

function Balance({ annees, depart }: Donnees & { depart: string | null }) {
  const debut = annees.debut_serie;
  const fin = debut + annees.ventes.length - 1;
  const { saisie, setSaisie, annee, consigne } = useAnnee(debut, fin, depart);
  const i = annee - debut;
  const [vend, achete] = [annees.ventes[i]!, annees.achats[i]!];
  const ecarts = annees.ventes.map((v, n) => v - annees.achats[n]!);
  const plus = Math.max(...ecarts);
  const reperes = echelle(Math.max(...annees.ventes, ...annees.achats));
  const avant = ecarts[i - 10];
  return (
    <Bloc3D id="balance" fond="#0f7a4c" encre="#ffffff" flex="1.3 1 420px" rang={0}>
      <div className={population.age}>
        <h2>Vend-il plus qu'il n'achète{INSECABLE}?</h2>
        <Quantite nom="Année" valeur={saisie} max={fin} changer={setSaisie} />
      </div>
      <div className={`${RELEVE} ${styles.balance}`} aria-live="polite">
        <h3>
          <b>{ecart(ecarts[i]!)}</b>
        </h3>
        <p>
          {consigne ?? `En ${annee}, le pays vend pour ${milliards(vend)} de francs et achète pour ${milliards(achete)}.`}
        </p>
        <ul className={economie.legende}>
          <li>
            <i className={economie.agriculture} aria-hidden="true" /> Ventes
          </li>
          <li>
            <i className={economie.industrie} aria-hidden="true" /> Achats
          </li>
          <li>en milliards de francs</li>
        </ul>
        <Courbe debut={debut} annee={annee} annees={anneesRondes(debut, fin)} choisir={(n) => setSaisie(String(n))} valeurs={annees.ventes} autre={annees.achats} min={0} max={reperes[2]} reperes={reperes} />
        <Lignes
          lignes={[
            ['Pour 100 F achetés, il vend pour', `${nombre((vend / achete) * 100)}${INSECABLE}F`],
            ['Dix ans avant', avant === undefined ? 'n.d.' : ecart(avant)],
            [`Record, en ${debut + ecarts.indexOf(plus)}`, ecart(plus)],
          ]}
        />
      </div>
      <Preuve p={annees} />
    </Bloc3D>
  );
}

function Somme(donnees: Donnees) {
  const { annees, produits } = donnees;
  const [saisie, setSaisie] = useState('1000');
  const [sens, setSens] = useState<Sens>('achats');
  const somme = lireNombre(saisie, SOMME_MAX) ?? 0;
  const total = annees[sens].at(-1)!;
  const fin = annees.debut_serie + annees.ventes.length - 1;
  const premiers = produits[sens].slice(0, PREMIERS).map((p) => ({ nom: p.nom, part: p.montants.at(-1)! / total }));
  const reste = 1 - premiers.reduce((s, p) => s + p.part, 0);
  return (
    <Bloc3D id="somme" fond="#f5b32a" encre="#2b1a2e" flex="1 1 360px" rang={1}>
      <h2>{sens === 'achats' ? "Où va l'argent" : "D'où vient l'argent"}{INSECABLE}?</h2>
      <div className={`${economie.valeur} ${agriculture.champs}`}>
        <label>
          Le pays
          <select value={sens} onChange={(e) => setSens(e.target.value as Sens)}>
            <option value="achats">achète</option>
            <option value="ventes">vend</option>
          </select>
        </label>
        <Quantite nom="Pour, en francs" valeur={saisie} max={SOMME_MAX} changer={setSaisie} />
      </div>
      <p className={marche.resume}>{sens === 'achats' ? `Quand le pays dépense cette somme à l'étranger, voici ce qu'il achète, en ${fin}.` : `Quand le pays gagne cette somme à l'étranger, voici ce qu'il a vendu, en ${fin}.`}</p>
      <div className={`${education.examen} ${agriculture.lignes} ${styles.lignes}`} aria-live="polite">
        <Lignes lignes={[...premiers, { nom: 'Tout le reste', part: reste }].map((p) => [p.nom, `${nombre(p.part * somme)}${INSECABLE}F`])} />
      </div>
      <Preuve p={produits} />
    </Bloc3D>
  );
}

interface Choix {
  sens: Sens;
  produit: ProduitEchange;
  choisir: (sens: Sens, produit?: string) => void;
}

function Produits({ sens, produit, choisir, ...donnees }: Donnees & Choix) {
  const { produits } = donnees;
  const liste = produits[sens].map((p) => ({ ...p, montant: p.montants.at(-1)! }));
  const max = liste[0]!.montant;
  const barre = (montant: number): CSSProperties => ({ width: `${Math.min(1, montant / max) * 100}%` });
  const reste = resteDe(donnees, sens);
  return (
    <Bloc3D id="produits" fond="#6d3a83" encre="#ffffff" flex="1 1 100%" rang={0}>
      <div className={agriculture.choix} role="group" aria-label="Choisis un côté">
        {CHOIX.map((c) => (
          <button key={c.id} type="button" aria-pressed={c.id === sens} onClick={() => choisir(c.id)}>
            {c.nom}
          </button>
        ))}
      </div>
      <p className={styles.aide}>
        En {produits.debut_serie + liste[0]!.montants.length - 1}, en milliards de francs. Touche un produit pour voir son histoire.
      </p>
      <ol className={styles.produits} aria-label={sens === 'ventes' ? 'Ce que le pays vend' : 'Ce que le pays achète'}>
        {liste.map((p) => (
          <li key={p.id}>
            <button type="button" aria-pressed={p.id === produit.id} onClick={() => choisir(sens, p.id)}>
              <span>{p.nom}</span>
              <b>{nombre(p.montant)}</b>
              <i aria-hidden="true">
                <i style={barre(p.montant)} />
              </i>
            </button>
          </li>
        ))}
        <li>
          <span>Tout le reste</span>
          <b>{nombre(reste)}</b>
          <i aria-hidden="true">
            <i style={barre(reste)} />
          </i>
        </li>
      </ol>
      <Preuve p={produits} />
    </Bloc3D>
  );
}

function Histoire({ produits, annees, sens, produit, depart }: Donnees & Choix & { depart: string | null }) {
  const debut = produits.debut_serie;
  const { montants } = produit;
  const fin = debut + montants.length - 1;
  const { saisie, setSaisie, annee, consigne } = useAnnee(debut, fin, depart);
  const montant = montants[annee - debut]!;
  const plus = Math.max(...montants);
  const reperes = echelle(plus);
  const total = annees[sens][annee - annees.debut_serie]!;
  return (
    <Bloc3D id="produit" fond="#1f57a4" encre="#ffffff" flex="1.2 1 400px" rang={1}>
      <div className={population.age}>
        <h2>{produit.nom}</h2>
        <Quantite nom="Année" valeur={saisie} max={fin} changer={setSaisie} />
      </div>
      <div className={`${RELEVE} ${styles.histoire}`} aria-live="polite">
        <h3>
          <b>{milliards(montant)}</b>
        </h3>
        <p>
          {consigne ?? `${sens === 'ventes' ? 'Ventes' : 'Achats'} de ${annee}.`} Courbe en milliards de francs.
        </p>
        <Courbe debut={debut} annee={annee} annees={anneesRondes(debut, fin)} choisir={(n) => setSaisie(String(n))} valeurs={montants} min={0} max={reperes[2]} reperes={reperes} />
        <Lignes
          lignes={[
            [sens === 'ventes' ? 'Sur 100 F de ventes' : "Sur 100 F d'achats", `${nombre((montant / total) * 100, 1)}${INSECABLE}F`],
            [`En ${debut}`, milliards(montants[0]!)],
            [`Record, en ${debut + montants.indexOf(plus)}`, milliards(plus)],
          ]}
        />
      </div>
      <Preuve p={produits} />
    </Bloc3D>
  );
}

function Partenaires({ sens, produit, pays }: Donnees & Choix) {
  const autres = 100 - produit.pays.reduce((s, p) => s + p.part, 0);
  return (
    <Bloc3D id="partenaires" fond="#b8350f" encre="#ffffff" flex="1 1 340px" rang={2}>
      <h2>{sens === 'ventes' ? 'Qui nous en achète' : 'Qui nous en vend'}{INSECABLE}?</h2>
      <p className={marche.resume}>
        {produit.nom}, sur 100{INSECABLE}F en {pays.annee}
      </p>
      <Parts titre="Les premiers pays" lignes={[...produit.pays, ...(autres >= 0.5 ? [{ nom: 'Autres pays', part: autres }] : [])]} max={100} ecrire={(n) => nombre(n, n < 1 ? 1 : 0)} />
      <Preuve p={pays} />
    </Bloc3D>
  );
}

function Classement({ annees, pays }: Donnees) {
  const premiers = (sens: Sens) => {
    const total = annees[sens].at(-1)!;
    return pays.liste
      .toSorted((a, b) => b[sens] - a[sens])
      .slice(0, 5)
      .map((p) => ({ nom: p.nom, part: (p[sens] / total) * 100 }));
  };
  const zones = (sens: Sens) => pays.zones.map((z) => ({ nom: z.nom, part: z[sens] })).toSorted((a, b) => b.part - a.part);
  const listes = [
    { titre: 'Premiers clients', sous: `Sur 100${INSECABLE}F de ventes`, lignes: premiers('ventes') },
    { titre: 'Où partent les ventes', sous: `Sur 100${INSECABLE}F de ventes`, lignes: zones('ventes') },
    { titre: 'Premiers fournisseurs', sous: `Sur 100${INSECABLE}F d'achats`, lignes: premiers('achats') },
    { titre: "D'où viennent les achats", sous: `Sur 100${INSECABLE}F d'achats`, lignes: zones('achats') },
  ];
  return (
    <Bloc3D id="classement" fond="#1b6f80" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Avec qui le pays fait affaire</h2>
      <p className={marche.resume}>
        Le Mali, le Burkina Faso, le Ghana, la Guinée et le Liberia, nos cinq voisins, prennent {enPart(pays.voisins.ventes)} des ventes et fournissent {enPart(pays.voisins.achats)} des achats. L'Union européenne est comptée à part du reste de l'Europe.
      </p>
      <div className={`${styles.quatre} ${travail.titres}`}>
        {listes.map((l) => (
          <div key={l.titre}>
            <h3>{l.titre}</h3>
            <p>{l.sous}</p>
            <Parts titre={l.titre} lignes={l.lignes} max={50} ecrire={(n) => nombre(n, 1)} />
          </div>
        ))}
      </div>
      <Preuve p={pays} />
    </Bloc3D>
  );
}

function Pays(donnees: Donnees) {
  const { pays } = donnees;
  const [demande, choisir] = useParametre('pays');
  const p = pays.liste.find((x) => x.id === demande) ?? pays.liste[0]!;
  const solde = p.ventes - p.achats;
  const faits = [
    { nom: 'On lui vend', valeur: milliards(p.ventes), detail: `${enOrdre(p.rang_client)} client du pays` },
    { nom: 'On lui achète', valeur: milliards(p.achats), detail: `${enOrdre(p.rang_fournisseur)} fournisseur du pays` },
    { nom: 'La différence', valeur: ecart(solde), detail: solde < 0 ? 'on lui achète plus' : 'on lui vend plus' },
  ];
  const lignes = (liste: typeof p.vendus, sens: Sens) => liste.map((x) => ({ nom: nomDuProduit(donnees, sens, x.id), part: x.montant }));
  const listes = [
    { titre: "Ce qu'il nous achète", lignes: lignes(p.vendus, 'ventes') },
    { titre: "Ce qu'il nous vend", lignes: lignes(p.achetes, 'achats') },
  ];
  return (
    <Bloc3D id="pays" fond="#0f7a4c" encre="#ffffff" flex="1 1 100%" rang={0}>
      <div className={population.age}>
        <h2>{p.nom}</h2>
        <label className={agriculture.quand}>
          Pays
          <select value={p.id} onChange={(e) => choisir(e.target.value)}>
            {pays.liste
              .toSorted((a, b) => a.nom.localeCompare(b.nom, 'fr'))
              .map((x) => (
                <option key={x.id} value={x.id}>
                  {x.nom}
                </option>
              ))}
          </select>
        </label>
      </div>
      <div aria-live="polite">
        <dl className={`${agriculture.faits} ${styles.faits}`}>
          {faits.map((f) => (
            <div key={f.nom}>
              <dt>{f.nom}</dt>
              <dd>
                <b>{f.valeur}</b> {f.detail}
              </dd>
            </div>
          ))}
        </dl>
        <div className={`${travail.deux} ${travail.titres}`}>
          {listes.map((l) => (
            <div key={l.titre}>
              <h3>{l.titre}</h3>
              <p>En {pays.annee}, en milliards de francs</p>
              {l.lignes.length ? <Parts titre={l.titre} lignes={l.lignes} max={Math.max(...l.lignes.map((x) => x.part))} ecrire={(n) => nombre(n, n < 10 ? 1 : 0)} /> : <p>Presque rien.</p>}
            </div>
          ))}
        </div>
      </div>
      <Preuve p={pays} />
    </Bloc3D>
  );
}

const Mots = () => (
  <Bloc3D id="mots" fond="#8f2a4a" encre="#ffffff" flex="1 1 100%" rang={0}>
    <h2>Les mots compliqués</h2>
    <dl className={economie.mots}>
      {MOTS.map((m) => (
        <div key={m.id} id={m.id}>
          <dt>{m.nom}</dt>
          <dd>{m.texte.replaceAll(/ ([:%»])/g, `${INSECABLE}$1`).replaceAll('« ', `«${INSECABLE}`)}</dd>
        </div>
      ))}
    </dl>
  </Bloc3D>
);

export default function Commerce() {
  const donnees = use(lire());
  const [params, setParams] = useSearchParams();
  const sens: Sens = params.get('sens') === 'achats' ? 'achats' : 'ventes';
  const produit = donnees.produits[sens].find((p) => p.id === params.get('produit')) ?? donnees.produits[sens][0]!;
  const [annee, en] = [params.get('annee'), params.get('en')];
  const choisir = (vers: Sens, id?: string) =>
    setParams(
      (avant) => {
        avant.set('sens', vers);
        // Un produit vendu n'est pas forcément acheté : l'autre côté repart de son premier.
        if (id) avant.set('produit', id);
        else avant.delete('produit');
        avant.delete('en');
        return avant;
      },
      { replace: true, preventScrollReset: true },
    );
  useAncre();
  const choix = { ...donnees, sens, produit, choisir };
  return (
    <Cadre pleinEcran>
      <title>{`Commerce extérieur · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Vendre et acheter</h1>
            <p>Ce que le pays échange avec le reste du monde.</p>
            <p className={population.sauts}>
              <a href="#par-produit">Produit par produit</a>
              <a href="#par-pays">Pays par pays</a>
              <a href="#mots">Les mots compliqués</a>
            </p>
          </div>
          <div className={prix.caisses}>
            <Balance key={annee} {...donnees} depart={annee} />
            <Somme {...donnees} />
          </div>
          <section id="par-produit" className={population.evolution}>
            <h2>Produit par produit</h2>
            <div className={prix.caisses}>
              <Produits {...choix} />
            </div>
            <div className={prix.caisses}>
              <Histoire key={`${sens}-${produit.id}-${en}`} {...choix} depart={en} />
              <Partenaires {...choix} />
            </div>
          </section>
          <section id="par-pays" className={population.evolution}>
            <h2>Pays par pays</h2>
            <div className={prix.caisses}>
              <Classement {...donnees} />
            </div>
            <div className={prix.caisses}>
              <Pays {...donnees} />
            </div>
          </section>
          <div className={prix.caisses}>
            <Mots />
          </div>
        </div>

        <div className={communs.fond}>
          <section id="methode" className={communs.section}>
            <h2>Méthode et sources</h2>
            <div className={communs.explications}>
              <p>
                <b>Depuis 2015</b>{INSECABLE}: les déclarations que la douane ivoirienne envoie aux Nations unies. Elles sont en dollars. Nous les passons en francs avec le prix moyen du dollar de chaque année. Le résultat suit celui du ministère, à 5{INSECABLE}% près.
              </p>
              <p>
                <b>De 1960 à 2014</b>{INSECABLE}: les totaux de l'Organisation mondiale du commerce, passés en francs de la même façon.
              </p>
              <p>
                <b>Deux comptes pour 2025</b>{INSECABLE}: une note de la douane, sortie en novembre 2026, compte 16{INSECABLE}612 milliards de ventes et 11{INSECABLE}267 d'achats. Un autre bilan, repris par la presse, compte 17{INSECABLE}137 et 11{INSECABLE}400. Nos chiffres sont proches du second.
              </p>
              <p>
                <b>L'année 2023</b>{INSECABLE}: les ventes et les achats étaient presque égaux. Selon le compte, le pays perd un peu ou gagne un peu. Le ministère et la douane trouvent un petit gain.
              </p>
              <p>
                <b>Les francs de l'époque</b>{INSECABLE}: les montants ne sont pas corrigés de la hausse des prix. Un milliard de 1960 achetait bien plus qu'un milliard d'aujourd'hui.
              </p>
              <p>
                <b>Les produits</b>{INSECABLE}: nous avons regroupé les codes de la douane sous des noms simples. L'or comprend un peu de bijoux, et la noix de cajou un peu de noix de coco.
              </p>
              <p>
                <b>Les pays</b>{INSECABLE}: celui que la douane note. Un pays peut acheter pour revendre ailleurs{INSECABLE}: le cacao vendu aux Pays-Bas est souvent mangé dans un autre pays.
              </p>
              <p>
                <b>Ce qui manque</b>{INSECABLE}: les services (transport, tourisme, banque), ce qui passe la frontière sans être déclaré et les quantités en tonnes. Projet indépendant, sans lien avec les services cités.
              </p>
            </div>
            <ListeSources sources={sourcesDuCommerce(donnees)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
