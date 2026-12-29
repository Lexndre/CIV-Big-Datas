import { use } from 'react';
import { Link } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { NOM_SITE } from '../../contenu/accueil';
import { A_PROPOS, ETAPES, LIMITES, NIVEAUX, REGLES, REUTILISER, SOURCES_CARTE } from '../../contenu/apropos';
import { charger } from '../../data/chargement';
import { ouvrirDomaine } from '../../domaines/contenus';
import { FIABILITES, nombre, pourcent } from '../../domaines/outils';
import { listeAgriculture } from '../../domaines/agriculture';
import { listeCommerce } from '../../domaines/commerce';
import { listeCulture } from '../../domaines/culture';
import { listeNature } from '../../domaines/nature';
import { listeTelephone } from '../../domaines/telephone';
import { listeLogement } from '../../domaines/logement';
import { listeViePublique } from '../../domaines/vie-publique';
import { listeCalculs } from '../../domaines/calculs';
import { listeSmig } from '../../domaines/smig';
import { listeTemps } from '../../domaines/temps';
import { listeJour } from '../../domaines/jour';
import { listePaniers } from '../../domaines/panier';
import { listeEcoles } from '../../domaines/ecoles';
import { listeEconomie } from '../../domaines/economie';
import { listeEducation } from '../../domaines/education';
import { listeMarche } from '../../domaines/marche';
import { listePopulation } from '../../domaines/population';
import { listePrix } from '../../domaines/prix';
import { listePart } from '../../domaines/part-du-trajet';
import { listeTrajets } from '../../domaines/trajets';
import { listeTransport } from '../../domaines/transport';
import { listeMetiers } from '../../domaines/metiers';
import { listeGrandesVilles } from '../../domaines/grandes-villes';
import { listeSecurite } from '../../domaines/securite';
import { listeSeSoigner } from '../../domaines/se-soigner';
import { listeFamille } from '../../domaines/famille';
import { listeQuartier } from '../../domaines/quartier';
import { listeTravail } from '../../domaines/travail';
import { CHEMIN_ABIDJAN, CHEMIN_PAYS, cheminVille, REGISTRE } from '../../domaines/registre';
import { ouvrirVilles } from '../../domaines/villes';
import { regrouperSources, sourcesDesNumeros, sourcesDuCout, sourcesDeLAgriculture, sourcesDeLaCulture, sourcesDeLaNature, sourcesDeLEconomie, sourcesDeLEducation, sourcesDeLaPopulation, sourcesDeLaViePublique, sourcesDesCalculs, sourcesDesReleves, sourcesDesPrix, sourcesDuCommerce, sourcesDuMarche, sourcesDuPays, sourcesDuLogement, sourcesDuTelephone, sourcesDuTransport, sourcesDuTravail, sourcesDuQuartier, sourcesDeLaFamille, sourcesDesSoins, sourcesDeLaSecurite, sourcesDesGrandesVilles, sourcesDesMetiers } from '../sources';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import styles from './APropos.module.css';

