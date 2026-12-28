import { useState } from 'react';
import { Link } from 'react-router';
import { INSECABLE } from '../../contenu/format';
import { preuveDuCalcul } from '../../domaines/calculs';
import { arrondir } from '../../domaines/economie';
import { enPart, francs } from '../../domaines/outils';
import { bourseDuMois, compte, preuveDeLaVie, preuveDesVies, rentree, vies, type BasesDesVies, type Vie } from '../../domaines/vies';
import { Bloc3D } from '../../ui/Bloc3D';
import smig from '../Calculs/Smig.module.css';
import { Choix, Faits } from '../Culture/Faits';
import { NotreCalcul } from '../NotreCalcul';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { lireNombre } from '../Quantite';
import styles from './CoutDeLaVie.module.css';

const MAX = 2_000_000;
const ou0 = (n: number) => (Math.round(n) ? francs(arrondir(n)) : `0${INSECABLE}F`);

/** Une vie au choix : ses dépenses, que le visiteur peut changer, puis le mois et la journée. */
function LeBudget({ bases }: { bases: BasesDesVies }) {
  const tous = vies(bases);
  const [choisi, setChoisi] = useState<Vie['id']>('eleve');
  /** Ce qui a été écrit à la main, vie par vie. Un champ vidé compte zéro. */
  const [saisies, setSaisies] = useState<Readonly<Record<string, string>>>({});
  const vie = tous.find((v) => v.id === choisi)!;
  const cle = (id: string) => `${choisi}-${id}`;
  const { lignes, mois, jour, reste } = compte(vie, Object.fromEntries(vie.lignes.flatMap((l) => (cle(l.id) in saisies ? [[l.id, lireNombre(saisies[cle(l.id)]!, MAX) ?? 0]] : []))));
  const barres = lignes.map((l) => ({ nom: l.nom, part: l.cout })).toSorted((a, b) => b.part - a.part);
  return (
    <Bloc3D id="un-budget" fond="#6d3a83" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Une journée, un mois{INSECABLE}: combien{INSECABLE}?</h2>
      <Choix nom="Choisis une personne" options={tous} choisi={choisi} choisir={setChoisi} />
      <p className={styles.qui}>{vie.qui}</p>
      <div className={smig.deux}>
        <ul className={styles.depenses}>
          {vie.lignes.map((l) => (
            <li key={cle(l.id)}>
              <label>
                <span>
                  {l.nom}
                  <small>{l.detail}</small>
                </span>
                <input type="text" inputMode="numeric" value={saisies[cle(l.id)] ?? String(Math.round(l.cout))} onChange={(e) => setSaisies({ ...saisies, [cle(l.id)]: e.target.value })} />
                <small>F par mois</small>
              </label>
            </li>
          ))}
        </ul>
        <div className={smig.resultat} aria-live="polite">
          <p>Par mois</p>
          <strong>{ou0(mois)}</strong>
          <p>Soit {ou0(jour)} par jour.</p>
          {vie.recu && reste !== null && (
            <Faits
              lignes={[
                [vie.recu.nom, francs(vie.recu.montant)],
                [reste < 0 ? 'Il manque' : 'Il reste', ou0(Math.abs(reste))],
              ]}
            />
          )}
          <Parts titre="Les dépenses du mois" lignes={barres} max={Math.max(...barres.map((l) => l.part), 1)} ecrire={ou0} />
          <p>Il faut encore payer la santé, les habits et l'aide à la famille.</p>
        </div>
      </div>
      <NotreCalcul p={preuveDeLaVie(bases, choisi)}>Les quantités sont nos exemples{INSECABLE}: mets tes montants. Un mois compte 30 jours.</NotreCalcul>
    </Bloc3D>
  );
}

