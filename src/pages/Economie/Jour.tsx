import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { INSECABLE } from '../../contenu/format';
import { arrondir } from '../../domaines/economie';
import { depuisMinuit, dire, jadis, parPersonne, PAS, preuveDeJadis, preuveDesRythmes, preuveDuJour, preuveParPersonne, rythme, rythmes, SECONDES, uneJournee, type BasesDuJour } from '../../domaines/jour';
import { nombre } from '../../domaines/outils';
import { Bloc3D } from '../../ui/Bloc3D';
import { Courbe } from '../../ui/Courbe';
import { anneesRondes, Lignes, useAnnee } from '../annees';
import calculs from '../Calculs/Calculs.module.css';
import styles from '../Calculs/Jour.module.css';
import { Choix, Faits } from '../Culture/Faits';
import education from '../Education/Education.module.css';
import marche from '../Marche/Marche.module.css';
import { NotreCalcul } from '../NotreCalcul';
import population from '../Population/Population.module.css';
import prix from '../Prix/Prix.module.css';
import { Quantite } from '../Quantite';
import { Vues } from '../Vues';

const DEPUIS = { id: 'minuit', nom: 'Depuis minuit' } as const;
const CHOIX = [...PAS, DEPUIS];
const FENETRE = 1200;

const deux = (n: number) => String(n).padStart(2, '0');
const heure = (s: number) => `${Math.floor(s / 3600)}${INSECABLE}h${INSECABLE}${deux(Math.floor(s / 60) % 60)} et ${s % 60}${INSECABLE}s`;

function Compteurs(bases: BasesDuJour) {
  const [pas, setPas] = useState<(typeof CHOIX)[number]['id']>('jour');
  const [maintenant, setMaintenant] = useState(0);
  const direct = pas === DEPUIS.id;
  useEffect(() => {
    if (!direct) return;
    const tic = setInterval(() => setMaintenant(depuisMinuit(Date.now())), 500);
    return () => clearInterval(tic);
  }, [direct]);
  const choisir = (id: typeof pas) => {
    setMaintenant(depuisMinuit(Date.now()));
    setPas(id);
  };
  const secondes = PAS.find((p) => p.id === pas)?.secondes ?? maintenant;
  return (
    <Bloc3D id="jour" fond="#1f57a4" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Que se passe-t-il pendant ce temps{INSECABLE}?</h2>
      <Choix nom="Choisis une durée" options={CHOIX} choisi={pas} choisir={choisir} />
      <p className={marche.resume}>{direct ? `Il est ${heure(maintenant)} à Abidjan. Voici ce que donnerait une journée moyenne.` : `En ${PAS.find((p) => p.id === pas)!.nom.toLowerCase()}, en moyenne. Touche une case pour voir la page.`}</p>
      <ul className={styles.cases}>
        {uneJournee(bases).map((x) => {
          const n = (x.jour * secondes) / SECONDES;
          const dit = direct ? { valeur: nombre(Math.floor(n)), unite: x.unite } : dire(n, x.unite);
          return (
            <li key={x.id}>
              <Link to={x.page}>
                <span>{x.nom}</span>
                <b>{dit.valeur}</b> <small>{dit.unite}</small>
              </Link>
            </li>
          );
        })}
      </ul>
      <NotreCalcul p={preuveDuJour(bases)}>Une année ÷ 365 jours. Pour le téléphone et Internet, trois mois de 2026 ÷ 92 jours.</NotreCalcul>
    </Bloc3D>
  );
}

function Rythmes(bases: BasesDuJour) {
  return (
    <Bloc3D id="rythmes" fond="#2b1a2e" encre="#ffffff" flex="1.6 1 460px" rang={1}>
      <h2>Tous les combien{INSECABLE}?</h2>
      <p className={marche.resume}>Vingt minutes du pays. Chaque trait, c'est une fois.</p>
      <ol className={styles.rythmes}>
        {rythmes(bases).map((r) => (
          <li key={r.id}>
            <span>{r.nom}</span>
            <b>{rythme(r.secondes)}</b>
            <i aria-hidden="true">
              {Array.from({ length: Math.floor(FENETRE / r.secondes) }, (_, i) => (
                <i key={i} style={{ left: `${(((i + 1) * r.secondes) / FENETRE) * 100}%` }} />
              ))}
            </i>
          </li>
        ))}
      </ol>
      <NotreCalcul p={preuveDesRythmes(bases)}>86{INSECABLE}400 secondes ÷ le nombre par jour, comme si tout arrivait à intervalles réguliers.</NotreCalcul>
    </Bloc3D>
  );
}

