import { use, useState } from 'react';
import { Link } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { useParametre } from '../../app/useParametre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { BudgetDuMois, Metier, Parole, PrixOfficiels, SeLancer as Lancement, Travail } from '../../data/types';
import { preuveDuCalcul } from '../../domaines/calculs';
import { SORTES, UNITES, auRecensement, compter, estPaye, moisDe, montantDe, parHeure, parSorte, parole, sommeDe } from '../../domaines/metiers';
import { francs, nombre } from '../../domaines/outils';
import { gainParHeure } from '../../domaines/temps';
import { CHEMIN_QUESTIONS } from '../../domaines/registre';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import { Choix, Faits } from '../Culture/Faits';
import { ListeSources } from '../ListeSources';
import marche from '../Marche/Marche.module.css';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { Quantite, lireNombre } from '../Quantite';
import communs from '../pratique.module.css';
import { sourcesDesMetiers } from '../sources';
import styles from './Metiers.module.css';

interface Matiere {
  metiers: Metier[];
  travail: Travail;
  /** Le nombre de réponses qu'il faut avant de publier. */
  minimum: number;
  lancer: Lancement;
  budget: BudgetDuMois;
  smig: PrixOfficiels['smig'];
}

let lecture: Promise<Matiere> | null = null;
const lire = () => (lecture ??= Promise.all([charger('metiers'), charger('travail'), charger('releves'), charger('budget-du-mois'), charger('prix-officiels')]).then(([{ metiers, lancer }, travail, { regles }, budget, { smig }]) => ({ metiers, travail, minimum: regles.reponses.mots, lancer, budget, smig })));

const PAR_DEFAUT = 'repas';

const toutDe = (m: Metier) => [...m.paroles, ...m.depenses, ...m.horaires, ...m.departs, ...m.apprentissages];

interface Case {
  valeur: string;
  unite?: string;
  qui: string;
  note?: string | null;
}

/** Une partie de la journée. Sans rien de publié, « n.d. ». */
const Partie = ({ nom, cases }: { nom: string; cases: readonly Case[] }) => (
  <div>
    <h3>{nom}</h3>
    {cases.length ? (
      cases.map((c) => (
        <p key={c.valeur + c.qui}>
          <b>{c.valeur}</b> {c.unite}
          <small>{c.qui}</small>
          {c.note && <small>{c.note}</small>}
        </p>
      ))
    ) : (
      <p>
        <b>n.d.</b>
      </p>
    )}
  </div>
);

function TonMetier({ metiers, travail }: Matiere) {
  const [choix, setChoix] = useParametre('metier');
  const metier = metiers.find((m) => m.id === choix) ?? metiers.find((m) => m.id === PAR_DEFAUT)!;
  const pays = auRecensement(metier, travail);
  const heure = parHeure(metier);
  const dits = (sorte: Parole['sorte']): Case[] => metier.paroles.filter((p) => p.sorte === sorte).map((p) => ({ valeur: montantDe(p), unite: UNITES[p.par], qui: parole(p), note: p.a_savoir }));
  const paye = estPaye(metier);
  return (
    <Bloc3D id="ton-metier" fond="#f5b32a" encre="#2b1a2e" flex="1 1 100%" rang={0}>
      <h2>Une journée de travail</h2>
      <label className={`${marche.ville} ${styles.choix}`}>
        Métier
        <select value={metier.id} onChange={(e) => setChoix(e.target.value)}>
          {metiers.map((m) => (
            <option key={m.id} value={m.id}>
              {m.nom}
            </option>
          ))}
        </select>
      </label>
      <div className={styles.fiche} aria-live="polite">
        <p>{metier.detail}.</p>
        <div className={`${styles.journee} ${paye ? styles.paire : ''}`}>
          {paye ? (
            <Partie nom="La paie" cases={dits('paie')} />
          ) : (
            <>
              <Partie nom="Ce qui rentre" cases={dits('rentre')} />
              <Partie
                nom="Ce qui sort"
                cases={[
                  ...metier.depenses.map((d) => ({
                    valeur: montantDe(d),
                    unite: UNITES[d.par],
                    qui: `${d.nom}, ${d.ou}, ${d.debut.slice(0, 4)}`,
                    note: d.calcul && `Notre calcul${INSECABLE}: ${d.calcul}`,
                  })),
                  ...dits('paie').map((c) => ({ ...c, qui: `La paie. ${c.qui}` })),
                ]}
              />
              <Partie nom="Ce qui reste" cases={dits('reste')} />
            </>
          )}
          <Partie
            nom="Les heures"
            cases={[
              ...metier.horaires.map((h) => ({ valeur: h.texte, qui: parole(h) })),
              ...(heure ? [{ valeur: heure.montant, unite: "de l'heure", qui: `Notre calcul${INSECABLE}: ce qui reste, partagé entre ${heure.horaire.heures} heures.` }] : []),
            ]}
          />
          <Partie nom="Pour se lancer" cases={metier.departs.map((d) => ({ valeur: montantDe(d), qui: `${d.nom}, ${d.ou}, ${d.debut.slice(0, 4)}` }))} />
          <Partie nom="Pour apprendre" cases={metier.apprentissages.map((x) => ({ valeur: x.texte, qui: parole(x) }))} />
        </div>
        <p>
          {pays
            ? `Dans tout le pays${INSECABLE}: ${nombre(pays.entreprises)} petits commerces de ce genre, et ${nombre(pays.emplois)} personnes qui y travaillent. `
            : ''}
          Ces chiffres viennent souvent de personnes différentes{INSECABLE}: ne fais pas la soustraction.
        </p>
        <Preuve p={preuveDuCalcul(...toutDe(metier), ...(pays ? [travail.entreprises] : []))} />
      </div>
    </Bloc3D>
  );
}