function Journees({ bases }: { bases: BasesDesVies }) {
  const lignes = vies(bases).map((v) => ({ nom: v.nom, part: compte(v).jour }));
  return (
    <Bloc3D id="journees" fond="#2b1a2e" encre="#ffffff" flex="1.2 1 340px" rang={1}>
      <h2>Le prix d'une journée</h2>
      <Parts titre="Le prix d'une journée" lignes={lignes} max={Math.max(...lignes.map((l) => l.part))} ecrire={ou0} />
      <p>Pour l'élève, sans le loyer ni la nourriture de la maison.</p>
      <NotreCalcul p={preuveDesVies(bases)}>Le mois de chacun, avec nos exemples, ÷ 30.</NotreCalcul>
    </Bloc3D>
  );
}

function Rentree({ bases }: { bases: BasesDesVies }) {
  const { ecole } = bases.cout;
  return (
    <Bloc3D id="rentree" fond="#f5b32a" encre="#2b1a2e" flex="1 1 320px" rang={2}>
      <h2>La rentrée, au collège public</h2>
      <p className={styles.grand}>
        <strong>{francs(rentree(bases))}</strong> en 6e ou en 5e
      </p>
      <Faits
        lignes={[
          ["L'inscription", francs(ecole.inscription)],
          [<>Huit livres, loués<small>Achetés{INSECABLE}: au moins {francs(ecole.achat)}</small></>, francs(ecole.pret)],
          ['Les fournitures', `environ${INSECABLE}${francs(ecole.fournitures)}`],
          ['Une tenue kaki', francs(ecole.tenue)],
        ]}
      />
      <NotreCalcul p={preuveDuCalcul(ecole)}>Les quatre ajoutés. Sans le sac ni les chaussures.</NotreCalcul>
    </Bloc3D>
  );
}

function Bourse({ bases }: { bases: BasesDesVies }) {
  const { etudes, chambre } = bases.cout;
  return (
    <Bloc3D id="bourse" fond="#1f57a4" encre="#ffffff" flex="1 1 340px" rang={3}>
      <h2>La bourse, par mois</h2>
      <Faits
        lignes={[
          ...etudes.bourses.map((b) => [<>{b.nom}<small>{francs(b.par_an)} par an</small></>, francs(bourseDuMois(b.par_an))] as const),
          [<>Une chambre en cité<small>À deux ou seul, prix de 2013</small></>, `${francs(chambre.double)} ou ${francs(chambre.seule)}`],
        ]}
      />
      <p>Tout le monde n'a pas la bourse. Il existe aussi un secours de {francs(etudes.secours)} par an, sur dossier.</p>
      <NotreCalcul p={preuveDuCalcul(etudes, chambre)}>La bourse d'un an ÷ 12. Elle est payée tous les trois mois.</NotreCalcul>
    </Bloc3D>
  );
}

function Pension({ bases }: { bases: BasesDesVies }) {
  const { retraite, retraites } = bases.cout;
  return (
    <Bloc3D id="pension" fond="#0f7a4c" encre="#ffffff" flex="1 1 340px" rang={4}>
      <h2>La plus petite pension</h2>
      <p className={styles.grand}>
        <strong>{francs(retraite.minimum)}</strong> par mois, à la CNPS
      </p>
      <Faits
        lignes={[
          ['Avant janvier 2026', francs(retraite.avant)],
          ['Carrière incomplète', francs(retraite.proportionnelle)],
          [`60 ans et plus avec une retraite, en ${retraites.annee}`, enPart(retraites.part)],
        ]}
      />
      <p>La CNPS, c'est la caisse des salariés du privé. Les fonctionnaires en ont une autre.</p>
      <Preuve p={preuveDuCalcul(retraite, retraites)} />
    </Bloc3D>
  );
}

export const Budgets = ({ bases }: { bases: BasesDesVies }) => (
  <section id="budgets" className={population.evolution}>
    <h2>Le budget de chacun</h2>
    <div className={prix.caisses}>
      <LeBudget bases={bases} />
    </div>
    <div className={prix.caisses}>
      <Journees bases={bases} />
      <Rentree bases={bases} />
    </div>
    <div className={prix.caisses}>
      <Bourse bases={bases} />
      <Pension bases={bases} />
    </div>
    <p>
      Tu travailles au SMIG{INSECABLE}? <Link to="/calculs#smig" className={styles.vers}>Compte ce qui te reste à la fin du mois</Link>
    </p>
  </section>
);