/** Les fiches notées et les sources, lues dans chaque sujet : un nouveau sujet s'ajoute tout seul. */
const preparer = async () => {
  const domaines = await Promise.all(REGISTRE.map(async (entree) => ({ entree, ...(await ouvrirDomaine(entree)) })));
  const numeros = await charger('numeros-utiles');
  const demarches = await charger('demarches');
  const prix = await charger('prix-officiels');
  const marche = await charger('prix-marche');
  const transport = await charger('transport');
  const trajets = await charger('temps-de-trajet');
  const population = await charger('population');
  const education = await charger('education');
  const ecoles = await charger('ecoles');
  const economie = await charger('economie');
  const travail = await charger('travail');
  const { metiers, lancer } = await charger('metiers');
  const quartier = await charger('quartier');
  const aPied = await charger('a-pied');
  const famille = await charger('famille');
  const soins = await charger('se-soigner');
  const securite = await charger('securite');
  const grandes = await charger('grandes-villes');
  const agriculture = await charger('agriculture');
  const commerce = await charger('commerce-exterieur');
  const culture = await charger('culture');
  const nature = await charger('nature');
  const telephone = await charger('telephone');
  const logement = await charger('logement');
  const viePublique = await charger('vie-publique');
  const budget = await charger('budget-du-mois');
  const cout = await charger('cout-de-la-vie');
  const releves = await charger('releves');
  const pays = await charger('pays');
  const villes = await ouvrirVilles();
  const notes = [...domaines.flatMap(({ contenu }) => contenu.listes.flatMap((l) => l.lignes.map((ligne) => ligne.fiabilite))), ...numeros.map((n) => n.fiabilite), ...demarches.flatMap((d) => d.cas.map((c) => c.fiabilite)), ...[...listePrix(prix), ...listeMarche(marche), ...listeTransport(transport), ...listeTrajets(trajets, { moyens: [], heures: [], attendre: [], cherches: [], trajets: [] }, []), ...listePart({ transport, budget, prix, travail, temps: trajets }), ...listePopulation(population), ...listeEducation(education), ...listeEcoles(ecoles), ...listeEconomie(economie), ...listeTravail(travail), ...listeQuartier({ quartier, aPied }), ...listeFamille({ famille, ecole: cout.ecole }), ...listeSeSoigner(soins), ...listeSecurite(securite), ...listeGrandesVilles(grandes), ...listeMetiers(metiers), ...listeAgriculture(agriculture), ...listeCommerce(commerce), ...listeCulture(culture), ...listeNature(nature), ...listeTelephone(telephone), ...listeLogement(logement), ...listeViePublique(viePublique), ...listeCalculs({ economie, travail, smig: prix.smig }), ...listeSmig({ budget, prix, marche, transport, logement }), ...listeTemps({ budget, prix, marche, transport, logement, demarches }), ...listePaniers({ budget, prix, marche, transport, logement }), ...listeJour({ economie, population, logement, telephone, agriculture, commerce, nature, travail })].map((p) => p.preuve.fiabilite)].filter(Boolean);
  return {
    total: notes.length,
    niveaux: NIVEAUX.map((n) => ({ ...n, fiches: notes.filter((x) => x === n.lettre).length })),
    sources: [
      ...domaines.map(({ entree, definition }) => ({ nom: entree.nom, methode: `${entree.chemin}#methode`, sources: definition.sources })),
      { nom: 'Numéros utiles', methode: '/numeros-utiles#methode', sources: sourcesDesNumeros(numeros) },
      { nom: 'Prix officiels', methode: '/prix-officiels#methode', sources: sourcesDesPrix(prix) },
      { nom: 'Prix du marché', methode: '/prix-du-marche#methode', sources: sourcesDuMarche(marche) },
      { nom: 'Transport', methode: '/transport#methode', sources: sourcesDuTransport(transport, trajets) },
      { nom: 'Éducation', methode: '/education#methode', sources: sourcesDeLEducation(education, ecoles) },
      { nom: 'Travail', methode: '/travail#methode', sources: sourcesDuTravail(travail, prix.smig) },
      { nom: 'La débrouille', methode: '/metiers#methode', sources: sourcesDesMetiers(metiers, travail, lancer, prix.smig) },
      { nom: 'Mon quartier', methode: '/quartier#methode', sources: sourcesDuQuartier(quartier, aPied) },
      { nom: 'Famille et solidarité', methode: '/famille#methode', sources: sourcesDeLaFamille(famille, cout.ecole, prix.smig) },
      { nom: 'Se soigner', methode: '/se-soigner#methode', sources: sourcesDesSoins(soins) },
      { nom: 'Sécurité et secours', methode: '/securite#methode', sources: sourcesDeLaSecurite(securite) },
      { nom: 'Grandes villes', methode: '/grandes-villes#methode', sources: sourcesDesGrandesVilles({ grandes, population, marche, transport, education, logement }) },
      { nom: 'Agriculture', methode: '/agriculture#methode', sources: sourcesDeLAgriculture(agriculture) },
      { nom: 'Commerce extérieur', methode: '/commerce-exterieur#methode', sources: sourcesDuCommerce(commerce) },
      { nom: 'Culture et sport', methode: '/culture#methode', sources: sourcesDeLaCulture(culture) },
      { nom: 'Logement, eau et énergie', methode: '/logement#methode', sources: sourcesDuLogement(logement) },
      { nom: 'Nos calculs', methode: '/calculs#methode', sources: sourcesDesCalculs({ economie, travail, smig: prix.smig, budget, prix, marche, transport, logement, demarches, population, telephone, agriculture, commerce, nature, pays: { decoupage: pays } }) },
      { nom: 'Coût de la vie', methode: '/cout-de-la-vie#methode', sources: sourcesDuCout({ cout, budget, prix, marche, telephone, transport, logement }) },
      { nom: 'Nos relevés', methode: '/releves#methode', sources: sourcesDesReleves(releves.regles, marche.bulletin) },
      { nom: 'Vie publique et élections', methode: '/vie-publique#methode', sources: sourcesDeLaViePublique(viePublique) },
      { nom: 'Téléphone et internet', methode: '/telephone#methode', sources: sourcesDuTelephone(telephone) },
      { nom: 'Nature et climat', methode: '/nature#methode', sources: sourcesDeLaNature(nature) },
      { nom: 'Économie', methode: '/economie#methode', sources: sourcesDeLEconomie(economie) },
      { nom: 'Population', methode: '/population#methode', sources: sourcesDeLaPopulation(population) },
      { nom: 'Démarches', methode: '/demarches#methode', sources: regrouperSources(demarches.flatMap((d) => d.cas.map((c) => ({ quoi: d.nom.toLowerCase(), sources: c.sources })))) },
      { nom: 'Carte du pays', methode: `${CHEMIN_PAYS}#methode`, sources: sourcesDuPays(pays, population.villes) },
      { nom: "Carte d'Abidjan", methode: `${CHEMIN_ABIDJAN}#methode`, sources: SOURCES_CARTE },
      ...villes.map(({ ville: { carte }, sources }) => ({ nom: `Carte de ${carte.nom}`, methode: `${cheminVille(carte.id)}#methode`, sources })),
    ],
  };
};