const SORTIES = ['La marchandise', 'Le carburant, le transport', 'Le patron, le propriétaire', 'La place, les taxes, le repas'] as const;
const MAX = 10_000_000;

function TonCompte() {
  const [rentre, setRentre] = useState('');
  const [sorties, setSorties] = useState<readonly string[]>(SORTIES.map(() => ''));
  const [heures, setHeures] = useState('');
  const [jours, setJours] = useState('');
  const compte = compter({ rentre: lireNombre(rentre, MAX), sorties: sorties.map((s) => lireNombre(s, MAX)), heures: lireNombre(heures, 24), jours: lireNombre(jours, 7) });
  const { reste } = compte;
  return (
    <Bloc3D id="ton-compte" fond="#1c7a48" encre="#ffffff" flex="1.2 1 420px" rang={0}>
      <h2>Fais ton compte</h2>
      <p>Mets une journée normale, en francs. Rien n'est envoyé ni gardé.</p>
      <div className={`${prix.saisie} ${styles.cases}`}>
        <Quantite nom="Ce qui rentre" valeur={rentre} max={MAX} changer={setRentre} />
        {SORTIES.map((nom, i) => (
          <Quantite key={nom} nom={nom} valeur={sorties[i]!} max={MAX} changer={(v) => setSorties(sorties.map((s, j) => (j === i ? v : s)))} />
        ))}
        <Quantite nom="Heures dans la journée" valeur={heures} max={24} changer={setHeures} />
        <Quantite nom="Jours par semaine" valeur={jours} max={7} changer={setJours} />
      </div>
      <div className={styles.fiche} aria-live="polite">
        <div className={population.total}>
          <GrosChiffre taille={50}>{sommeDe(reste === null ? null : Math.abs(reste))}</GrosChiffre>
          <p className={prix.periode}>{reste === null ? `Écris d'abord ce qui rentre${INSECABLE}: le reste se calcule tout seul.` : reste < 0 ? 'Tu perds cet argent, par jour.' : 'Il te reste, par jour.'}</p>
        </div>
        <Faits
          lignes={[
            ['Ce qui sort, par jour', sommeDe(compte.sort)],
            ['Pour une heure', sommeDe(compte.parHeure)],
            ['Pour un mois', sommeDe(compte.parMois)],
          ]}
        />
      </div>
    </Bloc3D>
  );
}

