import { useState } from 'react';
import { chezToiDans, useChezToi } from '../../app/useChezToi';
import { INSECABLE } from '../../contenu/format';
import { arrondir } from '../../domaines/economie';
import { francs, nombre } from '../../domaines/outils';
import {
  CONTRATS,
  FOYERS,
  JOURS_DE_TRAVAIL,
  TRAJETS,
  habitudes,
  marmite,
  mois,
  moinsCher,
  paie,
  parCommune,
  preuveDeLaMarmite,
  preuveDeLaPaie,
  preuveDuMois,
  salairesQuIlFaut,
  type BasesDuMois,
  type Contrat,
  type Foyer,
  type Taille,
  type Trajet,
} from '../../domaines/smig';
import { Bloc3D } from '../../ui/Bloc3D';
import { Choix, Faits } from '../Culture/Faits';
import marche from '../Marche/Marche.module.css';
import { NotreCalcul } from '../NotreCalcul';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import prix from '../Prix/Prix.module.css';
import { lireNombre } from '../Quantite';
import styles from './Smig.module.css';

const TAILLES = [
  { id: 'studio', nom: 'Un studio' },
  { id: 'deux', nom: 'Deux pièces' },
  { id: 'trois', nom: 'Trois pièces' },
] as const satisfies readonly { id: Taille; nom: string }[];

const PERSONNES_MAX = 15;
const LOYER_MAX = 2_000_000;

/** « 6,5 » ou « 6.5 ». null tant que ce n'est pas un nombre. */
const lireQuantite = (texte: string, max: number) => (/^\d+([.,]\d+)?$/.test(texte.trim()) ? Math.min(Number(texte.trim().replace(',', '.')), max) : null);
const ecrire = (n: number) => String(n).replace('.', ',');
const auFranc = (n: number) => francs(Math.round(n));

interface ChampProps {
  nom: string;
  /** Lu à voix haute quand le nom affiché ne suffit pas seul. */
  entier?: string;
  unite?: string;
  valeur: string;
  changer: (valeur: string) => void;
}

const Champ = ({ nom, entier, unite, valeur, changer }: ChampProps) => (
  <label className={styles.champ}>
    <span>{nom}</span>
    <input type="text" inputMode="decimal" aria-label={entier} value={valeur} onChange={(e) => changer(e.target.value)} />
    {unite && <small>{unite}</small>}
  </label>
);