let pret: ReturnType<typeof preparer> | null = null;
const lire = () => (pret ??= preparer());

export default function APropos() {
  const { total, niveaux, sources } = use(lire());
  useAncre();
  return (
    <Cadre pleinEcran>
      <title>{`À propos · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={styles.ouverture}>
          <div className={styles.accroche}>
            <h1>{A_PROPOS.titre}</h1>
            <p>{A_PROPOS.accroche}</p>
            <p>{A_PROPOS.independance}</p>
            <nav aria-label="Dans cette page">
              <a href="#fiabilite">Fiabilité</a>
              <a href="#methode">Méthode</a>
              <a href="#sources">Sources</a>
              <a href="#limites">Limites</a>
              <a href="#reutiliser">Réutiliser</a>
            </nav>
          </div>
          <dl className={styles.regles}>
            {REGLES.map((r) => (
              <div key={r.nom}>
                <dt>{r.nom}</dt>
                <dd>{r.texte}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className={styles.fond}>
          <section id="fiabilite" className={styles.section}>
            <h2>Quatre lettres pour dire si c'est sûr</h2>
            <p className={styles.intro}>
              Nos listes comptent {nombre(total)} fiches notées. Voici combien il y en a dans chaque caisse.
            </p>
            <div className={styles.caisses}>
              {niveaux.map((n, i) => (
                <Bloc3D key={n.lettre} fond={n.fond} encre={n.encre} flex="1 1 200px" rang={i}>
                  <div className={styles.niveau}>
                    <b>{n.lettre}</b>
                    <span>{FIABILITES[n.lettre]}</span>
                  </div>
                  <GrosChiffre taille={54}>{nombre(n.fiches)}</GrosChiffre>
                  <p>
                    {n.fiches > 1 ? 'fiches' : 'fiche'}, {pourcent(n.fiches / total)} du total
                  </p>
                </Bloc3D>
              ))}
            </div>
          </section>

          <section id="methode" className={styles.section}>
            <h2>Comment nous travaillons</h2>
            <ol className={styles.etapes}>
              {ETAPES.map((e) => (
                <li key={e.nom}>
                  <h3>{e.nom}</h3>
                  <p>{e.texte}</p>
                </li>
              ))}
            </ol>
          </section>

          <section id="sources" className={styles.section}>
            <h2>Toutes les sources</h2>
            <div className={styles.sources}>
              {sources.map((s) => (
                <article key={s.nom}>
                  <header>
                    <h3>{s.nom}</h3>
                    <Link to={s.methode}>
                      La méthode en détail<span className={styles.cache}> : {s.nom}</span>
                    </Link>
                  </header>
                  <ul>
                    {s.sources.map((x) => (
                      <li key={x.nom + x.quoi}>
                        <a href={x.adresse} rel="noreferrer">
                          {x.nom}
                        </a>
                        <small>{x.quoi}</small>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </section>

          <section id="limites" className={styles.section}>
            <h2>Ce que ce site ne sait pas</h2>
            <div className={styles.limites}>
              {LIMITES.map((l) => (
                <div key={l.nom}>
                  <h3>{l.nom}</h3>
                  <p>{l.texte}</p>
                </div>
              ))}
            </div>
          </section>

          <section id="reutiliser" className={styles.section}>
            <h2>Réutiliser ces données</h2>
            <ul className={styles.reutiliser}>
              {REUTILISER.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
