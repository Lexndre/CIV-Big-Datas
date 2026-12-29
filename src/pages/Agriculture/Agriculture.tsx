import { use, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { useParametre } from '../../app/useParametre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { Agriculture as Donnees, Culture, IdCulture } from '../../data/types';
import { LU_DANS_LA_PRESSE, MOTS, PORTRAITS, anneeDe, parMois, prixDuKilo, record } from '../../domaines/agriculture';
import { echelle, enPart, francs, nombre, rang } from '../../domaines/outils';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Courbe } from '../../ui/Courbe';
import { Marque } from '../../ui/Marque';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import economie from '../Economie/Economie.module.css';
import education from '../Education/Education.module.css';
import { ListeSources } from '../ListeSources';
import marche from '../Marche/Marche.module.css';
import { NotreCalcul } from '../NotreCalcul';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { Quantite, lireNombre } from '../Quantite';
import { Lignes, anneesRondes, useAnnee } from '../annees';
import communs from '../pratique.module.css';
import { sourcesDeLAgriculture } from '../sources';
import travail from '../Travail/Travail.module.css';
import styles from './Agriculture.module.css';
import { Betes, Planteur } from './Betes';

let lecture: Promise<Donnees> | null = null;
const lire = () => (lecture ??= charger('agriculture'));

const KILOS_MAX = 100_000_000;
const RELEVE = `${education.examen} ${education.rentree} ${styles.releve}`;

interface Choix {
  culture: Culture;
  choisir: (id: string) => void;
}

/** Une case vide donne « 0 F », pas « Gratuit ». */
const somme = (n: number) => `${nombre(n)}${INSECABLE}F`;
const tonnes = (n: number) => `${nombre(n)}${INSECABLE}tonnes`;

