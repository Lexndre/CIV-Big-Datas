import { use } from 'react';
import { Link } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { useParametre } from '../../app/useParametre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { Nature as Donnees } from '../../data/types';
import { MESURES, MOIS, MOTS, TERRES, centCarres, degres, derniereAnnee, km2, lireAnnee, millimetres, moyenne, partPerdue, resumer, surface, type Mesure } from '../../domaines/nature';
import { enPart, nombre, somme } from '../../domaines/outils';
import { Bloc3D } from '../../ui/Bloc3D';
import { Courbe } from '../../ui/Courbe';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import culture from '../Culture/Culture.module.css';
import { Choix, Faits } from '../Culture/Faits';
import economie from '../Economie/Economie.module.css';
import { ListeSources } from '../ListeSources';
import marche from '../Marche/Marche.module.css';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { Quantite } from '../Quantite';
import { anneesRondes, useAnnee } from '../annees';
import communs from '../pratique.module.css';
import { sourcesDeLaNature } from '../sources';
import styles from './Nature.module.css';

let lecture: Promise<Donnees> | null = null;
const lire = () => (lecture ??= charger('nature'));

function Mois({ climat }: Donnees) {
  const [demandee, choisirVille] = useParametre('ville');
  const [demande, choisirMois] = useParametre('mois');
  const ville = climat.villes.find((v) => v.id === demandee) ?? climat.villes[0]!;
  const m = MOIS[Number(demande) - 1] ? Number(demande) - 1 : new Date().getMonth();
  const max = Math.max(...climat.villes.flatMap((v) => v.pluie));
  const r = resumer(ville);
  return (
    <Bloc3D id="mois" fond="#1f57a4" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Le temps qu'il fait, mois par mois</h2>
      <Choix nom="Choisis une ville" options={climat.villes} choisi={ville.id} choisir={choisirVille} />
      <div className={styles.deux}>
        <div>
          <p className={styles.titres} aria-hidden="true">
            <span>pluie en mm</span>
            <span>chaleur</span>
          </p>
          <ol className={`${culture.liste} ${styles.mois}`} aria-label={`Pluie et chaleur à ${ville.nom}`}>
            {MOIS.map((nom, i) => (
              <li key={nom}>
                <button type="button" aria-pressed={i === m} aria-label={`${nom}, ${millimetres(ville.pluie[i]!)} de pluie, ${degres(ville.chaleur[i]!)}`} onClick={() => choisirMois(String(i + 1))}>
                  <span>{nom}</span>
                  <i style={{ width: `${(ville.pluie[i]! / max) * 100}%` }} />
                  <b>{ville.pluie[i]}</b>
                  <b>{degres(Math.round(ville.chaleur[i]!))}</b>
                </button>
              </li>
            ))}
          </ol>
        </div>
        <div className={culture.edition} aria-live="polite">
          <h3>
            {MOIS[m]} à {ville.nom}
          </h3>
          <strong className={culture.compte}>{degres(ville.chaleur[m]!)}</strong>
          <p className={culture.suite}>en moyenne, jour et nuit, et {millimetres(ville.pluie[m]!)} de pluie dans le mois.</p>
          <Faits
            lignes={[
              ['Pluie en un an', millimetres(r.total)],
              ['Le mois le plus mouillé', `${MOIS[r.mouille]}, ${millimetres(ville.pluie[r.mouille]!)}`],
              ['Le mois le plus sec', `${MOIS[r.sec]}, ${millimetres(ville.pluie[r.sec]!)}`],
              ['Le mois le plus chaud', `${MOIS[r.chaud]}, ${degres(ville.chaleur[r.chaud]!)}`],
              ['Le mois le plus frais', `${MOIS[r.frais]}, ${degres(ville.chaleur[r.frais]!)}`],
            ]}
          />
        </div>
      </div>
      <Preuve p={climat} />
    </Bloc3D>
  );
}

