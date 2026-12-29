import { use, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { APied, Coupee, NosCoupures, Releves } from '../../data/types';
import { jour, nombre } from '../../domaines/outils';
import { COUPEES, bilanDuCarnet, fichierDuCarnet, nouveauCarnet, relireCarnet, verifierCoupure, type Carnet, type Coupure, type Mesure, type SaisieCoupure } from '../../domaines/quartier';
import { CHEMIN_COUPURES } from '../../domaines/registre';
import { duree, minutes } from '../../domaines/trajets';
import { Bloc3D } from '../../ui/Bloc3D';
import { Entete } from '../Accueil/Entete';
import { Choix } from '../Culture/Faits';
import prix from '../Prix/Prix.module.css';
import communs from '../pratique.module.css';
import { Case } from './Case';
import styles from './Coupures.module.css';
import fiches from './Fiche.module.css';
import { usePageGardee } from './horsReseau';
import { aujourdhui, enregistrerFichier, envoyer, garder, lireGardes } from './telephone';

let lecture: Promise<{ aPied: APied; nos: NosCoupures; regles: Releves['regles'] }> | null = null;
const lire = () => (lecture ??= Promise.all([charger('a-pied'), charger('nos-coupures'), charger('releves')]).then(([aPied, nos, { regles }]) => ({ aPied, nos, regles })));

const CLE = 'coupures';
/** Un seul carnet par téléphone, gardé dans une liste comme les autres fiches. */
const carnetGarde = (): Carnet => lireGardes(CLE, (t) => [relireCarnet(t && JSON.stringify((JSON.parse(t) as unknown[])[0]))])[0] ?? nouveauCarnet(Math.random().toString(36).slice(2), aujourdhui());
const heureDe = (t: number) => new Date(t).toISOString().slice(11, 16);

/** Un fichier de notre site, d'un million d'octets qui ne se compressent pas. */
const MESURE = '/mesure.bin';
async function mesurer(): Promise<number> {
  // La première demande ouvre la connexion : elle ne compte pas.
  await fetch(MESURE, { method: 'HEAD', cache: 'no-store' });
  const debut = performance.now();
  const reponse = await fetch(MESURE, { cache: 'no-store' });
  if (!reponse.ok) throw new Error('pas de fichier');
  const { byteLength } = await reponse.arrayBuffer();
  return Math.round((byteLength * 8) / 1000 / (performance.now() - debut) * 10) / 10;
}

const CONSEILS = [
  ['Note tous les jours', "Un mois sans coupure, c'est aussi une réponse. Garde ton carnet ouvert le plus longtemps possible."],
  ['Tout le quartier ou chez toi', "Regarde chez le voisin. Si toi seul n'as plus rien, c'est ton compteur, pas une coupure."],
  ["L'eau faible n'est pas coupée", 'Note seulement quand le robinet ne donne plus rien.'],
  ['Le nom du quartier suffit', "Jamais ta rue, ta porte ni le numéro de ton compteur."],
  ['Envoie une fois par semaine', 'Un téléphone se perd, et certains effacent ce qui dort longtemps.'],
] as const;

const VIDE: SaisieCoupure = { quoi: '', date: '', debut: '', fin: '' };

export default function Coupures() {
  const { aPied, nos, regles } = use(lire());
  const [carnet, setCarnet] = useState(carnetGarde);
  const [message, setMessage] = useState('');
  const [saisie, setSaisie] = useState<SaisieCoupure>(() => ({ ...VIDE, date: aujourdhui() }));
  const [erreurs, setErreurs] = useState<Partial<Record<keyof SaisieCoupure, string>>>({});
  const [reseau, setReseau] = useState(() => carnet.mesures.at(-1)?.reseau ?? '');
  const [mesure, setMesure] = useState(false);
  const [effacer, setEffacer] = useState(false);
  const [maintenant, setMaintenant] = useState(Date.now);
  const prete = usePageGardee(CHEMIN_COUPURES);
  const actif = Object.keys(carnet.encours).length > 0;
  useEffect(() => {
    if (!actif) return;
    const tic = setInterval(() => setMaintenant(Date.now()), 10_000);
    return () => clearInterval(tic);
  }, [actif]);

  const communes = aPied.communes.map((c) => c.nom);
  const quartiers = [...new Set(aPied.quartiers.filter((q) => q.commune === carnet.commune).map((q) => q.nom))];
  const place = Boolean(carnet.commune && carnet.quartier);
  const ranger = (c: Carnet, dit: string) => {
    const garde = garder(CLE, [c]);
    setCarnet(c);
    setEffacer(false);
    setMessage(garde ? dit : 'Ton téléphone refuse de garder ton carnet. Envoie-le avant de fermer la page.');
  };
  const toucher = (quoi: (typeof COUPEES)[number]) => {
    const t = Date.now();
    setMaintenant(t);
    const debut = carnet.encours[quoi.id];
    if (debut === undefined) return ranger({ ...carnet, encours: { ...carnet.encours, [quoi.id]: t } }, `Noté${INSECABLE}: ${quoi.parti.toLowerCase()} à ${heureDe(t)}.`);
    const { [quoi.id]: _, ...encours } = carnet.encours;
    const longueur = Math.max(1, minutes(debut, t));
    const coupure: Coupure = { id: String(t), quoi: quoi.id, date: new Date(debut).toISOString().slice(0, 10), heure: heureDe(debut), minutes: longueur };
    ranger({ ...carnet, encours, coupures: [...carnet.coupures, coupure] }, `Noté${INSECABLE}: ${duree(longueur)} sans ${quoi.id === 'eau' ? 'eau' : 'courant'}.`);
  };
  const annuler = (quoi: Coupee) => {
    const { [quoi]: _, ...encours } = carnet.encours;
    ranger({ ...carnet, encours }, 'Annulé.');
  };
  const ajouter = (e: FormEvent) => {
    e.preventDefault();
    const r = verifierCoupure(saisie, aujourdhui());
    if ('erreurs' in r) {
      setErreurs(r.erreurs);
      setMessage('');
      return;
    }
    setErreurs({});
    const depuis = r.coupure.date < carnet.depuis ? r.coupure.date : carnet.depuis;
    ranger({ ...carnet, depuis, coupures: [...carnet.coupures, { ...r.coupure, id: String(Date.now()) }] }, `Noté${INSECABLE}: ${duree(r.coupure.minutes)}, le ${jour(r.coupure.date)}.`);
    setSaisie({ ...saisie, debut: '', fin: '' });
  };
  const tester = async () => {
    setMesure(true);
    setMessage('');
    try {
      const mbps = await mesurer();
      const t = Date.now();
      const m: Mesure = { id: String(t), reseau, date: aujourdhui(), heure: heureDe(t), mbps };
      ranger({ ...carnet, mesures: [...carnet.mesures, m] }, `Mesuré${INSECABLE}: ${nombre(mbps, 1)}${INSECABLE}Mb/s avec ${reseau}.`);
    } catch {
      setMessage("La mesure n'a pas marché. Vérifie que tu as du réseau, puis recommence.");
    }
    setMesure(false);
  };
  const changer = (champ: keyof SaisieCoupure) => (e: { target: { value: string } }) => {
    setSaisie({ ...saisie, [champ]: e.target.value });
    setErreurs({ ...erreurs, [champ]: undefined });
  };

  const bilan = bilanDuCarnet(carnet.coupures, carnet.depuis, aujourdhui());
  const fichier = `coupures-${aujourdhui()}.csv`;
  const contenu = () => fichierDuCarnet(carnet, aujourdhui());
  const tout = [...carnet.coupures.map((c) => ({ ...c, sorte: 'coupures' as const, dit: `${COUPEES.find((x) => x.id === c.quoi)?.nom}, ${duree(c.minutes)}` })), ...carnet.mesures.map((m) => ({ ...m, sorte: 'mesures' as const, dit: `${m.reseau}, ${nombre(m.mbps, 1)}${INSECABLE}Mb/s` }))].toSorted((a, b) => `${b.date}${b.heure}`.localeCompare(`${a.date}${a.heure}`));

  return (
    <Cadre pleinEcran>
      <title>{`Ton carnet des coupures · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Ton carnet des coupures</h1>
            <p role="status" className={prete ? fiches.prete : undefined}>
              {prete ? 'Prêt, même sans réseau' : "Garde cette page ouverte s'il n'y a pas de réseau"}
            </p>
          </div>
          <div className={prix.caisses}>
            <Bloc3D id="carnet" fond="#f5b32a" encre="#2b1a2e" flex="1.2 1 440px" rang={0}>
              <div className={fiches.fiche}>
                <Case nom="Ta commune" aide="Dans le district d'Abidjan">
                  {(a) => (
                    <select {...a} value={carnet.commune} onChange={(e) => ranger({ ...carnet, commune: e.target.value, quartier: '' }, '')}>
                      <option value="">Choisis</option>
                      {communes.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  )}
                </Case>
                <Case nom="Ton quartier" aide="Le plus proche de chez toi">
                  {(a) => (
                    <select {...a} disabled={!carnet.commune} value={carnet.quartier} onChange={(e) => ranger({ ...carnet, quartier: e.target.value }, '')}>
                      <option value="">Choisis</option>
                      {quartiers.map((q) => (
                        <option key={q}>{q}</option>
                      ))}
                    </select>
                  )}
                </Case>
              </div>
              {COUPEES.map((quoi) => {
                const debut = carnet.encours[quoi.id];
                return (
                  <div key={quoi.id} className={styles.touche}>
                    <p>
                      <strong>{debut === undefined ? quoi.nom : duree(minutes(debut, maintenant))}</strong>
                      {debut === undefined ? 'Touche dès que ça coupe.' : `sans ${quoi.id}, depuis ${heureDe(debut)}`}
                    </p>
                    {debut !== undefined && (
                      <button type="button" className={styles.petit} onClick={() => annuler(quoi.id)}>
                        Annuler
                      </button>
                    )}
                    <button type="button" disabled={!place} onClick={() => toucher(quoi)}>
                      {debut === undefined ? quoi.parti : quoi.revenu}
                    </button>
                  </div>
                );
              })}
              <div className={fiches.message} role="status">
                <p>{message || (place ? '' : "Choisis d'abord ta commune et ton quartier.")}</p>
              </div>
              <details className={styles.apres}>
                <summary>Tu as oublié de toucher{INSECABLE}? Écris-la ici</summary>
                <form className={fiches.fiche} onSubmit={ajouter} noValidate>
                  <Case nom={`Quoi${INSECABLE}?`} erreur={erreurs.quoi}>
                    {(a) => (
                      <select {...a} value={saisie.quoi} onChange={changer('quoi')}>
                        <option value="">Choisis</option>
                        {COUPEES.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nom}
                          </option>
                        ))}
                      </select>
                    )}
                  </Case>
                  <Case nom={`Quel jour${INSECABLE}?`} erreur={erreurs.date}>
                    {(a) => <input {...a} type="date" max={aujourdhui()} value={saisie.date} onChange={changer('date')} />}
                  </Case>
                  <Case nom="Parti à" erreur={erreurs.debut}>
                    {(a) => <input {...a} type="time" value={saisie.debut} onChange={changer('debut')} />}
                  </Case>
                  <Case nom="Revenu à" erreur={erreurs.fin} aide="Après minuit, ça marche aussi">
                    {(a) => <input {...a} type="time" value={saisie.fin} onChange={changer('fin')} />}
                  </Case>
                  <button type="submit" className={fiches.garder} disabled={!place}>
                    Garder cette coupure
                  </button>
                </form>
              </details>
            </Bloc3D>
            <Bloc3D id="mon-mois" fond="#2b1a2e" encre="#ffffff" flex="1 1 380px" rang={1}>
              <h2>
                {bilan.jours} jour{bilan.jours > 1 && 's'} de carnet
              </h2>
              <p>
                Il en faut {regles.coupures.jours} pour compter dans ta commune. Depuis le {jour(carnet.depuis)}.
              </p>
              <span className={styles.jauge} aria-hidden="true">
                <i style={{ width: `${Math.min(100, (bilan.jours / regles.coupures.jours) * 100)}%` }} />
              </span>
              <dl className={styles.bilan}>
                {COUPEES.map(({ id, nom }) => {
                  const { fois, minutes: total, longue } = bilan.par[id];
                  return (
                    <div key={id}>
                      <dt>{nom}</dt>
                      <dd>{fois ? duree(total) : 'Rien noté'}</dd>
                      {fois > 0 && (
                        <dd>
                          en {fois} fois, la plus longue {duree(longue)}
                        </dd>
                      )}
                    </div>
                  );
                })}
              </dl>
              {tout.length > 0 && (
                <details className={fiches.tous}>
                  <summary>Voir et corriger</summary>
                  <ul>
                    {tout.map((x) => (
                      <li key={`${x.sorte}-${x.id}`}>
                        <span>
                          <b>{x.dit}</b>
                          <small>
                            Le {jour(x.date)} à {x.heure}
                          </small>
                        </span>
                        <button type="button" aria-label={`Supprimer ${x.dit}, le ${jour(x.date)} à ${x.heure}`} onClick={() => ranger({ ...carnet, coupures: carnet.coupures.filter((c) => x.sorte !== 'coupures' || c.id !== x.id), mesures: carnet.mesures.filter((m) => x.sorte !== 'mesures' || m.id !== x.id) }, 'Supprimé.')}>
                          Supprimer
                        </button>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              <div className={fiches.actions}>
                <button type="button" className={fiches.principal} disabled={!place} onClick={() => void envoyer(fichier, contenu(), 'Mon carnet des coupures')}>
                  Envoyer mon carnet
                </button>
                <button type="button" disabled={!place} onClick={() => enregistrerFichier(fichier, contenu())}>
                  Télécharger
                </button>
                {effacer ? (
                  <button type="button" className={fiches.danger} onClick={() => ranger(nouveauCarnet(Math.random().toString(36).slice(2), aujourdhui()), 'Carnet neuf.')}>
                    Oui, tout effacer
                  </button>
                ) : (
                  <button type="button" onClick={() => setEffacer(true)}>
                    Tout effacer
                  </button>
                )}
              </div>
              <p className={communs.preuve}>Rien ne part vers le site. Ton carnet reste dans ce téléphone jusqu'à ce que tu l'envoies toi-même. L'heure exacte ne sera jamais publiée.</p>
            </Bloc3D>
          </div>
          <div className={prix.caisses}>
            <Bloc3D id="vitesse" fond="#1b6f80" encre="#ffffff" flex="1.1 1 420px" rang={2}>
              <h2>Ta vitesse d'internet</h2>
              <p>Tu es sur quel réseau en ce moment{INSECABLE}?</p>
              <Choix nom="Réseau" options={nos.reseaux.map((r) => ({ id: r, nom: r }))} choisi={reseau} choisir={setReseau} />
              <button type="button" className={styles.mesurer} disabled={!place || !reseau || mesure} onClick={() => void tester()}>
                {mesure ? 'Je mesure…' : 'Mesurer'}
              </button>
              <p className={styles.dernier} aria-live="polite">
                {carnet.mesures.length ? `Dernière mesure${INSECABLE}: ${nombre(carnet.mesures.at(-1)!.mbps, 1)}${INSECABLE}Mb/s, ${carnet.mesures.at(-1)!.reseau}.` : `Une mesure utilise 1${INSECABLE}Mo de ton forfait.`}
              </p>
              <p>Refais-la le matin, à midi et le soir. Près d'une fenêtre et au fond de la maison, ça change aussi.</p>
            </Bloc3D>
            <Bloc3D id="conseils" fond="#0f7a4c" encre="#ffffff" flex="1.4 1 420px" rang={3}>
              <h2>Pour un bon carnet</h2>
              <ol className={fiches.conseils}>
                {CONSEILS.map(([nom, t]) => (
                  <li key={nom}>
                    <b>{nom}</b>
                    {t}
                  </li>
                ))}
              </ol>
              <p>
                <Link to="/quartier#notre-carnet" className={fiches.lien}>
                  Voir où en sont les communes
                </Link>
              </p>
            </Bloc3D>
          </div>
        </div>
      </main>
    </Cadre>
  );
}