function Prix({ cultures, culture, choisir }: Donnees & Choix) {
  return (
    <Bloc3D id="prix" fond="#0f7a4c" encre="#ffffff" flex="1.2 1 400px" rang={0}>
      <h2>Combien vaut un kilo{INSECABLE}?</h2>
      <p className={marche.resume}>Le prix payé au planteur. Touche une culture pour changer toute la page.</p>
      <table className={`${marche.produits} ${styles.prix}`}>
        <thead>
          <tr>
            <th scope="col">Culture</th>
            <th scope="col">Un kilo</th>
            <th scope="col">Un an avant</th>
          </tr>
        </thead>
        <tbody>
          {cultures.map((c) => {
            const p = prixDuKilo(c);
            return (
              <tr key={c.id}>
                <th scope="row">
                  <button type="button" aria-pressed={c === culture} onClick={() => choisir(c.id)}>
                    {c.nom}
                  </button>
                </th>
                <td>{francs(p.prix)}</td>
                <td>{francs(p.avant)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <Preuve p={culture.prix} />
    </Bloc3D>
  );
}

function Recolte({ cultures, culture, choisir }: Donnees & Choix) {
  const [saisie, setSaisie] = useState('500');
  const kilos = lireNombre(saisie, KILOS_MAX) ?? 0;
  const { prix: kilo, nom, avant } = prixDuKilo(culture);
  const haut = culture.prix.liste.reduce((a, b) => (b.prix > a.prix ? b : a));
  const lignes: [string, string][] = [
    ['Un an avant', avant === null ? 'n.d.' : somme(avant * kilos)],
    [`Au plus haut, ${haut.nom.toLowerCase()}`, somme(haut.prix * kilos)],
  ];
  return (
    <Bloc3D id="recolte" fond="#f5b32a" encre="#2b1a2e" flex="1 1 360px" rang={1}>
      <h2>Combien vaut une récolte{INSECABLE}?</h2>
      <div className={`${economie.valeur} ${styles.champs}`}>
        <label>
          Culture
          <select value={culture.id} onChange={(e) => choisir(e.target.value)}>
            {cultures.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nom}
              </option>
            ))}
          </select>
        </label>
        <Quantite nom="Kilos récoltés" valeur={saisie} max={KILOS_MAX} changer={setSaisie} />
      </div>
      <div className={population.total} aria-live="polite">
        <GrosChiffre taille={54}>{somme(kilo * kilos)}</GrosChiffre>
        <p className={prix.periode}>
          au prix de {nom.toLowerCase()}, sans compter l'engrais, les ouvriers et le transport. Il s'agit de {PORTRAITS[culture.id].kilo}.
        </p>
      </div>
      <div className={`${education.examen} ${styles.lignes}`}>
        <Lignes lignes={lignes} />
      </div>
      <Preuve p={culture.prix} />
    </Bloc3D>
  );
}

/** Une phrase par culture, écrite avec ses propres chiffres. */
function histoire(c: Culture): string {
  const { annee, part } = c.monde;
  const plus = record(c);
  const derniere = { annee: anneeDe(c, c.production.tonnes.length - 1), tonnes: c.production.tonnes.at(-1)! };
  const de = (a: number) => c.production.tonnes[a - c.production.debut_serie]!;
  // Des fonctions : l'hévéa n'a pas de récolte en 1990, sa phrase seule doit être écrite.
  const phrases: Record<IdCulture, () => string> = {
    cacao: () => `Sur 100 kilos récoltés dans le monde en ${annee}, ${nombre(part)} viennent d'ici. Aucun pays n'en produit autant.`,
    cafe: () => `En ${plus.annee}, le pays en récoltait ${tonnes(plus.tonnes)}. En ${derniere.annee}, c'est ${nombre(plus.tonnes / derniere.tonnes)} fois moins.`,
    anacarde: () => `C'est la noix de cajou. En 1990, le pays en récoltait ${tonnes(de(1990))}. En ${derniere.annee}, il dépasse ${nombre(Math.floor(derniere.tonnes / 100_000) / 10, 1)} million et il est premier au monde.`,
    hevea: () => `Cet arbre donne le caoutchouc des pneus. De ${c.production.debut_serie} à ${derniere.annee}, la récolte a été multipliée par ${nombre(derniere.tonnes / c.production.tonnes[0]!, 1)}.`,
    coton: () => `En 2022, des insectes, les jassides, ont ravagé les champs. La récolte est tombée de ${tonnes(de(2022))} à ${tonnes(de(2023))}, et n'est pas remontée au même niveau.`,
  };
  return phrases[c.id]();
}

function Fiche({ cultures, culture, choisir, filieres }: Donnees & Choix) {
  const { monde, planteurs, transforme } = culture;
  const { quand, qui } = PORTRAITS[culture.id];
  const faits = [
    { nom: 'Place dans le monde', valeur: rang(monde.rang), detail: `avec ${enPart(monde.part)} de la récolte, en ${monde.annee}` },
    { nom: 'Planteurs', valeur: nombre(planteurs.nombre), detail: planteurs.note ?? `en ${planteurs.date}` },
    { nom: 'Transformé sur place', valeur: transforme ? enPart(transforme.part) : 'n.d.', detail: transforme ? 'de la récolte, environ' : 'pas de chiffre sûr' },
    { nom: 'Le prix change', valeur: quand, detail: qui },
  ];
  return (
    <Bloc3D id="culture" fond="#6d3a83" encre="#ffffff" flex="1 1 100%" rang={0}>
      <div className={styles.choix} role="group" aria-label="Choisis une culture">
        {cultures.map((c) => (
          <button key={c.id} type="button" aria-pressed={c === culture} onClick={() => choisir(c.id)}>
            {c.nom}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        <p className={styles.histoire}>{histoire(culture)}</p>
        <dl className={styles.faits}>
          {faits.map((f) => (
            <div key={f.nom}>
              <dt>{f.nom}</dt>
              <dd>
                <b>{f.valeur}</b> {f.detail}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      {LU_DANS_LA_PRESSE.includes(culture.id) ? (
        <Preuve p={filieres} />
      ) : (
        <NotreCalcul p={filieres}>
          La place dans le monde{INSECABLE}: la récolte d'ici ÷ celle de tous les pays.
        </NotreCalcul>
      )}
    </Bloc3D>
  );
}

function Recoltes({ culture, depart }: { culture: Culture; depart: string | null }) {
  const { production } = culture;
  const debut = production.debut_serie;
  const fin = anneeDe(culture, production.tonnes.length - 1);
  const { saisie, setSaisie, annee, consigne } = useAnnee(debut, fin, depart);
  const i = annee - debut;
  const plus = record(culture);
  const unite = plus.tonnes >= 1_000_000 ? { nom: 'millions', vaut: 1_000_000 } : { nom: 'milliers', vaut: 1000 };
  const reperes = echelle(plus.tonnes / unite.vaut);
  const avant = production.tonnes[i - 10];
  return (
    <Bloc3D id="recoltes" fond="#1f57a4" encre="#ffffff" flex="1 1 400px" rang={1}>
      <div className={population.age}>
        <h2>La récolte {PORTRAITS[culture.id].de}</h2>
        <Quantite nom="Année" valeur={saisie} max={fin} changer={setSaisie} />
      </div>
      <div className={RELEVE} aria-live="polite">
        <h3>
          <b>{tonnes(production.tonnes[i]!)}</b>
        </h3>
        <p>
          {consigne ?? `En ${annee}.`} Courbe en {unite.nom} de tonnes.
        </p>
        <Courbe debut={debut} annee={annee} annees={anneesRondes(debut, fin)} choisir={(n) => setSaisie(String(n))} valeurs={production.tonnes.map((t) => t / unite.vaut)} min={0} max={reperes[2]} reperes={reperes} />
        <Lignes
          lignes={[
            ['Dix ans avant', avant === undefined ? 'n.d.' : tonnes(avant)],
            [`Record, en ${plus.annee}`, tonnes(plus.tonnes)],
          ]}
        />
      </div>
      <Preuve p={production} />
    </Bloc3D>
  );
}

function PrixPasses({ culture }: { culture: Culture }) {
  const { liste } = culture.prix;
  const [date, choisir] = useParametre('campagne');
  const trouve = liste.findIndex((p) => p.date === date);
  const i = trouve < 0 ? liste.length - 1 : trouve;
  const p = liste[i]!;
  const mois = parMois(culture);
  const haut = liste.reduce((a, b) => (b.prix > a.prix ? b : a));
  const debut = mois ? 1 : Number(liste[0]!.date);
  const reperes = echelle(haut.prix);
  const avant = liste[i - 1];
  const lignes: [string, string][] = [
    // Le cacao a deux récoltes, donc deux prix. Pour les autres, on compare au prix d'avant.
    p.suite === undefined ? [mois ? "Le mois d'avant" : "L'année d'avant", francs(avant?.prix ?? null)] : ['Petite récolte, vers avril', francs(p.suite)],
    [`Record, ${haut.nom.toLowerCase()}`, francs(haut.prix)],
  ];
  return (
    <Bloc3D id="prix-passes" fond="#b8350f" encre="#ffffff" flex="1 1 400px" rang={2}>
      <div className={population.age}>
        <h2>Le prix {PORTRAITS[culture.id].de}</h2>
        <label className={styles.quand}>
          {mois ? 'Mois' : 'Campagne'}
          <select value={p.date} onChange={(e) => choisir(e.target.value)}>
            {liste.toReversed().map((x) => (
              <option key={x.date} value={x.date}>
                {x.nom}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className={`${RELEVE} ${styles.francs}`} aria-live="polite">
        <h3>
          <b>{francs(p.prix)} le kilo</b>
        </h3>
        <p>{mois ? p.nom : `Campagne ${p.nom}`}. Courbe en francs.</p>
        <Courbe
          debut={debut}
          annee={debut + i}
          annees={mois ? [1, 4, 7, 10] : anneesRondes(debut, debut + liste.length - 1)}
          nommer={mois ? (n) => liste[n - 1]!.nom.replace(/ \d+$/, '') : undefined}
          choisir={(n) => choisir(liste[n - debut]!.date)}
          valeurs={liste.map((x) => x.prix)}
          min={0}
          max={reperes[2]}
          reperes={reperes}
        />
        <Lignes lignes={lignes} />
      </div>
      <Preuve p={culture.prix} />
    </Bloc3D>
  );
}

function Filieres({ cultures, filieres }: Donnees) {
  // Le café et le cacao ont les mêmes planteurs : une seule barre pour les deux.
  const planteurs = cultures.filter((c) => c.id !== 'cafe').map((c) => ({ nom: c.planteurs.note ? 'Cacao et café' : c.nom, part: c.planteurs.nombre }));
  const transformes = cultures.map((c) => ({ nom: c.nom, part: c.transforme?.part ?? null }));
  return (
    <Bloc3D id="filieres" fond="#1b6f80" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Les cinq cultures côte à côte</h2>
      <div className={`${education.trois} ${travail.titres}`}>
        <div>
          <h3>Dans le monde</h3>
          <p>Sur 100 kilos récoltés sur la planète</p>
          <p>
            <Marque />
            sauf pour l'hévéa
          </p>
          <Parts titre="Dans le monde" lignes={cultures.map((c) => ({ nom: c.nom, part: c.monde.part }))} max={100} ecrire={(n) => nombre(n, 1)} />
        </div>
        <div>
          <h3>Qui les cultive</h3>
          <p>Nombre de planteurs</p>
          <Parts titre="Qui les cultive" lignes={planteurs} max={Math.max(...planteurs.map((p) => p.part))} ecrire={nombre} />
        </div>
        <div>
          <h3>Transformé sur place</h3>
          <p>Sur 100 kilos récoltés ici</p>
          <Parts titre="Transformé sur place" lignes={transformes} max={100} ecrire={nombre} />
        </div>
      </div>
      <Preuve p={filieres} />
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
          <dd>{m.texte.replaceAll(/ ([:%])/g, `${INSECABLE}$1`)}</dd>
        </div>
      ))}
    </dl>
  </Bloc3D>
);

export default function Agriculture() {
  const donnees = use(lire());
  const { cultures } = donnees;
  const [params, setParams] = useSearchParams();
  const annee = params.get('annee');
  const culture = cultures.find((c) => c.id === params.get('culture')) ?? cultures[0]!;
  // L'année et la campagne choisies n'existent pas forcément pour une autre culture.
  const choisir = (id: string) => setParams({ culture: id }, { replace: true, preventScrollReset: true });
  useAncre();
  return (
    <Cadre pleinEcran>
      <title>{`Agriculture · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Les champs</h1>
            <p>Le cacao, le café, l'anacarde, l'hévéa et le coton.</p>
            <p className={population.sauts}>
              <a href="#par-culture">Culture par culture</a>
              <a href="#planteur">Ce qui reste au planteur</a>
              <a href="#betes">Élevage et pêche</a>
              <a href="#mots">Les mots compliqués</a>
            </p>
          </div>
          <div className={prix.caisses}>
            <Prix {...donnees} culture={culture} choisir={choisir} />
            <Recolte {...donnees} culture={culture} choisir={choisir} />
          </div>
          <section id="par-culture" className={population.evolution}>
            <h2>Culture par culture</h2>
            <div className={prix.caisses}>
              <Fiche {...donnees} culture={culture} choisir={choisir} />
            </div>
            <div className={prix.caisses}>
              <Recoltes key={`${culture.id}-${annee}`} culture={culture} depart={annee} />
              <PrixPasses culture={culture} />
            </div>
          </section>
          <div className={prix.caisses}>
            <Filieres {...donnees} />
          </div>
          <div className={prix.caisses}>
            <Planteur {...donnees} />
          </div>
          <Betes {...donnees} />
          <div className={prix.caisses}>
            <Mots />
          </div>
        </div>

        <div className={communs.fond}>
          <section id="methode" className={communs.section}>
            <h2>Méthode et sources</h2>
            <div className={communs.explications}>
              <p>
                <b>Les récoltes</b>{INSECABLE}: les séries de la FAO, l'agence de l'ONU pour l'agriculture, de 1961 à 2024. Pour l'anacarde et le coton, les bilans annoncés dans le pays ajoutent les années suivantes. Le ministère publie presque les mêmes chiffres, avec un écart de 6{INSECABLE}% au plus depuis 2015.
              </p>
              <p>
                <b>Ce qui reste au planteur</b>{INSECABLE}: une étude d'INADES-Formation, menée en 2025 dans {donnees.planteur.plantations} plantations de {donnees.planteur.departements} départements. C'est peu, et la saison était mauvaise. Le coût change selon la valeur qu'on donne à une journée de travail.
              </p>
              <p>
                <b>L'élevage et la pêche</b>{INSECABLE}: les chiffres du ministère, sur le portail de l'économie. Personne ne compte les bêtes une par une{INSECABLE}: ce sont des estimations, d'où leur hausse très régulière. Selon les sources, le pays pêche entre 12 et 20 poissons sur 100 qu'il mange. Les récoltes par région{INSECABLE}: n.d.
              </p>
              <p>
                <b>L'hévéa</b>{INSECABLE}: les chiffres du ministère, depuis 2015 seulement. Pour 2025, ceux des planteurs, lus dans la presse. L'APROMAC arrondit la même année à deux millions de tonnes.
              </p>
              <p>
                <b>L'année du coton</b>{INSECABLE}: il est semé une année et récolté jusqu'au début de la suivante. La récolte 2025-2026 est rangée en 2026.
              </p>
              <p>
                <b>Les prix</b>{INSECABLE}: ce sont des minimums annoncés par l'État, relevés dans ses communiqués et dans la presse. Sur le terrain, un acheteur peut payer plus, ou payer moins alors que c'est interdit.
              </p>
              <p>
                <b>Le cacao en 2012-2013</b>{INSECABLE}: la presse de l'époque écrit 725{INSECABLE}F, le ministre a parlé de 700{INSECABLE}F en 2026. Nous gardons le premier.
              </p>
              <p>
                <b>Le prix de l'hévéa</b>{INSECABLE}: il change chaque mois. Le planteur touche moins si son caoutchouc contient beaucoup d'eau.
              </p>
              <p>
                <b>La place dans le monde</b>{INSECABLE}: calculée avec les chiffres de la FAO pour 2024. Pour l'hévéa, c'est la presse qui donne le rang et la part de 2025.
              </p>
              <p>
                <b>Ce qui manque</b>{INSECABLE}: ce que le planteur garde une fois ses frais payés, les récoltes par région et le prix de l'hévéa avant 2026. Projet indépendant, sans lien avec les services cités.
              </p>
            </div>
            <ListeSources sources={sourcesDeLAgriculture(donnees)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
