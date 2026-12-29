import { use, useState } from 'react';
import { Link } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { useParametre } from '../../app/useParametre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { CoutDeLaVie, Famille as Donnees, PrixOfficiels } from '../../data/types';
import { preuveDuCalcul } from '../../domaines/calculs';
import { ECOLES, entre, fete, milliards, parHabitant, plusieurs, rentree, RYTHMES, tontine } from '../../domaines/famille';
import { enPart, francs, nombre } from '../../domaines/outils';
import { CHEMIN_QUESTIONS } from '../../domaines/registre';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import { Champ } from '../Champ';
import { Choix, Faits } from '../Culture/Faits';
import { ListeSources } from '../ListeSources';
import marche from '../Marche/Marche.module.css';
import { NotreCalcul } from '../NotreCalcul';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import communs from '../pratique.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { lireNombre } from '../Quantite';
import { sourcesDeLaFamille } from '../sources';
import styles from './Famille.module.css';

interface Matiere {
  famille: Donnees;
  ecole: CoutDeLaVie['ecole'];
  smig: PrixOfficiels['smig'];
  habitants: number;
}

let lecture: Promise<Matiere> | null = null;
const lire = () => (lecture ??= Promise.all([charger('famille'), charger('cout-de-la-vie'), charger('prix-officiels'), charger('reperes')]).then(([famille, { ecole }, { smig }, { population: p }]) => ({ famille, ecole, smig, habitants: p.pays })));

const sur100 = (n: number) => `${nombre(n)} sur 100`;

function LaTontine({ famille: { tontine: t } }: Matiere) {
  const { annees } = t;
  return (
    <Bloc3D id="tontine" fond="#0f7a4c" encre="#ffffff" flex="1.2 1 440px" rang={0}>
      <h2>La tontine</h2>
      <div className={population.total}>
        <GrosChiffre taille={64}>{sur100(annees.at(-1)!.part)}</GrosChiffre>
        <p className={prix.periode}>adultes ont mis de l'argent de côté avec une tontine, en {t.debut}.</p>
      </div>
      <Parts titre="Ont épargné avec une tontine" lignes={t.groupes.map((g) => ({ nom: g.nom, part: g.part }))} max={40} ecrire={enPart} />
      <Faits
        lignes={[
          [annees.slice(0, -1).map((a) => a.annee).join(', '), annees.slice(0, -1).map((a) => enPart(a.part)).join(', ')],
          ['Ont emprunté à une tontine', enPart(t.emprunt)],
          ['En banque ou par mobile money', enPart(t.compte)],
        ]}
      />
      <Preuve p={t} />
    </Bloc3D>
  );
}

function FaisTaTontine() {
  const [saisie, setSaisie] = useState({ mise: '10000', personnes: '10' });
  const [id, setId] = useState<string>('mois');
  const rythme = RYTHMES.find((r) => r.id === id)!;
  const mise = lireNombre(saisie.mise, 1_000_000) ?? 0;
  const personnes = lireNombre(saisie.personnes, 100) ?? 0;
  const { pot, tours, parMois } = tontine(mise, personnes, rythme);
  return (
    <Bloc3D id="ta-tontine" fond="#f5b32a" encre="#2b1a2e" flex="1 1 380px" rang={1}>
      <h2>Fais ta tontine</h2>
      <Choix nom="Tous les combien" options={RYTHMES} choisi={id} choisir={setId} clair />
      <div className={styles.champs}>
        <Champ nom="Chacun met" unite="F" valeur={saisie.mise} changer={(v) => setSaisie({ ...saisie, mise: v })} />
        <Champ nom="Vous êtes" unite="personnes" valeur={saisie.personnes} changer={(v) => setSaisie({ ...saisie, personnes: v })} />
      </div>
      <div className={population.total} aria-live="polite">
        <GrosChiffre taille={56}>{pot ? francs(pot) : `0${INSECABLE}F`}</GrosChiffre>
        <p className={prix.periode}>le jour où c'est ton tour.</p>
      </div>
      <Faits
        lignes={[
          ['La tontine dure', tours ? plusieurs(tours, rythme.unite) : 'n.d.'],
          ['Tu sors par mois', parMois ? francs(parMois) : `0${INSECABLE}F`],
          ['Servi en premier', personnes > 1 && mise ? `tu dois encore ${francs(pot - mise)}` : 'n.d.'],
        ]}
      />
      <p>Tu récupères ce que tu mets, ni plus ni moins. Si on te promet de gagner plus, ce n'est pas une tontine.</p>
    </Bloc3D>
  );
}