function DansLePays({ metiers, travail }: Matiere) {
  const connus = metiers.flatMap((m) => auRecensement(m, travail) ?? []).toSorted((a, b) => b.entreprises - a.entreprises);
  return (
    <Bloc3D id="dans-le-pays" fond="#1f57a4" encre="#ffffff" flex="1 1 360px" rang={1}>
      <h2>Combien sont-ils dans le pays{INSECABLE}?</h2>
      <p>Des petits commerces sans vraie comptabilité, comptés en 2024. Les ventes ne sont pas le bénéfice.</p>
      <Parts titre="Petits commerces, par métier" lignes={connus.map((a) => ({ nom: a.nom, detail: `${francs(a.ventes_mois)} de ventes par mois`, part: a.entreprises }))} max={connus[0]!.entreprises} ecrire={nombre} />
      <p>Les {metiers.length - connus.length} autres métiers{INSECABLE}: n.d. Le recensement laisse de côté les transporteurs, les ambulants et ceux qui travaillent sans local.</p>
      <Preuve p={travail.entreprises} />
    </Bloc3D>
  );
}

const SEMAINES = [5, 6, 7].map((n) => ({ id: String(n), nom: `${n}${INSECABLE}jours` }));

function FaceAuSmig({ metiers, travail: { salaires }, budget, smig }: Matiere) {
  const [choix, setChoix] = useParametre('jours');
  const jours = SEMAINES.find((s) => s.id === choix)?.id ?? '6';
  const connus = metiers.flatMap((m) => moisDe(m, Number(jours)) ?? []);
  const absents = metiers.filter((m) => !connus.some((c) => c.metier === m)).map((m) => m.nom.toLowerCase());
  const reperes = [
    { nom: 'Le SMIG', part: smig.montant, detail: 'brut, pour 40 heures par semaine' },
    { nom: 'Le plus petit salaire de fonctionnaire', part: salaires.minimum, detail: 'brut' },
    { nom: 'Un fonctionnaire, en moyenne', part: salaires.moyen, detail: 'brut' },
  ].map((r) => ({ ...r, repere: true }));
  const lignes = [
    ...reperes,
    ...connus.map((c) => ({ nom: c.metier.nom, part: c.bas, valeur: montantDe({ ...c, sens: c.parole.sens }), detail: `${parole(c.parole)}${c.parole.personnes ? ', sa part' : ''}`, repere: false })),
  ].toSorted((a, b) => b.part - a.part);
  const livreur = parHeure(metiers.find((m) => m.id === 'livraison')!)!;
  const dessus = connus.filter((c) => c.bas >= smig.montant).length;
  return (
    <Bloc3D id="face-au-smig" fond="#2b1a2e" encre="#ffffff" flex="1.6 1 460px" rang={0}>
      <h2>Un mois, à côté du SMIG</h2>
      <p>Si on travaille{INSECABLE}:</p>
      <Choix nom="Jours par semaine" options={SEMAINES} choisi={jours} choisir={setChoix} />
      <div className={styles.fiche} aria-live="polite">
        <p>
          <b>
            {dessus} métiers sur {connus.length} dépassent le SMIG
          </b>
          , avec {jours} jours par semaine. Aucun congé, aucune retraite, et des jours sans rien.
        </p>
        <Parts titre="Par mois" lignes={lignes} max={salaires.moyen} ecrire={francs} />
        <p>
          Une heure au SMIG{INSECABLE}: {francs(Math.round(gainParHeure(smig.montant, budget.duree.semaine)))}. Une heure de livreur{INSECABLE}: {livreur.montant}, mais {livreur.horaire.heures} heures par jour. La barre s'arrête au chiffre le plus bas. n.d.{INSECABLE}: {absents.join(', ')}.
        </p>
        <Preuve p={preuveDuCalcul(...connus.map((c) => c.parole), smig, salaires, budget.duree)} />
      </div>
    </Bloc3D>
  );
}