/** Ce qu'il faut savoir pour lire le chiffre. */
const aComparer = (nature: Donnees, mesure: Mesure): readonly (readonly [string, string])[] =>
  mesure.id === 'air'
    ? [
        ['Le monde en 2023', mesure.ecrire(nature.air.monde)],
        ["La limite conseillée par l'OMS", mesure.ecrire(nature.air.repere_oms)],
      ]
    : mesure.id === 'co2'
      ? [['Le monde en 2024', mesure.ecrire(nature.co2.monde)]]
      : [['Moyenne des dix dernières années', mesure.ecrire(moyenne(nature[mesure.id].valeurs.slice(-10)))]];

/** Tous les dix ans sous une courbe courte, tous les vingt ans sous une longue. */
const dixEnDix = (debut: number, fin: number) => (fin - debut > 60 ? anneesRondes(debut, fin) : Array.from({ length: Math.floor((fin - debut) / 10) + 1 }, (_, n) => debut + n * 10));

function Suivi({ nature, mesure }: { nature: Donnees; mesure: Mesure }) {
  const serie = nature[mesure.id];
  const fin = derniereAnnee(serie);
  const { saisie, setSaisie, annee, consigne } = useAnnee(serie.debut_serie, fin, null);
  const a = lireAnnee(serie, annee);
  return (
    <>
      <div className={styles.deux}>
        <div className={styles.courbe}>
          <p>
            {mesure.titre}, de {serie.debut_serie} à {fin}
          </p>
          <Courbe valeurs={serie.valeurs} debut={serie.debut_serie} annee={annee} min={mesure.bornes[0]} max={mesure.bornes[1]} reperes={mesure.reperes} annees={dixEnDix(serie.debut_serie, fin)} choisir={(x) => setSaisie(String(x))} />
        </div>
        <div className={culture.edition}>
          <div className={population.age}>
            <Quantite nom="Année" valeur={saisie} max={fin} changer={setSaisie} />
          </div>
          <div className={culture.edition} style={{ flex: 1 }} aria-live="polite">
            {consigne && <p>{consigne}</p>}
            <strong className={culture.compte}>{mesure.ecrire(a.valeur)}</strong>
            <Faits
              lignes={[
                [`Par rapport à ${serie.debut_serie}-${serie.debut_serie + 9}`, mesure.ecart(a.ecart)],
                ['Le plus haut', `${mesure.ecrire(a.haut.valeur)} en ${a.haut.annee}`],
                ['Le plus bas', `${mesure.ecrire(a.bas.valeur)} en ${a.bas.annee}`],
                ...aComparer(nature, mesure),
              ]}
            />
          </div>
        </div>
      </div>
      <Preuve p={serie} />
    </>
  );
}

function Annees({ nature }: { nature: Donnees }) {
  const [demande, choisir] = useParametre('mesure');
  const mesure = MESURES.find((m) => m.id === demande) ?? MESURES[0];
  return (
    <Bloc3D id="annees" fond="#b8350f" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Ce qui change avec les années</h2>
      <Choix nom="Choisis une mesure" options={MESURES} choisi={mesure.id} choisir={choisir} />
      <Suivi key={mesure.id} nature={nature} mesure={mesure} />
    </Bloc3D>
  );
}

function Foret({ foret, depart }: Donnees & { depart: string | null }) {
  const fin = derniereAnnee(foret);
  const { saisie, setSaisie, annee, consigne } = useAnnee(foret.debut_serie, fin, depart);
  const i = annee - foret.debut_serie;
  const perdue = partPerdue(foret, i);
  return (
    <Bloc3D id="foret" fond="#0f7a4c" encre="#ffffff" flex="1 1 100%" rang={0}>
      <div className={population.age}>
        <h2>En {fin - foret.debut_serie} ans, plus de la moitié de la forêt a disparu</h2>
        <Quantite nom="Année" valeur={saisie} max={fin} changer={setSaisie} />
      </div>
      <div className={styles.deux}>
        <div className={styles.courbe}>
          <p>Surface de forêt, en milliers de km²</p>
          <Courbe valeurs={foret.valeurs.map((v) => v / 1000)} debut={foret.debut_serie} annee={annee} min={0} max={100} reperes={[0, 50, 100]} annees={[1990, 2000, 2010, 2020]} choisir={(x) => setSaisie(String(x))} />
        </div>
        <div className={culture.edition} aria-live="polite">
          {consigne && <p>{consigne}</p>}
          <strong className={culture.compte}>{km2(foret.valeurs[i]!)}</strong>
          <Faits
            lignes={[
              ['Part du pays', enPart((foret.valeurs[i]! / foret.pays) * 100)],
              [`Perdu depuis ${foret.debut_serie}`, i ? enPart(perdue) : "C'est le point de départ"],
              ['Perdu en un an', i ? km2(foret.valeurs[i - 1]! - foret.valeurs[i]!) : 'n.d.'],
              [`L'inventaire de l'État, ${foret.inventaire.annee}`, `${km2(foret.inventaire.surface)}, ${enPart(foret.inventaire.part)} du pays`],
            ]}
          />
        </div>
      </div>
      <Preuve p={foret} />
    </Bloc3D>
  );
}