const Aide = ({ famille: { aide } }: Matiere) => (
  <Bloc3D id="aide" fond="#6d3a83" encre="#ffffff" flex="1.1 1 360px" rang={0}>
    <h2>On s'envoie de l'argent</h2>
    <Parts
      titre="Aide envoyée et reçue"
      lignes={[
        { nom: 'Ont reçu, dans le pays', part: aide.recu, detail: `En ${aide.avant.annee}${INSECABLE}: ${enPart(aide.avant.recu)}` },
        { nom: 'Ont envoyé, dans le pays', part: aide.envoye, detail: `En ${aide.avant.annee}${INSECABLE}: ${enPart(aide.avant.envoye)}` },
        { nom: "Ont reçu de l'étranger", part: aide.etranger },
      ]}
      max={60}
      ecrire={enPart}
    />
    <p>Part des adultes, en un an. Combien part au village chaque mois{INSECABLE}: n.d.</p>
    <Preuve p={aide} />
  </Bloc3D>
);

function Diaspora({ famille: { diaspora }, habitants }: Matiere) {
  const dernier = diaspora.annees.at(-1)!;
  return (
    <Bloc3D id="diaspora" fond="#1f57a4" encre="#ffffff" flex="1.1 1 360px" rang={1}>
      <h2>L'argent venu de l'étranger</h2>
      <Parts titre="Argent envoyé par la diaspora" lignes={diaspora.annees.map((a) => ({ nom: String(a.annee), part: a.milliards }))} max={dernier.milliards} ecrire={milliards} />
      <NotreCalcul p={diaspora}>
        Pour chaque habitant du pays, ça ferait {francs(parHabitant(dernier.milliards, habitants))} en {dernier.annee}.
      </NotreCalcul>
    </Bloc3D>
  );
}

const CoupDur = ({ famille: { urgence, inquietude: i } }: Matiere) => (
  <Bloc3D id="coup-dur" fond="#b8350f" encre="#ffffff" flex="1 1 320px" rang={2}>
    <h2>En cas de coup dur</h2>
    <div className={population.total}>
      <GrosChiffre taille={52}>{sur100(urgence.famille)}</GrosChiffre>
      <p className={prix.periode}>trouveraient l'argent d'abord en famille ou chez des amis.</p>
    </div>
    <Faits
      lignes={[
        ['Avec leur épargne', enPart(urgence.epargne)],
        ['Impossible, même en un mois', enPart(urgence.impossible)],
        ['Premier souci : la santé'.replace(' :', `${INSECABLE}:`), enPart(i.sante)],
        ['Premier souci : finir le mois'.replace(' :', `${INSECABLE}:`), enPart(i.mois)],
        ["Premier souci : l'école".replace(' :', `${INSECABLE}:`), enPart(i.ecole)],
      ]}
    />
    <Preuve p={urgence} />
  </Bloc3D>
);