function SeLancer({ metiers, lancer: { maitre, examen, capital } }: Matiere) {
  const lances = metiers.flatMap((m) => (m.departs[0] ? [{ m, d: m.departs[0] }] : []));
  const gratuits = metiers.filter((m) => m.apprentissages.some((x) => x.texte.includes('gratuit')));
  return (
    <Bloc3D id="se-lancer" fond="#f0905c" encre="#2b1a2e" flex="1 1 340px" rang={1}>
      <h2>Apprendre, puis se lancer</h2>
      <div className={population.total}>
        <GrosChiffre taille={50}>
          {`${maitre.bas} à ${maitre.haut}${INSECABLE}ans`}
        </GrosChiffre>
        <p className={prix.periode}>pour apprendre un métier chez un patron et ouvrir son propre atelier.</p>
      </div>
      <p>La formation gratuite de l'AGEFOP dure 12 mois, en entreprise, avec une prime. Elle existe pour{INSECABLE}: {gratuits.map((m) => m.nom.toLowerCase()).join(', ')}.</p>
      <Faits
        lignes={[
          ["Avant l'examen de l'État", `${examen.ans}${INSECABLE}ans`],
          [
            <>
              Petites entreprises avec moins de {francs(capital.montant)} de capital
              <small>Abidjan, {capital.debut.slice(0, 4)}, sur 100</small>
            </>,
            nombre(capital.part, 1),
          ],
          ...lances.map(
            ({ m, d }) =>
              [
                <>
                  {m.nom}
                  <small>{d.nom}</small>
                </>,
                montantDe(d),
              ] as const,
          ),
        ]}
      />
      <Preuve p={preuveDuCalcul(maitre, capital, ...lances.map((l) => l.d), ...gratuits.flatMap((m) => m.apprentissages))} />
    </Bloc3D>
  );
}

function CoteACote({ metiers, minimum, budget }: Matiere) {
  const muets = metiers.filter((m) => !m.paroles.length).map((m) => m.nom.toLowerCase());
  return (
    <Bloc3D id="cote-a-cote" fond="#6d3a83" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Ce qu'on en a écrit</h2>
      <p>Un reportage ou une étude par ligne, souvent une seule personne. Ça donne une idée, pas une moyenne.</p>
      <div className={styles.colonnes}>
        {SORTES.map((s) => (
          <div key={s.id}>
            <h3>{s.nom}</h3>
            <p>{s.texte}</p>
            <Faits
              lignes={parSorte(metiers, s.id).map(({ metier, parole: p }) => [
                <>
                  {metier.nom}
                  <small>
                    {p.ou}, {p.debut.slice(0, 4)}
                  </small>
                </>,
                <>
                  {montantDe(p)}
                  <small>{UNITES[p.par]}</small>
                </>,
              ])}
            />
          </div>
        ))}
        <div>
          <h3>Les heures</h3>
          <p>La première journée qu'on nous donne. La loi compte {budget.duree.jour} heures par jour pour un salarié.</p>
          <Faits
            lignes={metiers.flatMap((m) => {
              const h = m.horaires[0];
              return h
                ? [
                    [
                      <>
                        {m.nom}
                        <small>
                          {h.ou}, {h.debut.slice(0, 4)}
                        </small>
                      </>,
                      h.texte,
                    ] as const,
                  ]
                : [];
            })}
          />
        </div>
      </div>
      <div className={styles.appel}>
        <p>
          Aucun montant publié pour{INSECABLE}: {muets.join(', ')}. Avec {minimum} réponses par métier, nous publierons nos propres chiffres.
        </p>
        <Link to={CHEMIN_QUESTIONS}>Tu fais un de ces métiers{INSECABLE}? Sept questions, sans ton nom</Link>
      </div>
      <Preuve p={preuveDuCalcul(...metiers.flatMap(toutDe))} />
    </Bloc3D>
  );
}