/** Vérifiées pour les daltoniens dans cet ordre. Le gris va à ce qui n'est ni nature ni champ. */
const COULEURS = ['#1f9d55', '#9a7be8', '#cb9120', '#b0562c', '#e0609f', '#3d9be0', '#cfc6d3'];
const RANGS = ['foret', 'brousse', 'champs', 'cacao', 'plantations', 'eau', 'villes'];

function Sol({ sol }: Donnees) {
  const [demande, choisir] = useParametre('terres');
  const terres = TERRES.find((t) => t.id === demande) ?? TERRES[0];
  const liste = RANGS.map((id, i) => ({ ...sol.couvertures.find((c) => c.id === id)!, couleur: COULEURS[i]! }));
  const carres = centCarres(liste.map((c) => c[terres.id]));
  return (
    <Bloc3D id="sol" fond="#2b1a2e" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Si le pays tenait dans cent carrés</h2>
      <p className={marche.resume}>
        Un carré vaut {km2(Math.round(somme(liste, (c) => c[terres.id]) / 100))}. Regarde ce qui le couvre.
      </p>
      <Choix nom="Choisis des terres" options={TERRES} choisi={terres.id} choisir={choisir} />
      <div className={styles.sol}>
        <ul className={styles.carres} aria-hidden="true">
          {liste.flatMap((c, i) => Array.from({ length: carres[i]! }, (_, n) => <li key={`${c.id}-${n}`} style={{ background: c.couleur }} />))}
        </ul>
        <ul className={styles.terres} aria-live="polite" aria-label={`Ce qui couvre le sol, ${terres.nom.toLowerCase()}`}>
          {liste.map((c, i) => (
            <li key={c.id}>
              <i aria-hidden="true" style={{ background: c.couleur }} />
              <span>{c.nom}</span>
              <b>
                {carres[i]} carré{carres[i]! > 1 && 's'}
                <small>{km2(c[terres.id])}</small>
              </b>
            </li>
          ))}
        </ul>
      </div>
      <Preuve p={sol} />
    </Bloc3D>
  );
}

const GENRES = [
  { id: 'parc', nom: 'Parcs nationaux' },
  { id: 'reserve', nom: 'Réserves' },
] as const;

function Parcs({ parcs }: Donnees) {
  const [demande, choisir] = useParametre('parc');
  const parc = parcs.liste.find((p) => p.id === demande) ?? parcs.liste[0]!;
  const liste = parcs.liste.filter((p) => p.genre === parc.genre);
  return (
    <Bloc3D id="parcs" fond="#f5b32a" encre="#2b1a2e" flex="1 1 100%" rang={0}>
      <h2>
        {parcs.liste.filter((p) => p.genre === 'parc').length} parcs nationaux et {parcs.liste.filter((p) => p.genre === 'reserve').length} réserves
      </h2>
      <p className={marche.resume}>Ensemble, {km2(Math.round(somme(parcs.liste, (p) => p.hectares) / 100))} gardés pour la nature. Touche un nom.</p>
      <Choix nom="Choisis une sorte" options={GENRES} choisi={parc.genre} choisir={(g) => choisir(parcs.liste.find((p) => p.genre === g)!.id)} clair />
      <div className={styles.deux}>
        <ul className={styles.parcs} aria-label={GENRES.find((g) => g.id === parc.genre)!.nom}>
          {liste.map((p) => (
            <li key={p.id}>
              <button type="button" aria-pressed={p.id === parc.id} onClick={() => choisir(p.id)}>
                <span>{p.nom}</span>
                <b>{surface(p.hectares)}</b>
              </button>
            </li>
          ))}
        </ul>
        <div className={`${culture.edition} ${styles.sombre}`} aria-live="polite">
          <h3>
            {parc.genre === 'parc' ? 'Parc national' : 'Réserve'}, {parc.nom}
          </h3>
          <strong className={culture.compte}>{surface(parc.hectares)}</strong>
          <p>{parc.texte}</p>
          <Faits
            lignes={[
              ['Où', parc.ou],
              ['Protégé depuis', String(parc.annee)],
            ]}
          />
        </div>
      </div>
      <Preuve p={parcs} />
    </Bloc3D>
  );
}

