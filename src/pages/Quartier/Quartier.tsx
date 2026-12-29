import { use } from 'react';
import { Link } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { useParametre } from '../../app/useParametre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { APied, NosCoupures, Quartier as Donnees, Releves } from '../../data/types';
import { aCommune, francs, nombre, somme } from '../../domaines/outils';
import { CIBLES, MOTS, debit, marcher, nosCoupures, ordures, parLePlusLoin, preuveAPied, semaineDEcole } from '../../domaines/quartier';
import { CHEMIN_COUPURES, CHEMIN_QUESTIONS } from '../../domaines/registre';
import { deCommune, duree } from '../../domaines/trajets';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import { Choix, Faits } from '../Culture/Faits';
import { ListeSources } from '../ListeSources';
import { NotreCalcul } from '../NotreCalcul';
import marche from '../Marche/Marche.module.css';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import communs from '../pratique.module.css';
import { sourcesDuQuartier } from '../sources';
import styles from './Quartier.module.css';

interface Matiere {
  quartier: Donnees;
  aPied: APied;
  nos: NosCoupures;
  regles: Releves['regles'];
  habitants: number;
}

let lecture: Promise<Matiere> | null = null;
const lire = () =>
  (lecture ??= Promise.all([charger('quartier'), charger('a-pied'), charger('nos-coupures'), charger('releves'), charger('reperes')]).then(([quartier, aPied, nos, { regles }, { population: p }]) => ({ quartier, aPied, nos, regles, habitants: p.abidjan })));