export default function Metiers() {
  const matiere = use(lire());
  const { metiers, travail, minimum, lancer, smig } = matiere;
  useAncre();
  return (
    <Cadre pleinEcran>
      <title>{`Métiers de la débrouille · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>La débrouille</h1>
            <p>{metiers.length === 15 ? 'Quinze' : metiers.length} métiers, et ce qu'on sait de leurs journées.</p>
            <p className={population.sauts}>
              <a href="#face-au-smig">À côté du SMIG</a>
              <a href="#ton-compte">Fais ton compte</a>
              <a href="#cote-a-cote">Côte à côte</a>
              <Link to={CHEMIN_QUESTIONS}>Parler de ton métier</Link>
              <Link to="/travail">Le travail</Link>
            </p>
          </div>
          <div className={prix.caisses}>
            <TonMetier {...matiere} />
          </div>
          <div className={prix.caisses}>
            <FaceAuSmig {...matiere} />
            <SeLancer {...matiere} />
          </div>
          <div className={prix.caisses}>
            <TonCompte />
            <DansLePays {...matiere} />
          </div>
          <div className={prix.caisses}>
            <CoteACote {...matiere} />
          </div>
        </div>

        <div className={communs.fond}>
          <section id="methode" className={communs.section}>
            <h2>Méthode et sources</h2>
            <div className={communs.explications}>
              <p>
                <b>Les {metiers.length} métiers</b>{INSECABLE}: nous les avons choisis parce qu'on les croise tous les jours et qu'on peut s'y mettre sans diplôme. La liste peut changer.
              </p>
              <p>
                <b>Ce qu'on en a écrit</b>{INSECABLE}: des reportages et trois études. Le plus souvent, une personne raconte sa journée à un journaliste. Personne n'a vérifié ses comptes, et son voisin peut gagner moitié moins ou deux fois plus. Nous donnons le lieu et l'année, jamais le nom.
              </p>
              <p>
                <b>Rentrer, rester</b>{INSECABLE}: vendre pour 20 000 F ne veut pas dire gagner 20 000 F. Nous rangeons chaque chiffre selon ce que dit la source. Ne compare pas une colonne avec l'autre.
              </p>
              <p>
                <b>Ce qui sort</b>{INSECABLE}: seulement les dépenses que quelqu'un a chiffrées. Il en manque{INSECABLE}: l'huile, le sac, le repas de midi. «{INSECABLE}n.d.{INSECABLE}» veut dire que personne ne l'a publié, pas que c'est gratuit.
              </p>
              <p>
                <b>Un mois, à côté du SMIG</b>{INSECABLE}: nous prenons ce qui reste ou la paie d'un jour, fois les jours de travail, fois 52 semaines partagées en 12, au millier. Quand la somme se partage, nous donnons la part d'une personne. Les chiffres notés D n'y sont pas, ni la paie à la pièce. Le SMIG et les fonctionnaires sont en brut, avec un salaire tous les mois. Dans la débrouille, une panne ou une maladie, et la journée est perdue.
              </p>
              <p>
                <b>Pour se lancer</b>{INSECABLE}: un seul achat à la fois, jamais tout ce qu'il faut. Le local, le stock et les papiers manquent presque toujours. Les prix en ligne sont ceux du jour où nous les avons lus.
              </p>
              <p>
                <b>Pour apprendre</b>{INSECABLE}: chez un patron, c'est lui qui décide quand c'est fini. L'examen de l'État existe depuis 2025.
              </p>
              <p>
                <b>Pour une heure</b>{INSECABLE}: nous partageons ce qui reste entre les heures, à la dizaine de francs. Nous le faisons seulement quand la même personne donne les deux.
              </p>
              <p>
                <b>Fais ton compte</b>{INSECABLE}: ce qui rentre moins tout ce qui sort. Une case vide compte pour zéro. Un mois, c'est 52 semaines partagées en 12, arrondi à la centaine. Tes chiffres restent sur ton téléphone et s'effacent quand tu quittes la page.
              </p>
              <p>
                <b>La note</b>{INSECABLE}: C pour une seule source récente, D si elle est vieille ou si le chiffre étonne. Aucun de ces métiers n'a mieux pour le moment.
              </p>
              <p>
                <b>Dans le pays</b>{INSECABLE}: le recensement des entreprises de 2024, fait par l'ANStat. Il ne publie que ses dix activités les plus courantes. {metiers.filter((m) => m.activite).length} correspondent à un métier de cette page.
              </p>
              <p>
                <b>Ce qui vient</b>{INSECABLE}: nos propres chiffres, avec le questionnaire «{INSECABLE}Ton métier{INSECABLE}». Il demande ce qui reste un jour normal, les heures, l'argent du départ et le temps pour apprendre. À moins de {minimum} réponses pour un métier, nous ne publions rien.
              </p>
            </div>
            <ListeSources sources={sourcesDesMetiers(metiers, travail, lancer, smig)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
