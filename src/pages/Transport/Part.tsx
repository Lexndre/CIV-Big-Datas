import { useState } from 'react';
import { INSECABLE } from '../../contenu/format';
import { enPart, francs } from '../../domaines/outils';
import { SALAIRES, allerQueLaPrimePaie, facons, partDuTrajet, preuveDeLaPart, preuveDesFacons, salaireDe, type BasesDeLaPart, type Salaire } from '../../domaines/part-du-trajet';
import { JOURS_DE_TRAVAIL } from '../../domaines/smig';
import { duree } from '../../domaines/trajets';
import { Bloc3D } from '../../ui/Bloc3D';
import { Choix, Faits } from '../Culture/Faits';
import { NotreCalcul } from '../NotreCalcul';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { Quantite, lireNombre } from '../Quantite';
import styles from './Transport.module.css';

const MAX = { salaire: 100_000_000, allerRetour: 100_000, minutes: 480, jours: 31 };

function TaPart({ bases }: { bases: BasesDeLaPart }) {
  const { budget, temps } = bases;
  const { part_du_budget: publie } = temps;
  const smig = bases.prix.smig.montant;
  const [salaire, setSalaire] = useState(String(smig));
  const [allerRetour, setAllerRetour] = useState(String(bases.transport.tickets.lignes.find((l) => l.id === 'monbus')!.montant * 2));
  const [minutes, setMinutes] = useState(String(temps.menages.trajet));
  const [jours, setJours] = useState(String(JOURS_DE_TRAVAIL));
  const { jour } = budget.duree;
  const moi = { salaire: lireNombre(salaire, MAX.salaire) ?? 0, allerRetour: lireNombre(allerRetour, MAX.allerRetour) ?? 0, minutes: lireNombre(minutes, MAX.minutes) ?? 0, jours: lireNombre(jours, MAX.jours) ?? 0 };
  const p = partDuTrajet(moi, budget.duree);
  return (
    <Bloc3D id="part" fond="#f5b32a" encre="#2b1a2e" flex="1.2 1 420px" rang={0}>
      <h2>Ton trajet, en argent et en temps</h2>
      <div className={`${prix.saisie} ${styles.quatre}`}>
        <Quantite nom="Ton salaire par mois" valeur={salaire} max={MAX.salaire} changer={setSalaire} />
        <Quantite nom="Prix de l'aller-retour" valeur={allerRetour} max={MAX.allerRetour} changer={setAllerRetour} />
        <Quantite nom="Minutes pour un aller" valeur={minutes} max={MAX.minutes} changer={setMinutes} />
        <Quantite nom="Jours de travail par mois" valeur={jours} max={MAX.jours} changer={setJours} />
      </div>
      <div aria-live="polite">
        {p.part === null ? (
          <p>Écris ton salaire pour voir la part.</p>
        ) : (
          <>
            <div className={styles.deux}>
              <p>
                <strong>{enPart(p.part)}</strong> de ton salaire{INSECABLE}: {francs(p.mois)} par mois
              </p>
              <p>
                <strong>{duree(p.route + p.travail)}</strong> par jour de travail, pour y aller et pour le payer
              </p>
            </div>
            <Faits
              lignes={[
                ["Sur la route, l'aller et le retour", duree(p.route)],
                ['À travailler, pour payer le trajet', duree(p.travail)],
                [`Dehors, avec ${jour}${INSECABLE}heures de travail`, duree(p.dehors)],
                ['La route, dans ce temps dehors', enPart(p.partDuTemps)],
              ]}
            />
          </>
        )}
      </div>
      <NotreCalcul p={preuveDeLaPart(bases)}>
        Le salaire d'une heure{INSECABLE}: le mois, à {budget.duree.semaine} heures par semaine. Au départ, le SMIG de {francs(smig)}, le bus et le trajet moyen d'Abidjan.
      </NotreCalcul>
      <h3 className={styles.autres}>La part du transport dans les dépenses</h3>
      <Faits
        lignes={[
          ["Une famille d'Abidjan, en moyenne", enPart(publie.moyenne)],
          ['Les 20 % de familles les plus modestes', enPart(publie.modestes)],
          ['Trop cher, au-dessus de', enPart(publie.seuil)],
        ]}
      />
      <p>Chiffres de la Banque mondiale, en 2019, pour toutes les dépenses d'une famille.</p>
      <Preuve p={publie} />
    </Bloc3D>
  );
}

function SelonLeTrajet({ bases }: { bases: BasesDeLaPart }) {
  const [choix, setChoix] = useState<Salaire>('smig');
  const salaire = salaireDe(bases, choix);
  const liste = facons(bases.transport);
  const max = (liste.at(-1)!.mois / salaireDe(bases, 'smig')) * 100;
  const prime = bases.budget.prime;
  return (
    <Bloc3D id="selon-le-trajet" fond="#0f7a4c" encre="#ffffff" flex="1 1 380px" rang={1}>
      <h2>Quelle part du salaire{INSECABLE}?</h2>
      <p className={prix.periode}>
        Un aller-retour, {JOURS_DE_TRAVAIL} jours, pour {francs(salaire)} par mois.
      </p>
      <Choix nom="Salaire" options={SALAIRES} choisi={choix} choisir={setChoix} />
      <div aria-live="polite" className={styles.etire}>
        <Parts titre="La part du salaire, selon le trajet" lignes={liste.map((f) => ({ nom: f.nom, detail: `${f.detail}${INSECABLE}: ${francs(f.mois)} par mois`, part: (f.mois / salaire) * 100 }))} max={max} ecrire={enPart} />
      </div>
      <p>
        Salarié déclaré à Abidjan{INSECABLE}? La prime de transport de {francs(prime.abidjan)} paie un aller jusqu'à {francs(Math.floor(allerQueLaPrimePaie(bases.budget)))}.
      </p>
      <NotreCalcul p={preuveDesFacons(bases)}>Le prix du mois, divisé par le salaire, avant la prime et les retenues.</NotreCalcul>
    </Bloc3D>
  );
}

export const Part = ({ bases }: { bases: BasesDeLaPart }) => (
  <section className={population.evolution}>
    <h2>Ce que le trajet te prend</h2>
    <div className={prix.caisses}>
      <TaPart bases={bases} />
      <SelonLeTrajet bases={bases} />
    </div>
  </section>
);
