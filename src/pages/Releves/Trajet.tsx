import { use, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { nomChezToi, useChezToi } from '../../app/useChezToi';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { FicheDeReleve, NosTrajets, Releves } from '../../data/types';
import { francs, jour, nombre } from '../../domaines/outils';
import { CHEMIN_TRAJET } from '../../domaines/registre';
import { avancementDesTrajets, duree, enTrajet, fichierDesTrajets, minutes, momentDe, nomDuMoment, relireChrono, relireTrajets, verifierTrajet, type Chrono, type ErreursTrajet, type SaisieTrajet, type Trajet as UnTrajet } from '../../domaines/trajets';
import { Bloc3D } from '../../ui/Bloc3D';
import { Entete } from '../Accueil/Entete';
import communs from '../pratique.module.css';
import prix from '../Prix/Prix.module.css';
import { Case } from './Case';
import fiches from './Fiche.module.css';
import { usePageGardee } from './horsReseau';
import { aujourdhui, enregistrerFichier, envoyer, garder, lireGardes } from './telephone';
import styles from './Trajet.module.css';

let lecture: Promise<{ fiche: FicheDeReleve; nos: NosTrajets; regles: Releves['regles'] }> | null = null;
const lire = () => (lecture ??= Promise.all([charger('fiche'), charger('nos-trajets'), charger('releves')]).then(([fiche, nos, { regles }]) => ({ fiche, nos, regles })));

const CLE = 'trajets';
const CLE_CHRONO = 'trajet-en-cours';
const gardes = () => lireGardes(CLE, relireTrajets);
const chronoGarde = () => lireGardes(CLE_CHRONO, (t) => [relireChrono(t)])[0] ?? null;
const garderChrono = (c: Chrono | null) => {
  try {
    if (c) localStorage.setItem(CLE_CHRONO, JSON.stringify(c));
    else localStorage.removeItem(CLE_CHRONO);
  } catch {
    // Le chronomètre marche quand même, tant que la page reste ouverte.
  }
};
/** L'heure qu'il est, relue toutes les dix secondes pendant un trajet. */
function useMaintenant(actif: boolean): number {
  const [t, setT] = useState(Date.now);
  useEffect(() => {
    if (!actif) return;
    const lireLHeure = () => setT(Date.now());
    lireLHeure();
    const tic = setInterval(lireLHeure, 10_000);
    return () => clearInterval(tic);
  }, [actif]);
  return t;
}

const CONSEILS = [
  ['Jamais au volant', 'Seulement quand tu es passager, ou une fois garé.'],
  ['Range ton téléphone', 'Le chronomètre continue tout seul, même écran éteint ou page fermée.'],
  ["L'arrêt, pas ta maison", "Écris une gare, un arrêt ou un carrefour connu. Jamais une adresse."],
  ['Compte les changements', "Le trajet finit quand tu descends pour de bon. Additionne ce que tu as payé."],
  ['Garde tous les jours', "Même quand ça roule bien. Sinon, le temps du milieu est faux."],
  ['Envoie le soir même', 'Un téléphone se perd, et certains effacent ce qui dort une semaine.'],
] as const;

export default function Trajet() {
  const { fiche, nos, regles } = use(lire());
  const communes = fiche.communes.map((c) => c.nom);
  const [trajets, setTrajets] = useState(gardes);
  const [chrono, setChrono] = useState(chronoGarde);
  const [demande] = useSearchParams();
  const dernier = trajets.at(-1);
  const chezMoi = useChezToi();
  const [saisie, setSaisie] = useState<SaisieTrajet>(() => {
    // Un lien peut régler la page : /releves/trajet?de=Yopougon&vers=Plateau
    const voulue = (nom: string) => communes.find((c) => c === demande.get(nom));
    const [de, vers] = [voulue('de') ?? dernier?.de ?? nomChezToi(chezMoi, communes), voulue('vers') ?? dernier?.vers ?? ''];
    const pareil = dernier?.de === de && dernier.vers === vers;
    return { de, depart: pareil ? dernier.depart : '', vers, arrivee: pareil ? dernier.arrivee : '', moyen: dernier?.moyen ?? '', vehicules: String((pareil && dernier.vehicules) || 1), attente: '', route: '', prix: '', date: aujourdhui(), heure: '' };
  });
  const [erreurs, setErreurs] = useState<ErreursTrajet>({});
  const [message, setMessage] = useState('');
  const [supprime, setSupprime] = useState<{ trajet: UnTrajet; place: number } | null>(null);
  const [effacer, setEffacer] = useState(false);
  const prete = usePageGardee(CHEMIN_TRAJET);
  const maintenant = useMaintenant(chrono !== null);
  const formulaire = useRef<HTMLFormElement>(null);
  const viser = (nom: string) => formulaire.current?.querySelector<HTMLElement>(`[name="${nom}"]`)?.focus();

  const changer = (champ: keyof SaisieTrajet) => (e: { target: { value: string } }) => {
    setSaisie({ ...saisie, [champ]: e.target.value, ...(champ === 'de' && { depart: '' }), ...(champ === 'vers' && { arrivee: '' }) });
    setErreurs({ ...erreurs, [champ]: undefined });
  };
  const regler = (c: Chrono | null) => {
    garderChrono(c);
    setChrono(c);
  };
  const toucher = () => {
    const t = Date.now();
    if (!chrono) {
      setMessage('');
      regler({ arret: t, monte: null });
    } else if (chrono.monte === null) regler({ ...chrono, monte: t });
    else {
      const debut = new Date(chrono.arret).toISOString();
      setSaisie({ ...saisie, attente: String(minutes(chrono.arret, chrono.monte)), route: String(Math.max(1, minutes(chrono.monte, t))), date: debut.slice(0, 10), heure: debut.slice(11, 16) });
      setErreurs({ ...erreurs, attente: undefined, route: undefined, date: undefined, heure: undefined });
      setMessage('Bien arrivé. Écris le prix, puis garde ton trajet.');
      regler(null);
      viser('prix');
    }
  };
  const ranger = (liste: UnTrajet[], dit: string) => {
    const garde = garder(CLE, liste);
    setTrajets(liste);
    setEffacer(false);
    setMessage(garde ? dit : 'Ton téléphone refuse de garder ce trajet. Envoie-le avant de fermer la page.');
  };
  const enregistrer = (e: FormEvent) => {
    e.preventDefault();
    const soucis = verifierTrajet(saisie, nos, communes, aujourdhui());
    setErreurs(soucis);
    const premier = Object.keys(soucis)[0];
    if (premier) {
      setMessage('');
      viser(premier);
      return;
    }
    // Relu d'abord : la page peut être ouverte deux fois.
    const avant = gardes();
    const base = avant.length ? avant : trajets;
    const trajet = enTrajet(saisie, `${Date.now()}-${base.length}`);
    ranger([...base, trajet], `Gardé${INSECABLE}: ${trajet.de}, ${trajet.vers}, ${duree(trajet.attente + trajet.route)}.`);
    setSupprime(null);
    setSaisie({ ...saisie, attente: '', route: '', prix: '', heure: '' });
  };
  const inverser = () => {
    setSaisie({ ...saisie, de: saisie.vers, depart: saisie.arrivee, vers: saisie.de, arrivee: saisie.depart });
    setErreurs({});
  };
  const enlever = (trajet: UnTrajet) => {
    setSupprime({ trajet, place: trajets.indexOf(trajet) });
    ranger(trajets.filter((t) => t !== trajet), 'Trajet supprimé.');
  };
  const annuler = () => {
    if (supprime) ranger(trajets.toSpliced(supprime.place, 0, supprime.trajet), 'Le trajet est revenu.');
    setSupprime(null);
  };

  const etape = !chrono
    ? { grand: `0${INSECABLE}min`, texte: "Touche quand tu arrives à l'arrêt.", bouton: "Je suis à l'arrêt" }
    : chrono.monte === null
      ? { grand: duree(minutes(chrono.arret, maintenant)), texte: "d'attente", bouton: 'Je monte' }
      : { grand: duree(minutes(chrono.monte, maintenant)), texte: `de route, après ${duree(minutes(chrono.arret, chrono.monte))} d'attente`, bouton: 'Je descends' };
  const commune = (nom: string, cle: 'de' | 'vers') => (
    <Case nom={nom} erreur={erreurs[cle]} aide="La commune">
      {(a) => (
        <select {...a} name={cle} value={saisie[cle]} onChange={changer(cle)}>
          <option value="">Choisis</option>
          {communes.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      )}
    </Case>
  );
  const texte = (nom: string, cle: 'depart' | 'arrivee', aide: string) => (
    <Case nom={nom} erreur={erreurs[cle]} aide={aide}>
      {(a) => <input {...a} name={cle} autoComplete="off" maxLength={80} value={saisie[cle]} onChange={changer(cle)} />}
    </Case>
  );
  const chiffre = (nom: string, cle: 'vehicules' | 'attente' | 'route' | 'prix', aide: string) => (
    <Case nom={nom} erreur={erreurs[cle]} aide={aide}>
      {(a) => <input {...a} name={cle} className={fiches.montant} inputMode="numeric" autoComplete="off" value={saisie[cle]} onChange={changer(cle)} />}
    </Case>
  );

  const fichier = `trajets-${aujourdhui()}.csv`;
  return (
    <Cadre pleinEcran>
      <title>{`Chronométrer un trajet · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Chronométrer un trajet</h1>
            <p role="status" className={prete ? fiches.prete : undefined}>
              {prete ? 'Prête pour la route, même sans réseau' : 'Garde cette page ouverte pendant le trajet'}
            </p>
          </div>
          <div className={prix.caisses}>
            <Bloc3D id="trajet" fond="#f5b32a" encre="#2b1a2e" flex="1.2 1 440px" rang={0}>
              <form ref={formulaire} className={fiches.fiche} onSubmit={enregistrer} noValidate>
                <div className={styles.chrono}>
                  <p>
                    <strong>{etape.grand}</strong>
                    {etape.texte}
                  </p>
                  {chrono && (
                    <button type="button" className={styles.petit} onClick={() => regler(null)}>
                      Arrêter
                    </button>
                  )}
                  <button type="button" onClick={toucher}>
                    {etape.bouton}
                  </button>
                </div>
                {commune(`Tu pars d'où${INSECABLE}?`, 'de')}
                {commune(`Tu vas où${INSECABLE}?`, 'vers')}
                {texte('Où tu montes', 'depart', "L'arrêt, la gare ou le carrefour")}
                {texte('Où tu descends', 'arrivee', "L'arrêt, la gare ou le carrefour")}
                <button type="button" className={styles.inverser} onClick={inverser}>
                  Inverser pour le retour
                </button>
                <Case nom={`Comment${INSECABLE}?`} erreur={erreurs.moyen} aide="Celui où tu restes le plus longtemps">
                  {(a) => (
                    <select {...a} name="moyen" value={saisie.moyen} onChange={changer('moyen')}>
                      <option value="">Choisis</option>
                      {nos.moyens.map((m) => (
                        <option key={m}>{m}</option>
                      ))}
                    </select>
                  )}
                </Case>
                {chiffre(`Combien de véhicules${INSECABLE}?`, 'vehicules', '1 si tu ne changes pas')}
                {chiffre('Attente', 'attente', 'En minutes, avant de monter')}
                {chiffre('Route', 'route', 'En minutes, changements compris')}
                {chiffre('Prix payé', 'prix', 'En francs, pour tout le trajet')}
                <Case nom={`À quelle heure${INSECABLE}?`} erreur={erreurs.heure} aide="Ton arrivée à l'arrêt">
                  {(a) => <input {...a} name="heure" type="time" value={saisie.heure} onChange={changer('heure')} />}
                </Case>
                <Case nom={`Quel jour${INSECABLE}?`} large erreur={erreurs.date} aide="Le jour du trajet">
                  {(a) => <input {...a} name="date" type="date" max={aujourdhui()} value={saisie.date} onChange={changer('date')} />}
                </Case>
                <button type="submit" className={fiches.garder}>
                  Garder ce trajet
                </button>
              </form>
              <div className={fiches.message} role="status">
                {message && <p>{message}</p>}
                {supprime && (
                  <button type="button" onClick={annuler}>
                    Annuler
                  </button>
                )}
              </div>
            </Bloc3D>
            <Bloc3D id="mes-trajets" fond="#2b1a2e" encre="#ffffff" flex="1 1 380px" rang={1}>
              <h2>{trajets.length ? `${nombre(trajets.length)} trajet${trajets.length > 1 ? 's' : ''} dans ton téléphone` : 'Tes trajets'}</h2>
              {trajets.length === 0 ? (
                <ol className={fiches.etapes}>
                  <li>
                    <b>1</b> Touche «{INSECABLE}Je suis à l'arrêt{INSECABLE}». Remplis ton trajet pendant que tu attends.
                  </li>
                  <li>
                    <b>2</b> Touche encore quand tu montes, puis quand tu descends. Écris le prix.
                  </li>
                  <li>
                    <b>3</b> Refais-le {regles.trajets.nombre} fois à la même heure, sur {regles.trajets.jours} jours au moins, puis envoie tout.
                  </li>
                </ol>
              ) : (
                <>
                  <ol className={fiches.avance}>
                    {avancementDesTrajets(trajets, nos, regles).map((a) => (
                      <li key={a.cle}>
                        <span>
                          {a.nom}, {a.moment.toLowerCase()}, {a.moyen.toLowerCase()}
                        </span>
                        <i aria-hidden="true">
                          {Array.from({ length: Math.max(regles.trajets.nombre, a.combien) }, (_, i) => (
                            <i key={i} className={i < a.combien ? fiches.pris : undefined} />
                          )).slice(0, 12)}
                        </i>
                        <b className={a.fini ? fiches.fini : undefined}>{a.suite}</b>
                      </li>
                    ))}
                  </ol>
                  <details className={fiches.tous}>
                    <summary>Voir et corriger</summary>
                    <ul>
                      {trajets.toReversed().map((t) => (
                        <li key={t.id}>
                          <span>
                            <b>
                              {t.de}, {t.vers}, {duree(t.attente + t.route)}
                            </b>
                            <small>
                              {t.depart}, {t.arrivee}, {t.moyen.toLowerCase()}, {francs(t.prix)}. Le {jour(t.date)} à {t.heure}, {nomDuMoment(momentDe(t.date, t.heure, nos.heures), nos.heures).toLowerCase()}
                            </small>
                          </span>
                          <button type="button" onClick={() => enlever(t)} aria-label={`Supprimer ${t.de}, ${t.vers}, le ${jour(t.date)} à ${t.heure}`}>
                            Supprimer
                          </button>
                        </li>
                      ))}
                    </ul>
                  </details>
                  <div className={fiches.actions}>
                    <button type="button" className={fiches.principal} onClick={() => void envoyer(fichier, fichierDesTrajets(trajets), 'Mes trajets')}>
                      Envoyer mes trajets
                    </button>
                    <button type="button" onClick={() => enregistrerFichier(fichier, fichierDesTrajets(trajets))}>
                      Télécharger
                    </button>
                    {effacer ? (
                      <button type="button" className={fiches.danger} onClick={() => ranger([], 'Tout est effacé.')}>
                        Oui, tout effacer
                      </button>
                    ) : (
                      <button type="button" onClick={() => setEffacer(true)}>
                        Tout effacer
                      </button>
                    )}
                  </div>
                </>
              )}
              <p className={communs.preuve}>Rien ne part vers le site. Tes trajets restent dans ce téléphone jusqu'à ce que tu les envoies toi-même, à la personne de ton choix. L'heure exacte ne sera jamais publiée.</p>
            </Bloc3D>
          </div>
          <div className={prix.caisses}>
            <Bloc3D id="conseils" fond="#0f7a4c" encre="#ffffff" flex="1 1 100%" rang={2}>
              <h2>Avant de partir</h2>
              <ol className={fiches.conseils}>
                {CONSEILS.map(([nom, t]) => (
                  <li key={nom}>
                    <b>{nom}</b>
                    {t}
                  </li>
                ))}
              </ol>
              <p>
                <Link to="/temps-de-trajet#dix-trajets" className={fiches.lien}>
                  Voir les trajets que nous cherchons
                </Link>
              </p>
            </Bloc3D>
          </div>
        </div>
      </main>
    </Cadre>
  );
}