function Jadis({ depart, ...bases }: BasesDuJour & { depart: string | null }) {
  const liste = jadis(bases);
  const [debut, fin] = [liste[0]!.annee, liste.at(-1)!.annee];
  const { saisie, setSaisie, annee, consigne } = useAnnee(debut, fin, depart);
  const i = annee - debut;
  const j = liste[i]!;
  const p = bases.population.annees.liste[i]!;
  const avant = liste[i - 10];
  const axe = { debut, annee, annees: anneesRondes(debut, fin), choisir: (n: number) => setSaisie(String(n)) };
  const rond = (n: number) => nombre(arrondir(n));
  return (
    <Bloc3D id="jadis" fond="#1b6f80" encre="#ffffff" flex="1 1 100%" rang={0}>
      <div className={population.age}>
        <h2>Et une journée d'autrefois{INSECABLE}?</h2>
        <Quantite nom="Année" valeur={saisie} max={fin} changer={setSaisie} />
      </div>
      <div aria-live="polite">
        <p className={marche.resume}>{consigne ?? `Voici un jour de ${annee}. Touche une courbe pour changer d'année.`}</p>
        <div className={`${population.courbes} ${education.trois} ${education.rentree} ${calculs.colonnes}`}>
          <div className={education.examen}>
            <h3>
              Naissances <b>{rond(j.naissances)}</b>
            </h3>
            <p>Par jour</p>
            <Courbe {...axe} valeurs={liste.map((x) => x.naissances)} min={0} max={3000} reperes={[0, 1500, 3000]} />
            <Lignes
              lignes={[
                ['Une toutes les', rythme(SECONDES / j.naissances)],
                ['Enfants par femme', nombre(p.enfants, 1)],
              ]}
            />
          </div>
          <div className={education.examen}>
            <h3>
              Décès <b>{rond(j.deces)}</b>
            </h3>
            <p>Par jour</p>
            <Courbe {...axe} valeurs={liste.map((x) => x.deces)} min={0} max={800} reperes={[0, 400, 800]} />
            <Lignes
              lignes={[
                ['Habitants de plus', rond(j.naissances - j.deces)],
                ['On vivait en moyenne', `${nombre(p.vie)}${INSECABLE}ans`],
              ]}
            />
          </div>
          <div className={education.examen}>
            <h3>
              Cacao <b>{j.cacao === null ? 'n.d.' : `${rond(j.cacao)}${INSECABLE}t`}</b>
            </h3>
            <p>Tonnes par jour</p>
            <Courbe {...axe} valeurs={liste.map((x) => x.cacao)} min={0} max={8000} reperes={[0, 4000, 8000]} />
            <Lignes
              lignes={[
                ['Par habitant', j.cacao === null ? 'n.d.' : `${rond((j.cacao * 1e6) / p.habitants)}${INSECABLE}g`],
                ['Dix ans plus tôt', avant?.cacao ? `${rond(avant.cacao)}${INSECABLE}t` : 'n.d.'],
              ]}
            />
          </div>
        </div>
      </div>
      <NotreCalcul p={preuveDeJadis(bases)}>
        {nombre(p.habitants)} habitants × {nombre(p.natalite, 1)} naissances pour 1{INSECABLE}000 ÷ 365 jours = {rond(j.naissances)}.
      </NotreCalcul>
    </Bloc3D>
  );
}

export function Jour({ depart, ...bases }: BasesDuJour & { depart: string | null }) {
  return (
    <section id="une-journee" className={population.evolution}>
      <h2>Le pays en une journée</h2>
      <Vues
        nom="Quelle époque"
        vues={[
          { id: 'jour', nom: "Aujourd'hui", contenu: <Compteurs {...bases} /> },
          { id: 'jadis', nom: 'Autrefois', contenu: <Jadis {...bases} depart={depart} /> },
        ]}
      />
      <div className={prix.caisses}>
        <Rythmes {...bases} />
        <Bloc3D id="par-personne" fond="#6d3a83" encre="#ffffff" flex="1 1 300px" rang={2}>
          <h2>Ta part de la journée</h2>
          <p className={marche.resume}>Si on partageait entre tous les habitants</p>
          <Faits lignes={parPersonne(bases).map((x) => [x.nom, x.valeur])} />
          <NotreCalcul p={preuveParPersonne(bases)}>Le total du jour ÷ les habitants de {bases.economie.annees.liste.at(-1)!.annee}, bébés compris.</NotreCalcul>
        </Bloc3D>
      </div>
    </section>
  );
}
