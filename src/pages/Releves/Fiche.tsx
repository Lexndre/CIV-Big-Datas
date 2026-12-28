import { use, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { FicheDeReleve, Releves } from '../../data/types';
import { avancement, enFichier, enReleve, relire, verifier, type Erreurs, type Releve, type Saisie } from '../../domaines/fiche';
import { francs, grouper, jour, nombre } from '../../domaines/outils';
import { Bloc3D } from '../../ui/Bloc3D';
import { telecharger } from '../../ui/telecharger';
import { Entete } from '../Accueil/Entete';
import prix from '../Prix/Prix.module.css';
import communs from '../pratique.module.css';
import styles from './Fiche.module.css';
import { garderLaPage } from './horsReseau';

let lecture: Promise<{ fiche: FicheDeReleve; regles: Releves['regles'] }> | null = null;
const lire = () => (lecture ??= Promise.all([charger('fiche'), charger('releves')]).then(([fiche, { regles }]) => ({ fiche, regles })));

const CLE = 'releves';
const TYPE = 'text/csv;charset=utf-8';
/** Abidjan est à l'heure universelle. */
const aujourdhui = () => new Date().toISOString().slice(0, 10);

function gardes(): Releve[] {
  try {
    return relire(localStorage.getItem(CLE));
  } catch {
    return [];
  }
}

/** Faux si le téléphone refuse : navigation privée, ou plus de place. */
function garder(liste: readonly Releve[]): boolean {
  try {
    localStorage.setItem(CLE, JSON.stringify(liste));
    return true;
  } catch {
    return false;
  }
}

interface CaseProps {
  nom: string;
  aide?: ReactNode;
  erreur?: string;
  large?: boolean;
  children: (attributs: { id: string; 'aria-invalid': boolean; 'aria-describedby': string }) => ReactNode;
}

function Case({ nom, aide, erreur, large, children }: CaseProps) {
  const id = useId();
  return (
    <div className={large ? `${styles.case} ${styles.large}` : styles.case}>
      <label htmlFor={id}>{nom}</label>
      {children({ id, 'aria-invalid': Boolean(erreur), 'aria-describedby': `${id}-aide` })}
      <small id={`${id}-aide`} className={erreur ? styles.erreur : undefined}>
        {erreur ?? aide}
      </small>
    </div>
  );
}

const CONSEILS = [
  ['Prépare-la chez toi', "Avec du réseau, ajoute cette page à l'écran d'accueil, puis ouvre-la une fois depuis l'icône."],
  ['Un vendeur, un prix', 'Pour le vendeur suivant, change de table ou de boutique.'],
  ['Le prix payé', 'Après discussion, pas le premier prix annoncé.'],
  ['La même chose partout', `Lis la ligne sous le produit${INSECABLE}: même taille, même portion.`],
  ['Demande la permission', "Dis pourquoi tu demandes. S'il refuse, remercie et passe au suivant."],
  ['Envoie le soir même', 'Un téléphone se perd, et certains effacent ce qui dort une semaine.'],
] as const;

export default function Fiche() {
  const { fiche, regles } = use(lire());
  const [releves, setReleves] = useState(gardes);
  const dernier = releves.at(-1);
  const [saisie, setSaisie] = useState<Saisie>(() => ({ produit: dernier?.produit ?? '', prix: '', quantite: '1', commune: dernier?.commune ?? '', endroit: dernier?.endroit ?? '', vendeur: dernier?.vendeur ?? '', date: aujourdhui() }));
  const [erreurs, setErreurs] = useState<Erreurs>({});
  const [message, setMessage] = useState('');
  const [supprime, setSupprime] = useState<{ releve: Releve; place: number } | null>(null);
  const [effacer, setEffacer] = useState(false);
  const [prete, setPrete] = useState(false);
  const formulaire = useRef<HTMLFormElement>(null);

  useEffect(() => {
    let la = true;
    void garderLaPage().then((oui) => la && setPrete(oui));
    return () => {
      la = false;
    };
  }, []);

  const produit = fiche.produits.find((p) => p.id === saisie.produit);
  const marches = fiche.communes.find((c) => c.nom === saisie.commune)?.marches ?? [];
  const avance = avancement(releves, fiche, regles);
  const changer = (champ: keyof Saisie) => (e: { target: { value: string } }) => {
    setSaisie({ ...saisie, [champ]: e.target.value, ...(champ === 'produit' && { prix: '', quantite: '1' }), ...(champ === 'commune' && { endroit: '' }) });
    setErreurs({ ...erreurs, [champ]: undefined });
  };
  const ranger = (liste: Releve[], dit: string) => {
    const garde = garder(liste);
    setReleves(liste);
    setEffacer(false);
    setMessage(garde ? dit : 'Ton téléphone refuse de garder ce relevé. Envoie-le avant de fermer la page.');
  };

  const enregistrer = (e: FormEvent) => {
    e.preventDefault();
    const soucis = verifier(saisie, fiche, aujourdhui());
    setErreurs(soucis);
    const premier = Object.keys(soucis)[0];
    if (premier) {
      setMessage('');
      formulaire.current?.querySelector<HTMLElement>(`[name="${premier}"]`)?.focus();
      return;
    }
    // Relu d'abord : la fiche peut être ouverte deux fois.
    const avant = gardes();
    const base = avant.length ? avant : releves;
    const releve = enReleve(saisie, `${Date.now()}-${base.length}`);
    const liste = [...base, releve];
    const ici = avancement(liste, fiche, regles).find((a) => a.cle === `${releve.produit}/${releve.commune}`)!;
    ranger(liste, `Gardé${INSECABLE}: ${ici.produit.nom}, ${francs(releve.prix)}. ${ici.suite}.`);
    setSupprime(null);
    setSaisie({ ...saisie, prix: '' });
    formulaire.current?.querySelector<HTMLElement>('[name="prix"]')?.focus();
  };

  const enlever = (releve: Releve) => {
    setSupprime({ releve, place: releves.indexOf(releve) });
    ranger(releves.filter((r) => r !== releve), 'Relevé supprimé.');
  };
  const annuler = () => {
    if (supprime) ranger(releves.toSpliced(supprime.place, 0, supprime.releve), 'Le relevé est revenu.');
    setSupprime(null);
  };

  const nomDuFichier = `releves-${aujourdhui()}.csv`;
  const envoyer = async () => {
    const contenu = enFichier(releves, fiche);
    const fichier = new File([contenu], nomDuFichier, { type: 'text/csv' });
    if (!navigator.canShare?.({ files: [fichier] })) return telecharger(nomDuFichier, contenu, TYPE);
    // Un refus n'est pas une erreur : la personne a fermé la fenêtre.
    await navigator.share({ files: [fichier], title: 'Mes relevés' }).catch(() => undefined);
  };

  return (
    <Cadre pleinEcran>
      <title>{`Relever un prix · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Relever un prix</h1>
            <p role="status" className={prete ? styles.prete : undefined}>
              {prete ? 'Prête pour le marché, même sans réseau' : 'Garde cette page ouverte au marché'}
            </p>
          </div>
          <div className={prix.caisses}>
            <Bloc3D id="fiche" fond="#f5b32a" encre="#2b1a2e" flex="1.2 1 440px" rang={0}>
              <form ref={formulaire} className={styles.fiche} onSubmit={enregistrer} noValidate>
                <Case nom={`Quoi${INSECABLE}?`} large erreur={erreurs.produit} aide={produit?.precision ?? 'Choisis dans la liste.'}>
                  {(a) => (
                    <select {...a} name="produit" value={saisie.produit} onChange={changer('produit')}>
                      <option value="">Choisis</option>
                      {[...grouper(fiche.produits, (p) => p.famille)].map(([famille, liste]) => (
                        <optgroup key={famille} label={famille}>
                          {liste.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.nom}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  )}
                </Case>
                <Case nom={`Quel prix${INSECABLE}?`} erreur={erreurs.prix} aide="En francs">
                  {(a) => <input {...a} name="prix" className={styles.montant} inputMode="numeric" autoComplete="off" value={saisie.prix} onChange={changer('prix')} />}
                </Case>
                <Case nom={produit ? `Combien de ${pluriel(produit.unite)}${INSECABLE}?` : `Quelle quantité${INSECABLE}?`} erreur={erreurs.quantite} aide={produit ? `1 = un${FEMININS.has(produit.unite) ? 'e' : ''} ${produit.unite}` : '1, le plus souvent'}>
                  {(a) => <input {...a} name="quantite" className={styles.montant} inputMode="decimal" autoComplete="off" value={saisie.quantite} onChange={changer('quantite')} />}
                </Case>
                <Case nom={`Où${INSECABLE}?`} erreur={erreurs.commune} aide="La commune ou la ville">
                  {(a) => (
                    <select {...a} name="commune" value={saisie.commune} onChange={changer('commune')}>
                      <option value="">Choisis</option>
                      <optgroup label="District d'Abidjan">
                        {fiche.communes.map((c) => (
                          <option key={c.nom}>{c.nom}</option>
                        ))}
                      </optgroup>
                      <optgroup label="Autres villes">
                        {fiche.villes.map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </optgroup>
                    </select>
                  )}
                </Case>
                <Case nom={`À quel endroit${INSECABLE}?`} erreur={erreurs.endroit} aide="Le marché, le carrefour ou le quartier. Aucun nom de personne.">
                  {(a) => (
                    <>
                      <input {...a} name="endroit" list={`${a.id}-marches`} autoComplete="off" maxLength={80} value={saisie.endroit} onChange={changer('endroit')} />
                      <datalist id={`${a.id}-marches`}>
                        {marches.map((m) => (
                          <option key={m} value={m} />
                        ))}
                      </datalist>
                    </>
                  )}
                </Case>
                <Case nom={`Chez qui${INSECABLE}?`} erreur={erreurs.vendeur} aide="La sorte de vendeur, jamais son nom">
                  {(a) => (
                    <select {...a} name="vendeur" value={saisie.vendeur} onChange={changer('vendeur')}>
                      <option value="">Choisis</option>
                      {fiche.vendeurs.map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  )}
                </Case>
                <Case nom={`Quand${INSECABLE}?`} erreur={erreurs.date} aide="Le jour où tu as vu le prix">
                  {(a) => <input {...a} name="date" type="date" max={aujourdhui()} value={saisie.date} onChange={changer('date')} />}
                </Case>
                <button type="submit" className={styles.garder}>
                  Garder ce prix
                </button>
              </form>
              <div className={styles.message} role="status">
                {message && <p>{message}</p>}
                {supprime && (
                  <button type="button" onClick={annuler}>
                    Annuler
                  </button>
                )}
              </div>
            </Bloc3D>
            <Bloc3D id="mes-releves" fond="#2b1a2e" encre="#ffffff" flex="1 1 380px" rang={1}>
              <h2>{releves.length ? `${nombre(releves.length)} relevé${releves.length > 1 ? 's' : ''} dans ton téléphone` : 'Tes relevés'}</h2>
              {releves.length === 0 ? (
                <ol className={styles.etapes}>
                  <li>
                    <b>1</b> Choisis un produit et note le prix chez un premier vendeur.
                  </li>
                  <li>
                    <b>2</b> Continue jusqu'à {regles.prix.vendeurs} vendeurs, dans {regles.prix.endroits} endroits au moins. Tu verras ici où tu en es.
                  </li>
                  <li>
                    <b>3</b> Le soir, envoie tout en une fois, par WhatsApp ou par mail.
                  </li>
                </ol>
              ) : (
                <>
                  <ol className={styles.avance}>
                    {avance.map((a) => (
                      <li key={a.cle}>
                        <span>
                          {a.produit.nom}, {a.commune}
                        </span>
                        <i aria-hidden="true">
                          {Array.from({ length: Math.max(regles.prix.vendeurs, a.combien) }, (_, i) => (
                            <i key={i} className={i < a.combien ? styles.pris : undefined} />
                          )).slice(0, 12)}
                        </i>
                        <b className={a.fini ? styles.fini : undefined}>{a.suite}</b>
                      </li>
                    ))}
                  </ol>
                  <details className={styles.tous}>
                    <summary>Voir et corriger</summary>
                    <ul>
                      {releves.toReversed().map((r) => {
                        const p = fiche.produits.find((x) => x.id === r.produit);
                        return (
                          <li key={r.id}>
                            <span>
                              <b>
                                {p?.nom ?? r.produit}, {francs(r.prix)}
                              </b>
                              {r.quantite !== 1 && ` pour ${nombre(r.quantite, 2)} ${pluriel(p?.unite ?? '')}`}
                              <small>
                                {r.endroit}, {r.commune}, le {jour(r.date)}
                              </small>
                            </span>
                            <button type="button" onClick={() => enlever(r)} aria-label={`Supprimer ${p?.nom ?? r.produit}, ${francs(r.prix)}, ${r.endroit}`}>
                              Supprimer
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                  <div className={styles.actions}>
                    <button type="button" className={styles.principal} onClick={() => void envoyer()}>
                      Envoyer mes relevés
                    </button>
                    <button type="button" onClick={() => telecharger(nomDuFichier, enFichier(releves, fiche), TYPE)}>
                      Télécharger
                    </button>
                    {effacer ? (
                      <button type="button" className={styles.danger} onClick={() => ranger([], 'Tout est effacé.')}>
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
              <p className={styles.prive}>Rien ne part vers le site. Tes relevés restent dans ce téléphone jusqu'à ce que tu les envoies toi-même, à la personne de ton choix.</p>
            </Bloc3D>
          </div>
          <div className={prix.caisses}>
            <Bloc3D id="conseils" fond="#0f7a4c" encre="#ffffff" flex="1 1 100%" rang={2}>
              <h2>Avant de partir</h2>
              <ol className={styles.conseils}>
                {CONSEILS.map(([nom, texte]) => (
                  <li key={nom}>
                    <b>{nom}</b>
                    {texte}
                  </li>
                ))}
              </ol>
              <p>
                <Link to="/releves" className={styles.lien}>
                  Voir toutes nos règles
                </Link>
              </p>
            </Bloc3D>
          </div>
        </div>
      </main>
    </Cadre>
  );
}

const FEMININS = new Set(['portion', 'couche', 'coupe', 'coiffure']);
const pluriel = (unite: string) => (unite.endsWith('eau') ? `${unite}x` : `${unite}s`);
