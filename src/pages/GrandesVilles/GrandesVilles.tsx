import { use } from 'react';
import { Link } from 'react-router';
import { chezToiDans, useChezToi } from '../../app/useChezToi';
import { useParametre } from '../../app/useParametre';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import { entre } from '../../domaines/famille';
import { COMPARAISONS, portraits, type Matieres, type Portrait } from '../../domaines/grandes-villes';
import { semaine } from '../../domaines/marche';
import { francs, nombre } from '../../domaines/outils';
import { cheminVille, VILLES } from '../../domaines/registre';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Choix, Faits } from '../Culture/Faits';
import famille from '../Famille/Famille.module.css';
import { NotreCalcul } from '../NotreCalcul';
import { PageSujet, Rangee } from '../PageSujet';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { sourcesDesGrandesVilles } from '../sources';

let lecture: Promise<Matieres> | null = null;

const lire = () =>
  (lecture ??= Promise.all([charger('grandes-villes'), charger('population'), charger('pharmacies'), charger('prix-marche'), charger('transport'), charger('education'), charger('logement')]).then(
    ([grandes, habitants, pharmacies, marche, transport, education, logement]) => ({ grandes, population: habitants, pharmacies, marche, transport, education, logement }),
  ));

const Habitants = ({ p, m }: { p: Portrait; m: Matieres }) => (
  <Bloc3D id="habitants" fond="#1f57a4" encre="#ffffff" flex="1.2 1 420px" rang={0}>
    <h2>{p.nom}</h2>
    <p>{p.texte}</p>
    <div className={population.total}>
      <GrosChiffre taille={60}>{nombre(p.habitants)}</GrosChiffre>
      <p className={prix.periode}>habitants en 2021, villages autour compris. En 2014{INSECABLE}: {nombre(p.en_2014)}.</p>
    </div>
    <h3 className={famille.titre}>La ville seule, sans ses villages</h3>
    <Parts titre={`Habitants de la ville de ${p.nom}`} lignes={([1975, 1988, 1998, 2014] as const).map((a) => ({ nom: String(a), part: p.seule[`en_${a}`] ?? null }))} max={p.seule.en_2014} ecrire={(n) => nombre(n)} />
    <Preuve p={m.population.villes_seules} />
  </Bloc3D>
);

const FaitsDeLaVille = ({ p }: { p: Portrait }) => (
  <Bloc3D id="faits" fond="#0f7a4c" encre="#ffffff" flex="1 0 auto" rang={1}>
    <h2>{p.accroche}</h2>
    <Faits lignes={p.faits.map((f) => [f.nom, f.valeur])} />
    <Preuve p={p.preuve} />
  </Bloc3D>
);

const Vivre = ({ p, m }: { p: Portrait; m: Matieres }) => (
  <Bloc3D id="vivre" fond="#f5b32a" encre="#2b1a2e" flex="1 0 auto" rang={2}>
    <h2>Y vivre</h2>
    <Faits
      lignes={[
        ['Un deux-pièces, par mois', p.loyer ? entre(p.loyer) : 'n.d.'],
        ["Le car depuis Abidjan", p.car],
        ['Le sac de ciment, au plus', francs(p.ciment)],
        ['Pharmacies', p.officines === null ? 'n.d.' : nombre(p.officines)],
      ]}
    />
    <NotreCalcul p={m.population.villes}>
      {p.parPharmacie === null ? 'n.d.' : `Une pharmacie pour ${nombre(p.parPharmacie)} habitants`}, villages autour compris.
    </NotreCalcul>
  </Bloc3D>
);

const Marche = ({ p, m }: { p: Portrait; m: Matieres }) => (
  <Bloc3D id="marche" fond="#b8350f" encre="#ffffff" flex="1.2 1 420px" rang={0}>
    <h2>Au marché</h2>
    <p>Le prix d'un kilo {semaine(m.marche.bulletin.debut, m.marche.bulletin.fin!)}.</p>
    <Parts titre={`Prix du kilo à ${p.nom}`} lignes={p.marche.map((x) => ({ nom: x.nom, part: x.prix, detail: `à Abidjan${INSECABLE}: ${francs(x.abidjan)}` }))} max={Math.max(...p.marche.map((x) => x.prix ?? 0))} ecrire={francs} />
    <Preuve p={m.marche.bulletin} />
  </Bloc3D>
);

