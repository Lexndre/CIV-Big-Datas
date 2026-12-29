import { useEffect, useState } from 'react';
import { INSECABLE } from '../../contenu/format';
import { budgetParJour, etatParPersonne, grandeSomme, habitants, journees, parcours, partages, preuveDuCalcul, preuveDuPib, type Bases } from '../../domaines/calculs';
import { arrondir } from '../../domaines/economie';
import { enPart, francs, nombre } from '../../domaines/outils';
import { Bloc3D } from '../../ui/Bloc3D';
import { Courbe } from '../../ui/Courbe';
import { anneesRondes, Lignes, useAnnee } from '../annees';
import styles from '../Calculs/Calculs.module.css';
import { Faits } from '../Culture/Faits';
import education from '../Education/Education.module.css';
import marche from '../Marche/Marche.module.css';
import { NotreCalcul } from '../NotreCalcul';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import prix from '../Prix/Prix.module.css';
import { Quantite } from '../Quantite';

const COLONNES = `${population.courbes} ${education.trois} ${education.rentree}`;

const auFranc = (n: number) => francs(Math.round(n));

const millions = (n: number) => `${nombre(n / 1e6, 1)}${INSECABLE}millions`;

const signe = (n: number, ecrire = auFranc) => `${n < 0 ? '−' : '+'}${INSECABLE}${ecrire(Math.abs(n))}`;

const ouNd = (n: number | null, ecrire: (n: number) => string) => (n === null ? 'n.d.' : ecrire(n));

export function Journee({ economie: e, depart }: Bases & { depart: string | null }) {
  const liste = journees(e);
  const [debut, fin] = [liste[0]!.annee, liste.at(-1)!.annee];
  const { saisie, setSaisie, annee, consigne } = useAnnee(debut, fin, depart);
  const i = annee - debut;
  const j = liste[i]!;
  const brut = e.annees.liste[i]!;
  const avant = liste[i - 10];
  const axe = { debut, annee, annees: anneesRondes(debut, fin), choisir: (n: number) => setSaisie(String(n)) };
  return (
    <Bloc3D id="journee" fond="#1f57a4" encre="#ffffff" flex="1 1 100%" rang={0}>
      <div className={population.age}>
        <h2>Combien le pays produit-il en un jour{INSECABLE}?</h2>
        <Quantite nom="Année" valeur={saisie} max={fin} changer={setSaisie} />
      </div>
      <div aria-live="polite">
        <p className={marche.resume}>
          {consigne ?? `Voici ${annee}. Touche une courbe pour changer d'année.`} Les prix sont ceux de {fin}.
        </p>
        <div className={`${COLONNES} ${styles.colonnes}`}>
          <div className={education.examen}>
            <h3>
              Par habitant <b>{auFranc(j.jour)}</b>
            </h3>
            <p>Par jour, en francs</p>
            <Courbe {...axe} valeurs={liste.map((x) => x.jour)} min={0} max={6000} reperes={[0, 3000, 6000]} />
            <Lignes
              lignes={[
                ['En un mois', francs(arrondir((j.jour * 365) / 12))],
                ["Avec l'argent de l'époque", auFranc(j.epoque)],
              ]}
            />
          </div>
          <div className={education.examen}>
            <h3>
              En un an <b>{ouNd(j.ecart, (n) => signe(n))}</b>
            </h3>
            <p>Par jour, en francs</p>
            <Courbe {...axe} valeurs={liste.map((x) => x.ecart)} min={-1000} max={500} reperes={[-1000, -500, 0, 500]} />
            <Lignes
              lignes={[
                ['Dix ans plus tôt', ouNd(avant?.jour ?? null, auFranc)],
                ['En dix ans', ouNd(avant ? (j.jour / avant.jour - 1) * 100 : null, (n) => signe(n, enPart))],
              ]}
            />
          </div>
          <div className={education.examen}>
            <h3>
              Tout le pays <b>{grandeSomme(arrondir(j.seconde))}</b>
            </h3>
            <p>En une seconde, en millions</p>
            <Courbe {...axe} valeurs={liste.map((x) => x.seconde / 1e6)} min={0} max={2} reperes={[0, 1, 2]} />
            <Lignes
              lignes={[
                ['En une heure', grandeSomme(j.seconde * 3600)],
                ['En un jour', grandeSomme(j.seconde * 86_400)],
              ]}
            />
          </div>
        </div>
      </div>
      <NotreCalcul p={preuveDuPib(e)}>
        En {annee}, {nombre(brut.pib)} milliards de PIB ÷ {millions(habitants(brut))} d'habitants ÷ 365 jours = {auFranc(j.epoque)}
        {annee === fin ? '.' : `, puis remis aux prix de ${fin}.`}
      </NotreCalcul>
    </Bloc3D>
  );
}