function Mariage({ famille }: Matiere) {
  const { mairies, fete: f } = famille;
  const [voulue, choisirMairie] = useParametre('mairie');
  const [salle, choisirSalle] = useParametre('salle');
  const [texte, setTexte] = useState('150');
  const communes = mairies.communes.map((c) => c.nom);
  const commune = communes.find((c) => c === voulue) ?? 'Yopougon';
  const formule = f.formules.find((x) => x.id === salle) ?? f.formules[0]!;
  const invites = lireNombre(texte, 2000) ?? 0;
  const { lignes, total } = fete(famille, formule.id, invites, commune);
  return (
    <Bloc3D id="mariage" fond="#2b1a2e" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Combien coûte un mariage{INSECABLE}?</h2>
      <Choix nom="La salle" options={f.formules} choisi={formule.id} choisir={choisirSalle} />
      <div className={styles.champs}>
        <label className={marche.ville}>
          Mairie
          <select value={commune} onChange={(e) => choisirMairie(e.target.value)}>
            {communes.toSorted((a, b) => a.localeCompare(b, 'fr')).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <Champ nom="Invités" unite="personnes" valeur={texte} changer={setTexte} />
      </div>
      <div className={styles.deux}>
        <div aria-live="polite">
          <div className={population.total}>
            <GrosChiffre taille={44}>{entre(total)}</GrosChiffre>
            <p className={prix.periode}>pour la mairie, la salle, le repas et les boissons.</p>
          </div>
          <Faits lignes={lignes.map((l) => [l.nom, entre(l.prix)] as const)} />
          <h3 className={styles.titre}>Et souvent en plus</h3>
          <Faits lignes={f.autres.map((a) => [a.nom, entre(a.prix)] as const)} />
        </div>
        <div>
          <h3>La mairie, commune par commune</h3>
          <Parts titre="Prix du mariage civil" lignes={mairies.communes.map((c) => ({ nom: c.nom, part: c.prix[1], valeur: entre(c.prix), repere: c.nom === commune }))} max={100_000} ecrire={francs} />
        </div>
      </div>
      <NotreCalcul p={preuveDuCalcul(f, mairies)}>Les prix d'une agence d'événements d'Abidjan, au plus bas et au plus haut, fois tes invités. Adjamé et Bingerville{INSECABLE}: n.d.</NotreCalcul>
    </Bloc3D>
  );
}

function Rentree({ famille, ecole, smig }: Matiere) {
  const [voulue, choisir] = useParametre('ecole');
  const [livres, setLivres] = useState('louer');
  const [enfants, setEnfants] = useState('1');
  const ou = ECOLES.find((e) => e.id === voulue) ?? ECOLES[0];
  const { lignes, total } = rentree(ecole, famille, ou.id, livres === 'acheter');
  const combien = lireNombre(enfants, 20) ?? 0;
  const { ecolage } = famille;
  return (
    <Bloc3D id="rentree" fond="#1b6f80" encre="#ffffff" flex="1.4 1 460px" rang={0}>
      <h2>Une rentrée en 6e</h2>
      <Choix nom="Quelle école" options={ECOLES} choisi={ou.id} choisir={choisir} />
      <Choix
        nom="Les livres"
        options={[
          { id: 'louer', nom: 'Livres loués' },
          { id: 'acheter', nom: 'Livres achetés' },
        ]}
        choisi={livres}
        choisir={setLivres}
      />
      <div className={styles.champs}>
        <Champ nom="Enfants" unite="au collège" valeur={enfants} changer={setEnfants} />
      </div>
      <div className={population.total} aria-live="polite">
        <GrosChiffre taille={56}>{combien ? francs(total * combien) : `0${INSECABLE}F`}</GrosChiffre>
        <p className={prix.periode}>
          pour {combien || 0} enfant{combien > 1 && 's'}, soit {enPart((total * combien * 100) / smig.montant)} d'un SMIG.
        </p>
      </div>
      <Faits lignes={[...lignes.map((l) => [l.nom, francs(l.prix)] as const), ['Sac, chaussures, cotisations, cantine, transport', 'n.d.'] as const]} />
      <NotreCalcul p={preuveDuCalcul(ecole, ecolage, smig)}>
        {ou.id === 'prive' ? `L'enfant est placé là par l'État. L'école demande ${entre(ecolage.prix)}, souvent ${francs(ecolage.souvent)}.` : 'Un seul prix par ligne, vu en ligne ou dans la presse.'} Le primaire{INSECABLE}: n.d.
      </NotreCalcul>
    </Bloc3D>
  );
}

function Funerailles({ famille: { funerailles: f, village: v } }: Matiere) {
  const [texte, setTexte] = useState('21');
  const jours = lireNombre(texte, 365) ?? 0;
  return (
    <Bloc3D id="funerailles" fond="#4a3b56" encre="#ffffff" flex="1 0 auto" rang={1}>
      <h2>Des funérailles</h2>
      <div className={styles.champs}>
        <Champ nom="Jours à la morgue" unite={`à ${francs(f.morgue)}`} valeur={texte} changer={setTexte} />
      </div>
      <div className={population.total} aria-live="polite">
        <GrosChiffre taille={48}>{jours ? francs(jours * f.morgue) : `0${INSECABLE}F`}</GrosChiffre>
        <p className={prix.periode}>seulement pour garder le corps, à Abidjan.</p>
      </div>
      <Faits
        lignes={[
          ["Une famille, avant l'enterrement", `plus de ${francs(f.familles[0])}`],
          ['Une autre famille, à Abidjan', `plus de ${francs(f.familles[1])}`],
          [`Au village, au plus simple, ${v.lieu}`, `environ ${francs(v.minimum)}`],
          ['Le même enterrement, remis à plus tard', `environ ${francs(v.plus_tard)}`],
          ['Un cercueil, au village', entre(v.cercueil)],
        ]}
      />
      <Preuve p={preuveDuCalcul(f, v)} />
    </Bloc3D>
  );
}

const Bapteme = ({ famille: { bapteme: b } }: Matiere) => (
  <Bloc3D id="bapteme" fond="#f0905c" encre="#2b1a2e" flex="1 0 auto" rang={2}>
    <h2>Un baptême</h2>
    <div className={population.total}>
      <GrosChiffre taille={48}>n.d.</GrosChiffre>
      <p className={prix.periode}>Personne n'a publié ce que coûte la fête.</p>
    </div>
    <p>
      Le seul prix écrit{INSECABLE}: {francs(b.bapteme)} de droits d'auteur pour la musique, annoncés en 2020 à Abidjan et Assinie. Pour un mariage, {francs(b.mariage)}.
    </p>
    <Preuve p={b} />
  </Bloc3D>
);

const Pertes = ({ famille: { pertes: p } }: Matiere) => (
  <Bloc3D id="arnaques" fond="#b8350f" encre="#ffffff" flex="1 1 380px" rang={0}>
    <h2>Quand la tontine disparaît</h2>
    <p>Une étude a écouté {p.personnes} personnes d'Abidjan sur les tontines en ligne. Voici ce que certaines ont perdu.</p>
    <Parts titre="Argent perdu dans une tontine en ligne" lignes={p.perdu.map((n, i) => ({ nom: ['Tontine cuisine', 'Pour un commerce', 'Groupe WhatsApp', 'La caisse du groupe'][i]!, part: n }))} max={p.perdu.at(-1)!} ecrire={francs} />
    <p>Avant d'entrer{INSECABLE}: connais tout le monde en vrai, écris l'ordre des tours, et ne paie jamais un inconnu.</p>
    <Preuve p={p} />
  </Bloc3D>
);

const Parle = () => (
  <Bloc3D id="ta-famille" fond="#0f7a4c" encre="#ffffff" flex="1 1 380px" rang={1}>
    <h2>Et dans ta famille{INSECABLE}?</h2>
    <p>Sept questions, avec des réponses toutes prêtes. Ni ton nom, ni ton numéro. Tu peux passer celles qui te gênent.</p>
    <Faits
      lignes={[
        ['Ce que tu mets dans ta tontine', 'n.d.'],
        ['Ce que tu donnes à la famille', 'n.d.'],
        ["Ce que la famille t'envoie", 'n.d.'],
        ['Ta dernière rentrée, par enfant', 'n.d.'],
      ]}
    />
    <Link to={CHEMIN_QUESTIONS} className={marche.envoyer}>
      Répondre aux questions
    </Link>
  </Bloc3D>
);

export default function Famille() {
  const matiere = use(lire());
  const { famille, ecole, smig } = matiere;
  useAncre();
  return (
    <Cadre pleinEcran>
      <title>{`Famille et solidarité · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Famille et solidarité</h1>
            <p>Ce qu'on se donne, ce qu'on se prête, et ce que coûtent les grands jours.</p>
            <p className={population.sauts}>
              <a href="#tontine">La tontine</a>
              <a href="#aide">L'aide</a>
              <a href="#mariage">Le mariage</a>
              <a href="#rentree">La rentrée</a>
              <a href="#funerailles">Les funérailles</a>
            </p>
          </div>
          <div className={prix.caisses}>
            <LaTontine {...matiere} />
            <FaisTaTontine />
          </div>
          <div className={prix.caisses}>
            <Aide {...matiere} />
            <Diaspora {...matiere} />
            <CoupDur {...matiere} />
          </div>
          <div className={prix.caisses}>
            <Mariage {...matiere} />
          </div>
          <div className={prix.caisses}>
            <Rentree {...matiere} />
            <div className={styles.pile}>
              <Funerailles {...matiere} />
              <Bapteme {...matiere} />
            </div>
          </div>
          <div className={prix.caisses}>
            <Pertes {...matiere} />
            <Parle />
          </div>
        </div>

        <div className={communs.fond}>
          <section id="methode" className={communs.section}>
            <h2>Méthode et sources</h2>
            <div className={communs.explications}>
              <p>
                <b>La tontine et l'aide</b>{INSECABLE}: l'enquête Findex de la Banque mondiale. Elle interroge environ {nombre(famille.tontine.personnes)} personnes de 15 ans et plus dans tout le pays. Elle compte les tontines et l'argent confié à quelqu'un hors de la famille. Un petit écart entre deux années peut être du hasard.
              </p>
              <p>
                <b>Fais ta tontine</b>{INSECABLE}: la mise de chacun, fois le nombre de personnes. Chaque tour sert une personne, la mise de la personne servie est comptée dedans. Par mois{INSECABLE}: 30 jours, ou 52 semaines partagées en 12. Tes chiffres restent sur ton téléphone.
              </p>
              <p>
                <b>L'argent de la diaspora</b>{INSECABLE}: les chiffres donnés par le ministère. D'autres organismes trouvent plus ou moins. Par habitant, nous partageons entre les {nombre(matiere.habitants)} habitants du recensement de 2021.
              </p>
              <p>
                <b>Le mariage</b>{INSECABLE}: les mairies ont été appelées par un journal fin 2023. Les prix de la fête viennent d'une agence qui vend ce service{INSECABLE}: ils peuvent pousser vers le haut. Beaucoup de familles font autrement, dans une cour et avec les tantes à la cuisine.
              </p>
              <p>
                <b>La rentrée</b>{INSECABLE}: une seule valeur par ligne. Les livres sont les huit manuels de 6e et de 5e. Dans le privé, il s'agit d'un enfant placé par l'État. Un enfant inscrit par ses parents paie toute la scolarité, bien plus chère.
              </p>
              <p>
                <b>Les funérailles</b>{INSECABLE}: trois histoires racontées à des journalistes, pas une moyenne. Le prix de la morgue est celui d'une seule famille.
              </p>
              <p>
                <b>Les tontines perdues</b>{INSECABLE}: l'étude a cherché des victimes. Elle ne dit pas combien de tontines tournent mal.
              </p>
              <p>
                <b>Ce qui vient</b>{INSECABLE}: nos propres chiffres, avec le questionnaire «{INSECABLE}La famille{INSECABLE}».
              </p>
            </div>
            <ListeSources sources={sourcesDeLaFamille(famille, ecole, smig)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