const Animaux = ({ animaux }: Donnees) => (
  <Bloc3D id="animaux" fond="#6d3a83" encre="#ffffff" flex="1 1 380px" rang={0}>
    <h2>Les animaux qu'on a croisés</h2>
    <p className={marche.resume}>Traces et rencontres pendant l'inventaire, de 2019 à 2021. Ce n'est pas le nombre d'animaux.</p>
    <Parts titre="Traces et rencontres par animal" lignes={animaux.vus.map((a) => ({ nom: a.nom, part: a.nombre }))} max={animaux.vus[0]!.nombre} ecrire={nombre} />
    <h3 className={styles.sousTitre}>Les espèces connues dans le pays</h3>
    <Faits lignes={animaux.especes.map((e) => [e.nom, nombre(e.nombre)])} />
    <Preuve p={animaux} />
  </Bloc3D>
);

const Arbres = ({ arbres }: Donnees) => (
  <Bloc3D id="arbres" fond="#0f7a4c" encre="#ffffff" flex="1 1 380px" rang={1}>
    <h2>Des arbres que tu connais</h2>
    <p className={marche.resume}>
      Sur 100 endroits visités dans le pays, combien en ont{INSECABLE}? On a reconnu {arbres.especes} espèces en mesurant {nombre(arbres.mesures)} arbres.
    </p>
    <Faits
      lignes={arbres.liste.map((a) => [
        a.nom,
        <>
          {nombre(a.part)} sur 100
          <small>{a.texte}</small>
        </>,
      ])}
    />
    <Preuve p={arbres} />
  </Bloc3D>
);

const Fleuves = ({ fleuves, reliefs }: Donnees) => (
  <Bloc3D id="fleuves" fond="#1b6f80" encre="#ffffff" flex="1.4 1 440px" rang={0}>
    <h2>Quatre fleuves, un sommet et la mer</h2>
    <p className={marche.resume}>Longueur des fleuves, à peu près</p>
    <Parts titre="Longueur des fleuves" lignes={fleuves.liste.map((f) => ({ nom: f.nom, part: f.km }))} max={fleuves.liste[0]!.km} ecrire={(n) => `${nombre(n)}${INSECABLE}km`} />
    <Preuve p={fleuves} />
    <Faits
      lignes={reliefs.liste.map((r) => [
        r.nom,
        <>
          {r.valeur}
          <small>{r.detail}</small>
        </>,
      ])}
    />
    <Preuve p={reliefs} />
  </Bloc3D>
);

function Orages({ orages, climat }: Donnees) {
  const abidjan = climat.villes[0]!;
  return (
    <Bloc3D id="orages" fond="#8f2a4a" encre="#ffffff" flex="1 1 360px" rang={1}>
      <h2>Quand le ciel tombe sur Abidjan</h2>
      <p className={marche.resume}>Pluie tombée en un seul jour</p>
      <Parts titre="Pluie en un jour" lignes={orages.liste.map((o) => ({ nom: o.nom, part: o.mm }))} max={orages.liste[0]!.mm} ecrire={millimetres} />
      <Faits
        lignes={[
          ['De fortes pluies, pour la météo', `plus de ${millimetres(orages.seuil)} en un jour`],
          ['Tout le mois de juin, à Abidjan', millimetres(abidjan.pluie[5]!)],
        ]}
      />
      <p>Si l'eau monte, quitte les bas-fonds et ne traverse pas une rue inondée.</p>
      <p>
        <Link className={styles.lien} to="/numeros-utiles">
          Les numéros d'urgence
        </Link>
      </p>
      <Preuve p={orages} />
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
          <dd>{m.texte}</dd>
        </div>
      ))}
    </dl>
  </Bloc3D>
);