function DeChezToi({ aPied }: Matiere) {
  const [voulue, choisirCommune] = useParametre('commune');
  const [voulu, choisirQuartier] = useParametre('quartier');
  const commune = aPied.communes.find((c) => c.nom === voulue) ?? aPied.communes.find((c) => c.nom === 'Yopougon')!;
  const quartiers = aPied.quartiers.filter((q) => q.commune === commune.nom);
  const quartier = quartiers.find((q) => q.id === voulu);
  const temps = CIBLES.map((c) => ({ ...c, ici: quartier ? quartier.minutes[c.id] : commune.milieu[c.id], partout: commune.milieu[c.id], loin: commune.loin[c.id] }));
  const ecole = temps[0]!.ici;
  const proches = temps.filter((t) => t.ici !== null && t.ici <= 15).length;
  return (
    <Bloc3D id="a-pied" fond="#0f7a4c" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Tout à pied, depuis chez toi</h2>
      <div className={styles.choix}>
        <label className={marche.ville}>
          Commune
          <select value={commune.nom} onChange={(e) => choisirCommune(e.target.value)}>
            {aPied.communes.map((c) => (
              <option key={c.nom}>{c.nom}</option>
            ))}
          </select>
        </label>
        <label className={marche.ville}>
          Quartier
          <select value={quartier?.id ?? ''} onChange={(e) => choisirQuartier(e.target.value)}>
            <option value="">Toute la commune</option>
            {quartiers.map((q) => (
              <option key={q.id} value={q.id}>
                {q.nom}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className={styles.fiche} aria-live="polite">
        <div>
          <Parts
            titre={`Minutes de marche, ${quartier?.nom ?? commune.nom}`}
            lignes={temps.map((t) => ({ nom: t.nom, part: t.ici === null ? null : Math.min(t.ici, 60), valeur: marcher(t.ici), detail: quartier ? `${commune.nom}${INSECABLE}: ${marcher(t.partout)}` : undefined }))}
            max={60}
            ecrire={marcher}
          />
        </div>
        <div>
          <div className={population.total}>
            <GrosChiffre taille={64}>{`${proches} sur ${temps.length}`}</GrosChiffre>
            <p className={prix.periode}>à moins d'un quart d'heure de marche.</p>
          </div>
          <Faits
            lignes={[
              ["L'école, aller et retour", ecole === null ? 'n.d.' : duree(ecole * 2)],
              ["Par semaine d'école", ecole === null ? 'n.d.' : duree(semaineDEcole(ecole, false) * 60)],
              ['Si on rentre manger à midi', ecole === null ? 'n.d.' : duree(semaineDEcole(ecole, true) * 60)],
              [`Rues à plus d'un quart d'heure d'une pharmacie, ${aCommune(commune.nom)}`, `${commune.loin.pharmacie} sur 100`],
            ]}
          />
          <p>{quartier ? `Le départ est au centre du quartier. Au bout de la rue, ça change.` : `La moitié des rues ${deCommune(commune.nom)} est plus près que ça, l'autre moitié plus loin.`} La carte ne connaît pas tous les lieux{INSECABLE}: tu en as peut-être un à côté.</p>
        </div>
      </div>
      <NotreCalcul p={preuveAPied(aPied)}>Les rues de la carte, à {aPied.metres_par_minute} mètres par minute, soit 4,5 km à l'heure.</NotreCalcul>
    </Bloc3D>
  );
}

function ParCommune({ aPied }: Matiere) {
  const [voulue, choisir] = useParametre('vers');
  const cible = CIBLES.find((c) => c.id === voulue) ?? CIBLES[0];
  const communes = aPied.communes.toSorted(parLePlusLoin(cible.id));
  return (
    <Bloc3D id="par-commune" fond="#2b1a2e" encre="#ffffff" flex="1.5 1 460px" rang={0}>
      <h2>Où marche-t-on le plus{INSECABLE}?</h2>
      <Choix nom="Jusqu'où" options={CIBLES.map((c) => ({ id: c.id, nom: c.court }))} choisi={cible.id} choisir={choisir} />
      <div className={styles.barres} aria-live="polite">
        <Parts
          titre={`${cible.nom}, minutes de marche`}
          lignes={communes.map((c) => ({ nom: c.nom, part: Math.min(c.milieu[cible.id], 90), valeur: marcher(c.milieu[cible.id]) }))}
          max={90}
          ecrire={marcher}
        />
      </div>
      <p>À Songon, Anyama et Bingerville, la carte est encore pauvre{INSECABLE}: les vrais temps sont sûrement plus courts.</p>
      <NotreCalcul p={preuveAPied(aPied)}>Les rues de la carte, à {aPied.metres_par_minute} mètres par minute, soit 4,5 km à l'heure.</NotreCalcul>
    </Bloc3D>
  );
}

const Courant = ({ quartier: { courant } }: Matiere) => (
  <Bloc3D id="courant" fond="#f5b32a" encre="#2b1a2e" flex="1 0 auto" rang={1}>
    <h2>Le courant coupé</h2>
    <div className={population.total}>
      <GrosChiffre taille={64}>{`${nombre(courant.heures, 1)}${INSECABLE}heures`}</GrosChiffre>
      <p className={prix.periode}>sans courant en {courant.debut}, pour un client moyen du pays.</p>
    </div>
    <Faits
      lignes={[
        [`En ${courant.avant.annee}`, `${courant.avant.heures}${INSECABLE}heures`],
        [`Par mois, en ${courant.debut}`, duree((courant.heures / 12) * 60)],
        [`Prévu pour ${courant.but.annee}`, `${courant.but.heures}${INSECABLE}heures`],
        ['Quartier par quartier', 'n.d.'],
      ]}
    />
    <p>Personne ne publie les coupures commune par commune. C'est ce que notre carnet va chercher.</p>
    <Preuve p={courant} />
  </Bloc3D>
);

function NotreCarnet({ nos, regles }: Matiere) {
  const { carnets, jours, vitesses } = regles.coupures;
  return (
    <Bloc3D id="notre-carnet" fond="#b8350f" encre="#ffffff" flex="1 0 auto" rang={2}>
      <h2>Notre carnet des coupures</h2>
      <p>Une touche quand ça part, une touche quand ça revient. Trois communes pour commencer.</p>
      <ul className={styles.suivi}>
        {nosCoupures(nos, regles).map((c) => (
          <li key={c.commune}>
            <b>{c.commune}</b>
            {c.heures && c.fois
              ? `Courant${INSECABLE}: ${duree(c.heures.courant * 60)} par mois, en ${nombre(c.fois.courant)} fois. Eau${INSECABLE}: ${duree(c.heures.eau * 60)}.`
              : `${c.carnets} carnet${c.carnets > 1 ? 's' : ''} sur ${carnets}, tenus ${jours} jours`}
            {c.mbps === null ? `. ${c.mesures} mesure${c.mesures > 1 ? 's' : ''} d'internet sur ${vitesses}` : `. Internet${INSECABLE}: ${nombre(c.mbps, 1)}${INSECABLE}Mb/s`}
          </li>
        ))}
      </ul>
      <Link to={CHEMIN_COUPURES} className={styles.bouton}>
        Ouvre ton carnet
      </Link>
    </Bloc3D>
  );
}

function Pluie({ quartier: { pluie } }: Matiere) {
  const total = somme(pluie.communes, (c) => c.sites);
  return (
    <Bloc3D id="pluie" fond="#1f57a4" encre="#ffffff" flex="1.3 1 420px" rang={1}>
      <h2>Quand l'eau monte</h2>
      <p>
        {total} endroits à risque dans la liste du District, en {pluie.debut.slice(0, 4)}
        {INSECABLE}: l'eau y monte, ou la terre y glisse.
      </p>
      <Parts titre="Endroits à risque, par commune" lignes={pluie.communes.map((c) => ({ nom: c.nom, part: c.sites }))} max={pluie.communes[0]!.sites} ecrire={(n) => nombre(n)} />
      <p>Treichville et le Plateau n'y sont pas. En danger{INSECABLE}? Pars d'abord, puis appelle le 180, les pompiers.</p>
      <Preuve p={pluie} />
    </Bloc3D>
  );
}

const Bruit = ({ quartier: { bruit } }: Matiere) => (
  <Bloc3D id="bruit" fond="#6d3a83" encre="#ffffff" flex="1.3 1 420px" rang={0}>
    <h2>Trop de bruit</h2>
    <p>{nombre(bruit.plaintes)} plaintes au ministère en onze ans, de fin 2011 à fin 2022.</p>
    <Parts titre="Plaintes pour le bruit" lignes={bruit.zones.map((z) => ({ nom: z.nom, part: z.plaintes }))} max={bruit.zones[0]!.plaintes} ecrire={(n) => nombre(n)} />
    <Faits
      lignes={[
        ["L'amende, le jour", `${nombre(bruit.amende.jour[0])} à ${francs(bruit.amende.jour[1])}`],
        ["L'amende, la nuit", `${nombre(bruit.amende.nuit[0])} à ${francs(bruit.amende.nuit[1])}`],
        ['Contraventions en onze ans', nombre(bruit.contraventions)],
      ]}
    />
    <p>Beaucoup de plaintes ne veut pas dire beaucoup de bruit{INSECABLE}: là où personne n'écrit au ministère, on ne compte rien.</p>
    <Preuve p={bruit} />
  </Bloc3D>
);

function Ordures({ quartier: { ordures: o }, habitants }: Matiere) {
  const [bas, haut] = ordures(o, habitants);
  return (
    <Bloc3D id="ordures" fond="#f0905c" encre="#2b1a2e" flex="1 1 320px" rang={2}>
      <h2>Les ordures</h2>
      <div className={population.total}>
        <GrosChiffre taille={52}>{`${nombre(o.tonnes[0])} à ${nombre(o.tonnes[1])}`}</GrosChiffre>
        <p className={prix.periode}>tonnes par jour, dans tout le district d'Abidjan.</p>
      </div>
      <Faits
        lignes={[
          ['Par personne et par jour', `${nombre(bas * 1000, 0)} à ${nombre(haut * 1000, 0)}${INSECABLE}grammes`],
          ['Pour un foyer de cinq, par semaine', `environ ${nombre(((bas + haut) / 2) * 35)}${INSECABLE}kilos`],
          ['Ramassage, commune par commune', 'n.d.'],
        ]}
      />
      <p>Tu veux dire quand on ramasse chez toi{INSECABLE}? C'est dans le questionnaire «{INSECABLE}Chez toi{INSECABLE}».</p>
      <NotreCalcul p={o}>Les tonnes d'un jour, partagées entre les habitants de 2021.</NotreCalcul>
    </Bloc3D>
  );
}

const Reseau = ({ quartier: { reseau } }: Matiere) => (
  <Bloc3D id="reseau" fond="#1b6f80" encre="#ffffff" flex="1 1 320px" rang={0}>
    <h2>Le réseau et internet</h2>
    <p>L'autorité des télécoms a testé les trois réseaux dans tout le pays, en juin 2024.</p>
    <Parts titre="Vitesse moyenne d'internet" lignes={reseau.operateurs.map((o) => ({ nom: o.nom, part: o.debit, detail: `${nombre(o.mauvais, 1)}${INSECABLE}% des appels s'entendent mal, ${nombre(o.rapides)}${INSECABLE}% passent en moins de 6 secondes` }))} max={reseau.operateurs[0]!.debit} ecrire={debit} />
    <p>La règle{INSECABLE}: moins de 2{INSECABLE}% de mauvais appels, et 95{INSECABLE}% d'appels rapides. Par quartier{INSECABLE}: n.d.</p>
    <Preuve p={reseau} />
  </Bloc3D>
);

const Lumiere = ({ quartier: { lumiere } }: Matiere) => (
  <Bloc3D id="lumiere" fond="#2b1a2e" encre="#ffffff" flex="1 1 320px" rang={1}>
    <h2>La lumière dans la rue</h2>
    <div className={population.total}>
      <GrosChiffre taille={52}>{nombre(lumiere.a_changer)}</GrosChiffre>
      <p className={prix.periode}>lampes de rue à remplacer dans le Grand Abidjan, par des lampes qui consomment moins.</p>
    </div>
    <Faits
      lignes={[
        ['Lampes qui signalent leurs pannes, au Plateau', nombre(lumiere.connectes)],
        ['Toutes les lampes de rue', 'n.d.'],
        ['Lampes en panne', 'n.d.'],
      ]}
    />
    <p>Combien de rues restent dans le noir{INSECABLE}? Personne ne le publie. Six questions, sans ton nom, et on commence à savoir.</p>
    <Link to={CHEMIN_QUESTIONS} className={styles.bouton}>
      Parle de ta rue
    </Link>
    <Preuve p={lumiere} />
  </Bloc3D>
);

export default function Quartier() {
  const matiere = use(lire());
  const { quartier, aPied, regles } = matiere;
  useAncre();
  return (
    <Cadre pleinEcran>
      <title>{`Mon quartier · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Mon quartier</h1>
            <p>Ce qui change la vie de tous les jours, au coin de la rue.</p>
            <p className={population.sauts}>
              <a href="#par-commune">Commune par commune</a>
              <a href="#courant">Le courant</a>
              <a href="#pluie">La pluie</a>
              <a href="#bruit">Le bruit</a>
              <a href="#reseau">Le réseau</a>
              <Link to={CHEMIN_COUPURES}>Ton carnet</Link>
            </p>
          </div>
          <div className={prix.caisses}>
            <DeChezToi {...matiere} />
          </div>
          <div className={prix.caisses}>
            <ParCommune {...matiere} />
            <div className={styles.pile}>
              <Courant {...matiere} />
              <NotreCarnet {...matiere} />
            </div>
          </div>
          <div className={prix.caisses}>
            <Pluie {...matiere} />
            <Bruit {...matiere} />
          </div>
          <div className={prix.caisses}>
            <Reseau {...matiere} />
            <Lumiere {...matiere} />
            <Ordures {...matiere} />
          </div>
        </div>

        <div className={communs.fond}>
          <section id="methode" className={communs.section}>
            <h2>Méthode et sources</h2>
            <div className={communs.explications}>
              <p>
                <b>À pied</b>{INSECABLE}: nous suivons les rues d'OpenStreetMap, sans les voies rapides, jusqu'au lieu le plus proche. Nous comptons {nombre(aPied.metres_par_minute)} mètres par minute, soit 4,5 km à l'heure. Avec un enfant ou une charge, c'est plus long.
              </p>
              <p>
                <b>Un quartier, une commune</b>{INSECABLE}: un quartier part de son centre. Pour une commune, nous partons de chaque rue{INSECABLE}: la moitié est plus près, l'autre plus loin.
              </p>
              <p>
                <b>Ce que la carte ne sait pas</b>{INSECABLE}: elle connaît {nombre(aPied.lieux.ecole)} écoles, {nombre(aPied.lieux.college)} collèges et lycées, {nombre(aPied.lieux.pharmacie)} pharmacies, {nombre(aPied.lieux.sante)} lieux de soins, {nombre(aPied.lieux.marche)} marchés et {nombre(aPied.lieux.arret)} arrêts dans le district. Il en manque. Un vrai trajet peut être plus court que le nôtre.
              </p>
              <p>
                <b>Le courant</b>{INSECABLE}: une moyenne pour tout le pays, donnée par CI-Énergies. Le chiffre par mois est l'année partagée en 12.
              </p>
              <p>
                <b>Quand l'eau monte</b>{INSECABLE}: nous comptons les lignes de la liste du District. Sa page de résumé oublie Koumassi, dont les {quartier.pluie.communes[0]!.sites} endroits sont pourtant dans le document. Nous les avons remis.
              </p>
              <p>
                <b>Les ordures par personne</b>{INSECABLE}: les tonnes d'un jour, partagées entre les {nombre(matiere.habitants)} habitants du recensement de 2021. Elles comptent aussi les marchés et les commerces.
              </p>
              <p>
                <b>Notre carnet</b>{INSECABLE}: nous publierons une commune avec {regles.coupures.carnets} carnets tenus au moins {regles.coupures.jours} jours, et la vitesse d'internet avec {regles.coupures.vitesses} mesures. Un carnet sans coupure compte aussi.
              </p>
              {MOTS.map((m) => (
                <p key={m.id} id={m.id}>
                  <b>{m.nom}</b>{INSECABLE}: {m.texte}
                </p>
              ))}
            </div>
            <ListeSources sources={sourcesDuQuartier(quartier, aPied)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