export function Chrono({ economie: e, smig }: Bases) {
  const { seconde, annee, jour } = journees(e).at(-1)!;
  const parSeconde = jour / 86_400;
  const [depart, setDepart] = useState<number | null>(null);
  const [ecoule, setEcoule] = useState(0);
  useEffect(() => {
    if (depart === null) return;
    const tic = setInterval(() => setEcoule(Math.round((performance.now() - depart) / 1000)), 250);
    return () => clearInterval(tic);
  }, [depart]);
  const secondes = Math.max(1, ecoule);
  const total = secondes * seconde;
  const annees = Math.round(total / (smig.montant * 12));
  const basculer = () => {
    if (depart === null) setEcoule(0);
    setDepart(depart === null ? performance.now() : null);
  };
  return (
    <Bloc3D id="chrono" fond="#8f2a4a" encre="#ffffff" flex="1 1 320px" rang={1}>
      <h2>Le temps de lire cette phrase</h2>
      <div className={styles.chrono}>
        <p>
          En {secondes} seconde{secondes > 1 && 's'}, le pays produit
        </p>
        <strong>{grandeSomme(total)}</strong>
        <button type="button" className={styles.bouton} onClick={basculer}>
          {depart === null ? 'Lance le chrono' : 'Arrête le chrono'}
        </button>
      </div>
      <Faits
        lignes={[
          ['Ta part, pendant ce temps', francs(Number((secondes * parSeconde).toFixed(2)))],
          ['Pour 1\u00a0F à toi', `${nombre(1 / parSeconde)} secondes`],
          ['Pour gagner autant au SMIG', `${nombre(annees)} ans`],
        ]}
      />
      <NotreCalcul p={preuveDuCalcul(preuveDuPib(e), smig)}>
        Le PIB de {annee} ÷ 31{INSECABLE}536{INSECABLE}000 secondes. Un an de SMIG, c'est {francs(smig.montant * 12)}.
      </NotreCalcul>
    </Bloc3D>
  );
}

export function Parcours({ economie: e }: Bases) {
  const { sommet, creux, pareil, fin, rythme, retour } = parcours(journees(e));
  return (
    <Bloc3D id="parcours" fond="#1b6f80" encre="#ffffff" flex="1 1 320px" rang={2}>
      <h2>Produit-on plus qu'avant{INSECABLE}?</h2>
      <p className={marche.resume}>Par jour et par habitant, prix de {fin.annee}</p>
      <Faits
        lignes={[
          [`Le record, en ${sommet.annee}`, auFranc(sommet.jour)],
          [`Le plus bas ensuite, en ${creux.annee}`, auFranc(creux.jour)],
          ['La dernière année', auFranc(fin.jour)],
          ["Autant qu'aujourd'hui, c'était en", pareil ? String(pareil.annee) : 'n.d.'],
          [`Retour au record, au même rythme`, retour ? `vers ${retour}` : 'n.d.'],
        ]}
      />
      <NotreCalcul p={preuveDuPib(e)}>Le rythme des dix dernières années{INSECABLE}: {enPart(rythme * 100)} de plus par an et par habitant.</NotreCalcul>
    </Bloc3D>
  );
}

export function Partage(bases: Bases) {
  const lignes = partages(bases);
  const { economie: e, travail, smig } = bases;
  return (
    <Bloc3D id="partage" fond="#6d3a83" encre="#ffffff" flex="1 1 320px" rang={3}>
      <h2>Produire, ce n'est pas gagner</h2>
      <p className={marche.resume}>Par jour, dimanches et fêtes compris</p>
      <Parts titre="Ce qu'on produit et ce qu'on gagne par jour" lignes={lignes} max={Math.max(...lignes.map((l) => l.part))} ecrire={(n) => francs(arrondir(n))} />
      <p>Le PIB paie aussi les machines, les patrons et les impôts.</p>
      <NotreCalcul p={preuveDuCalcul(preuveDuPib(e), travail.emploi, travail.salaires, smig)}>
        {nombre(travail.emploi.personnes, 1)} millions de personnes travaillent. Salaires{INSECABLE}: 12 mois ÷ 365 jours.
      </NotreCalcul>
    </Bloc3D>
  );
}