export default function Nature() {
  const nature = use(lire());
  const [foret] = useParametre('foret');
  useAncre();
  return (
    <Cadre pleinEcran>
      <title>{`Nature et climat · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Nature et climat</h1>
            <p>La pluie, la chaleur, la forêt, les bêtes et les fleuves.</p>
            <p className={population.sauts}>
              <a href="#annees">La chaleur et l'air</a>
              <a href="#vert">La forêt et les parcs</a>
              <a href="#eau">L'eau</a>
              <a href="#mots">Les mots compliqués</a>
            </p>
          </div>
          <div className={prix.caisses}>
            <Mois {...nature} />
          </div>
          <div className={prix.caisses}>
            <Annees nature={nature} />
          </div>
          <section id="vert" className={population.evolution}>
            <h2>La forêt et les parcs</h2>
            <div className={prix.caisses}>
              <Foret key={foret} {...nature} depart={foret} />
            </div>
            <div className={prix.caisses}>
              <Sol {...nature} />
            </div>
            <div className={prix.caisses}>
              <Parcs {...nature} />
            </div>
            <div className={prix.caisses}>
              <Animaux {...nature} />
              <Arbres {...nature} />
            </div>
          </section>
          <section id="eau" className={population.evolution}>
            <h2>L'eau</h2>
            <div className={prix.caisses}>
              <Fleuves {...nature} />
              <Orages {...nature} />
            </div>
            <div className={prix.caisses}>
              <Mots />
            </div>
          </section>
        </div>

        <div className={communs.fond}>
          <section id="methode" className={communs.section}>
            <h2>Méthode et sources</h2>
            <div className={communs.explications}>
              <p>
                <b>Le temps ville par ville</b>{INSECABLE}: la NASA l'estime par satellite. Ce sont des moyennes de 2001 à 2020, pas une prévision. Les vieux relevés au sol donnent plus de pluie, surtout à Abidjan. Les saisons, elles, sont les mêmes.
              </p>
              <p>
                <b>La chaleur depuis 1901</b>{INSECABLE}: une moyenne de tout le pays, faite avec les stations météo. Il y en avait peu au début, donc les plus vieilles années sont moins sûres.
              </p>
              <p>
                <b>L'air</b>{INSECABLE}: une estimation pour tout le pays. Près d'une grande route ou d'une décharge, l'air est bien plus sale. Le vent du désert compte aussi.
              </p>
              <p>
                <b>Deux chiffres pour la forêt</b>{INSECABLE}: la FAO estime chaque année et trouve plus de forêt. L'État a envoyé des équipes sur le terrain de 2019 à 2021 et n'en a compté que {km2(nature.foret.inventaire.surface)}. Les deux disent la même chose{INSECABLE}: elle recule vite.
              </p>
              <p>
                <b>Les cent carrés</b>{INSECABLE}: les surfaces viennent de l'inventaire de l'État. Nous avons réuni ses 27 sortes de terres en 7 familles, puis arrondi au carré.
              </p>
              <p>
                <b>Les parcs</b>{INSECABLE}: les surfaces changent selon les documents. Taï a été agrandi en 2018. Azagny, le Banco et les îles Ehotilé ont deux chiffres proches{INSECABLE}: nous gardons celui de l'UICN.
              </p>
              <p>
                <b>Les fleuves</b>{INSECABLE}: les sources ne sont pas d'accord. Le Bandama fait 800 ou 1{INSECABLE}050 km, la Comoé 759 ou 813 km. D'où la note D.
              </p>
              <p>
                <b>Ce qui manque</b>{INSECABLE}: les relevés de la SODEXAM, l'air de chaque ville, l'érosion de la côte, les déchets et l'orpaillage. Tu as un document{INSECABLE}? Dis-le-nous. Projet indépendant, sans lien avec les services cités.
              </p>
            </div>
            <ListeSources sources={sourcesDeLaNature(nature)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