export function Smig(bases: BasesDuMois) {
  const { budget, logement } = bases;
  const { communes } = logement.loyers;
  const chezMoi = useChezToi();
  const [taille, setTaille] = useState<Taille>('studio');
  const [commune, setCommune] = useState((chezToiDans(chezMoi, communes) ?? moinsCher(communes, 'studio')).id);
  const [contrat, setContrat] = useState<Contrat>('prime');
  const [trajet, setTrajet] = useState<Trajet>('ticket');
  /** Ce qui a été écrit à la main ; le reste suit nos exemples. */
  const [saisies, setSaisies] = useState<Readonly<Record<string, string>>>({});
  const saisir = (cle: string) => (valeur: string) => setSaisies((s) => ({ ...s, [cle]: valeur }));
  /** Un champ vidé reprend l'exemple. */
  const oublier = (...cles: string[]) => setSaisies((s) => Object.fromEntries(Object.entries(s).filter(([k]) => !cles.includes(k))));

  const personnes = Math.max(1, lireNombre(saisies.personnes ?? '1', PERSONNES_MAX) ?? 1);
  const salaires = Math.min(personnes, Math.max(1, lireNombre(saisies.salaires ?? '1', PERSONNES_MAX) ?? 1));
  const lieu = communes.find((c) => c.id === commune)!;
  const [bas, haut] = lieu[taille];
  const exemple = { loyer: bas, ...habitudes(personnes) };
  const valeur = (cle: keyof typeof exemple, max: number) => lireQuantite(saisies[cle] ?? '', max) ?? exemple[cle];
  const montre = (cle: keyof typeof exemple) => saisies[cle] ?? ecrire(exemple[cle]);
  const quantites = Object.fromEntries(budget.aliments.liste.flatMap((a) => {
    const lue = lireQuantite(saisies[a.id] ?? '', 200);
    return lue === null ? [] : [[a.id, lue]];
  }));
  const foyer: Foyer = { personnes, salaires, contrat, trajet, loyer: valeur('loyer', LOYER_MAX), kwh: valeur('kwh', 2000), m3: valeur('m3', 200), gaz: valeur('gaz', 50), quantites };

  const { net, lignes, total, reste } = mois(bases, foyer);
  const fiche = paie(bases, foyer);
  const plats = marmite(bases, quantites);
  const parPersonne = plats.reduce((t, p) => t + p.cout, 0);
  const faut = reste < 0 ? salairesQuIlFaut(bases, foyer) : null;
  const sorties = lignes.map((l) => ({ nom: l.nom, part: l.cout })).toSorted((a, b) => b.part - a.part);

  return (
    <section id="smig" className={population.evolution}>
      <h2>Vivre avec le SMIG</h2>
      <div className={prix.caisses}>
        <Bloc3D id="mois" fond="#b23a14" encre="#ffffff" flex="1 1 100%" rang={0}>
          <h2>À la fin du mois, que reste-t-il{INSECABLE}?</h2>
          <div className={styles.deux}>
            <div className={styles.reglages}>
              <Choix
                nom="Choisis un foyer"
                options={FOYERS}
                choisi={salaires === 1 ? (FOYERS.find((f) => f.personnes === personnes && f.taille === taille)?.id ?? '') : ''}
                choisir={(id) => {
                  const pret = FOYERS.find((f) => f.id === id)!;
                  setTaille(pret.taille);
                  setSaisies((s) => ({ ...Object.fromEntries(budget.aliments.liste.flatMap((a) => (a.id in s ? [[a.id, s[a.id]!]] : []))), personnes: String(pret.personnes) }));
                }}
              />
              <div className={styles.champs}>
                <Champ nom="Personnes à la maison" valeur={saisies.personnes ?? '1'} changer={saisir('personnes')} />
                <Champ nom="Qui gagnent le SMIG" valeur={saisies.salaires ?? '1'} changer={saisir('salaires')} />
                <label className={styles.champ}>
                  <span>Commune</span>
                  <select
                    value={commune}
                    onChange={(e) => {
                      setCommune(e.target.value);
                      oublier('loyer');
                    }}
                  >
                    {communes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nom}
                      </option>
                    ))}
                  </select>
                </label>
                <label className={styles.champ}>
                  <span>Logement</span>
                  <select
                    value={taille}
                    onChange={(e) => {
                      setTaille(e.target.value as Taille);
                      oublier('loyer');
                    }}
                  >
                    {TAILLES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nom}
                      </option>
                    ))}
                  </select>
                </label>
                <Champ nom="Loyer" unite={`F, de ${nombre(bas)} à ${nombre(haut)}`} valeur={montre('loyer')} changer={saisir('loyer')} />
                <Champ nom="Courant" unite="kWh par mois" valeur={montre('kwh')} changer={saisir('kwh')} />
                <Champ nom="Eau" unite="m³ par mois" valeur={montre('m3')} changer={saisir('m3')} />
                <Champ nom="Gaz" unite="bouteilles de 6 kg" valeur={montre('gaz')} changer={saisir('gaz')} />
              </div>
              <h3>Le contrat</h3>
              <Choix nom="Choisis un contrat" options={CONTRATS} choisi={contrat} choisir={setContrat} />
              <h3>Pour aller au travail</h3>
              <Choix nom="Choisis un trajet" options={TRAJETS} choisi={trajet} choisir={setTrajet} />
            </div>
            <div className={styles.resultat} aria-live="polite">
              <p>{reste < 0 ? 'Il manque' : 'Il reste'}</p>
              <strong>{Math.round(reste) ? francs(arrondir(Math.abs(reste))) : `0${INSECABLE}F`}</strong>
              <p>
                {auFranc(net)} reçus, {francs(arrondir(total))} à payer.{' '}
                {reste >= 0
                  ? `Soit ${francs(arrondir(reste / 30))} par jour pour tout le reste.`
                  : faut === null
                    ? "Même vingt SMIG n'y suffiraient pas."
                    : `Il faudrait ${faut} SMIG pour ce foyer.`}
              </p>
              <Parts titre="Les dépenses du mois" lignes={sorties} max={Math.max(...sorties.map((l) => l.part), 1)} ecrire={(n) => (n ? francs(arrondir(n)) : `0${INSECABLE}F`)} />
              <p>Il faut encore payer la santé, le téléphone, l'école, les habits et l'aide à la famille.</p>
            </div>
          </div>
          <NotreCalcul p={preuveDuMois(bases)}>
            Le salaire, moins six dépenses. Le loyer est le plus bas trouvé, et les quantités sont des exemples{INSECABLE}: mets les tiens.
          </NotreCalcul>
        </Bloc3D>
      </div>
      <div className={prix.caisses}>
        <Bloc3D id="paie" fond="#2b1a2e" encre="#ffffff" flex="1 1 300px" rang={1}>
          <h2>Ce qui arrive vraiment</h2>
          <p className={marche.resume}>
            {salaires === 1 ? 'Un salaire' : `${salaires} salaires`} au SMIG, pour un mois
          </p>
          <Faits
            lignes={[
              ['SMIG', auFranc(fiche.brut)],
              [`Retraite, ${nombre(budget.paie.retraite, 1)}${INSECABLE}%`, fiche.retraite ? `− ${auFranc(fiche.retraite)}` : `0${INSECABLE}F`],
              ['Assurance maladie (CMU)', fiche.cmu ? `− ${auFranc(fiche.cmu)}` : `0${INSECABLE}F`],
              ['Impôt sur le salaire', `0${INSECABLE}F`],
              ['Prime de transport', fiche.prime ? `+ ${auFranc(fiche.prime)}` : `0${INSECABLE}F`],
              ['Reçu', <strong key="net" className={styles.net}>{auFranc(fiche.net)}</strong>],
            ]}
          />
          <p>{contrat === 'aucun' ? "Rien n'est retenu, mais rien ne couvre la maladie ni la vieillesse." : contrat === 'declare' ? "À Abidjan, la prime de transport s'ajoute normalement au SMIG." : "La prime est à part : elle s'ajoute au SMIG."}</p>
          <NotreCalcul p={preuveDeLaPaie(bases)}>
            {nombre(budget.paie.cmu)}{INSECABLE}F de CMU par personne couverte. Pas d'impôt jusqu'à {francs(budget.paie.sans_impot)}.
          </NotreCalcul>
        </Bloc3D>
        <Bloc3D id="marmite" fond="#f5b32a" encre="#2b1a2e" flex="1.25 1 380px" rang={2}>
          <h2>La marmite du mois</h2>
          <p className={marche.resume}>Pour une personne, cuisiné à la maison. Change les quantités.</p>
          <ul className={styles.plats}>
            {plats.map((a) => (
              <li key={a.id}>
                <Champ nom={a.nom} entier={`${a.nom}, en ${a.unite}`} unite={a.unite} valeur={saisies[a.id] ?? ecrire(a.quantite)} changer={saisir(a.id)} />
                <b>{a.cout ? francs(arrondir(a.cout)) : `0${INSECABLE}F`}</b>
              </li>
            ))}
          </ul>
          <p className={styles.somme} aria-live="polite">
            Par personne <b>{parPersonne ? francs(arrondir(parPersonne)) : `0${INSECABLE}F`}</b>
          </p>
          <NotreCalcul p={preuveDeLaMarmite(bases)}>
            La moyenne d'un habitant en {budget.aliments.annee}, aux prix d'Abidjan. Pain, huile et oignon{INSECABLE}: nos exemples.
          </NotreCalcul>
        </Bloc3D>
        <Bloc3D id="ou" fond="#1f57a4" encre="#ffffff" flex="1 1 300px" rang={3}>
          <h2>Et dans une autre commune{INSECABLE}?</h2>
          <p className={marche.resume}>Ce qui reste au même foyer, dans {TAILLES.find((t) => t.id === taille)!.nom.toLowerCase()}</p>
          <Faits
            lignes={parCommune(bases, foyer, taille).map((c) => [
              c.id === commune ? <b key={c.id}>{c.nom}</b> : c.nom,
              c.reste < 0 ? `− ${francs(arrondir(-c.reste))}` : francs(arrondir(c.reste)),
            ])}
          />
          <NotreCalcul p={preuveDuMois(bases)}>Seul le loyer change. Le trajet compte {JOURS_DE_TRAVAIL} jours de travail.</NotreCalcul>
        </Bloc3D>
      </div>
    </section>
  );
}