export function EtatParPersonne({ economie: e, depart }: Bases & { depart: string | null }) {
  const liste = etatParPersonne(e);
  const [debut, fin] = [liste[0]!.annee, liste.at(-1)!.annee];
  const { saisie, setSaisie, annee, consigne } = useAnnee(debut, fin, depart);
  const i = annee - debut;
  const p = liste[i]!;
  const brut = e.etat.liste.find((x) => x.annee === annee)!;
  const pays = e.annees.liste.find((x) => x.annee === annee)!;
  const axe = { debut, annee, annees: anneesRondes(debut, fin), choisir: (n: number) => setSaisie(String(n)) };
  const face = (n: number | null) => ouNd(n === null ? null : (n / pays.par_habitant) * 36_500, (x) => `${nombre(x, 1)}${INSECABLE}F`);
  return (
    <Bloc3D id="etat-par-personne" fond="#0f7a4c" encre="#ffffff" flex="1 1 100%" rang={0}>
      <div className={population.age}>
        <h2>Et si on partageait l'argent de l'État{INSECABLE}?</h2>
        <Quantite nom="Année du budget" valeur={saisie} max={fin} changer={setSaisie} />
      </div>
      <div aria-live="polite">
        <p className={marche.resume}>{consigne ?? `Voici ${annee}.`} Une part par habitant, en francs de l'époque.</p>
        <div className={`${COLONNES} ${styles.colonnes}`}>
          <div className={education.examen}>
            <h3>
              Budget <b>{auFranc(p.budget)}</b>
            </h3>
            <p>Par jour, en francs</p>
            <Courbe {...axe} valeurs={liste.map((x) => x.budget)} min={0} max={1400} reperes={[0, 700, 1400]} />
            <Lignes
              lignes={[
                ['En un mois', francs(arrondir((p.budget * 365) / 12))],
                [`Sur 100${INSECABLE}F produits`, face(p.budget)],
              ]}
            />
          </div>
          <div className={education.examen}>
            <h3>
              Impôts reçus <b>{ouNd(p.impots, auFranc)}</b>
            </h3>
            <p>Par jour, en francs</p>
            <Courbe {...axe} valeurs={liste.map((x) => x.impots)} min={0} max={1400} reperes={[0, 700, 1400]} />
            <Lignes
              lignes={[
                ['En un mois', ouNd(p.impots, (n) => francs(arrondir((n * 365) / 12)))],
                [`Sur 100${INSECABLE}F produits`, face(p.impots)],
              ]}
            />
          </div>
          <div className={education.examen}>
            <h3>
              Dette <b>{ouNd(p.dette, (n) => francs(arrondir(n)))}</b>
            </h3>
            <p>Par personne, en milliers</p>
            <Courbe {...axe} valeurs={liste.map((x) => (x.dette === null ? null : x.dette / 1000))} min={0} max={1200} reperes={[0, 600, 1200]} />
            <Lignes
              lignes={[
                ['Soit, en production', ouNd(p.dette, (n) => `${nombre((n / pays.par_habitant) * 365)}${INSECABLE}jours`)],
                ['Pour le pays', ouNd(brut.dette, (n) => grandeSomme((n / 100) * pays.pib * 1e9))],
              ]}
            />
          </div>
        </div>
      </div>
      <NotreCalcul p={preuveDuCalcul(preuveDuPib(e), e.etat)}>
        En {annee}, {nombre(brut.budget)} milliards de budget ÷ {millions(habitants(pays))} d'habitants ÷ 365 jours = {auFranc(p.budget)}.
      </NotreCalcul>
    </Bloc3D>
  );
}

export function BudgetParJour({ economie: e }: Bases) {
  const { total, attendus, depenses } = budgetParJour(e);
  return (
    <Bloc3D id="budget-par-jour" fond="#f5b32a" encre="#2b1a2e" flex="1 1 100%" rang={0}>
      <h2>Ta part du budget {e.budget.annee}</h2>
      <strong className={styles.total}>{auFranc(total)}</strong>
      <p className={prix.periode}>par habitant, chaque jour. Voici où ils iront.</p>
      <ol className={population.croissance} aria-label="Ce que paie le budget, par habitant et par jour">
        {depenses.map((d) => (
          <li key={d.nom}>
            {d.nom} <b>{auFranc(d.part)}</b>
            <i aria-hidden="true" style={{ width: `${(d.part / Math.max(...depenses.map((x) => x.part))) * 100}%` }} />
          </li>
        ))}
      </ol>
      <NotreCalcul p={preuveDuCalcul(preuveDuPib(e), e.budget)}>
        {nombre(e.budget.total)} milliards ÷ {millions(attendus)} d'habitants attendus ÷ 365 jours.
      </NotreCalcul>
    </Bloc3D>
  );
}