const Ecole = ({ p, m }: { p: Portrait; m: Matieres }) => (
  <Bloc3D id="ecole" fond="#6d3a83" encre="#ffffff" flex="1 0 auto" rang={1}>
    <h2>À l'école</h2>
    <Parts titre={`Candidats admis à ${p.nom}`} lignes={p.examens.map((e) => ({ nom: e.nom, part: e.taux }))} max={100} ecrire={(n) => `${nombre(n, 1)} sur 100`} />
    <p>Des candidats admis en {m.education.directions.annee}, dans toute la direction régionale.</p>
    <Preuve p={m.education.directions} />
  </Bloc3D>
);

function Ensemble({ villes, choisie }: { villes: Portrait[]; choisie: string }) {
  const [voulue, choisir] = useParametre('comparer');
  const c = COMPARAISONS.find((x) => x.id === voulue) ?? COMPARAISONS[0];
  const lignes = villes.map((v) => ({ nom: v.nom, part: c.valeur(v), repere: v.id === choisie })).toSorted((a, b) => (b.part ?? 0) - (a.part ?? 0));
  return (
    <Bloc3D id="ensemble" fond="#1b6f80" encre="#ffffff" flex="1 0 auto" rang={2}>
      <h2>Les quatre côte à côte</h2>
      <Choix nom="Que comparer" options={COMPARAISONS} choisi={c.id} choisir={choisir} />
      <div aria-live="polite">
        <Parts titre={c.nom} lignes={lignes} max={lignes[0]!.part ?? 1} ecrire={c.ecrire} />
      </div>
    </Bloc3D>
  );
}

export default function GrandesVilles() {
  const m = use(lire());
  const chezMoi = useChezToi();
  const [voulue, choisir] = useParametre('ville');
  const villes = portraits(m);
  const p = villes.find((v) => v.id === voulue) ?? chezToiDans(chezMoi, villes) ?? villes[0]!;
  return (
    <PageSujet
      id="villes"
      titre={`Comment on vit dans les grandes villes${INSECABLE}?`}
      phrase={"San-Pédro, Korhogo, Daloa et Man\u00a0: les habitants, les prix et l'école. Bouaké et Yamoussoukro ont leur carte."}
      choix={
        <>
          <Choix nom="Choisis une ville" options={villes} choisi={p.id} choisir={choisir} clair />
          <p className={population.sauts}>
            <Link to={`/carte/${p.region}`}>Sa région sur la carte</Link>
            {VILLES.map((v) => (
              <Link key={v.id} to={cheminVille(v.id)}>
                {v.nom}, quartier par quartier
              </Link>
            ))}
          </p>
        </>
      }
      voisines={['population', 'logement', 'transport']}
      methode={
        <>
          <p>
            <b>Les habitants</b>{INSECABLE}: le recensement de 2021 compte ensemble la ville et les villages de sa sous-préfecture. Le nombre de la ville seule n'est connu que jusqu'en 2014.
          </p>
          <p>
            <b>Y vivre</b>{INSECABLE}: les loyers viennent d'un seul guide, les prix des cars de billets vendus sur internet ou de sites de voyage. Le ciment suit le prix maximum fixé par l'État. Les pharmacies sont celles du registre officiel, à voir sur la page Pharmacies. Une case sans chiffre reste n.d.
          </p>
          <p>
            <b>À l'école</b>{INSECABLE}: les résultats sont ceux de toute la direction régionale, donc aussi des villes voisines.
          </p>
          <p>
            <b>Ce qui manque</b>{INSECABLE}: le plan de ces villes, quartier par quartier, comme pour Bouaké et Yamoussoukro. Tu habites là-bas{INSECABLE}? Aide-nous à les remplir.
          </p>
        </>
      }
      sources={sourcesDesGrandesVilles(m)}
    >
      <Rangee>
        <Habitants p={p} m={m} />
        <div className={famille.pile}>
          <FaitsDeLaVille p={p} />
          <Vivre p={p} m={m} />
        </div>
      </Rangee>
      <Rangee>
        <Marche p={p} m={m} />
        <div className={famille.pile}>
          <Ecole p={p} m={m} />
          <Ensemble villes={villes} choisie={p.id} />
        </div>
      </Rangee>
    </PageSujet>
  );
}
