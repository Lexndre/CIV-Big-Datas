import { use, useId, useState, type ReactNode } from 'react';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { PreuvePrix, PrixOfficiels } from '../../data/types';
import { francs, jour, nombre } from '../../domaines/outils';
import { factureEau, factureElectricite, mois, nomTranche, perime, seuil } from '../../domaines/prix';
import { Bloc3D } from '../../ui/Bloc3D';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import { ListeSources } from '../ListeSources';
import communs from '../pratique.module.css';
import { Preuve } from '../Preuve';
import { Quantite, lireNombre } from '../Quantite';
import { sourcesDesPrix } from '../sources';
import styles from './Prix.module.css';

let lecture: Promise<PrixOfficiels> | null = null;
const lire = () => (lecture ??= charger('prix-officiels'));

/** Abidjan est à l'heure universelle. */
const aujourdhui = () => new Date().toISOString().slice(0, 10);

const nomDuMois = (date: string) => mois(date).split(' ')[0]!;

const Periode = ({ p }: { p: PreuvePrix }) =>
  perime(p, aujourdhui()) ? (
    <p className={styles.perime}>
      Prix de {mois(p.debut)}. Ceux de {mois(aujourdhui())} ne sont pas encore relevés.
    </p>
  ) : (
    <p className={styles.periode}>{p.fin ? `En ${mois(p.debut)}` : `Depuis le ${jour(p.debut)}`}</p>
  );

const Resultat = ({ montant, duree, children }: { montant: number | null; duree: string; children?: ReactNode }) => (
  <div className={styles.resultat} aria-live="polite">
    {montant === null ? (
      <p>Écris ta consommation pour voir le prix.</p>
    ) : (
      <>
        <p>
          Environ <strong>{nombre(Math.round(montant))}{INSECABLE}F</strong> pour {duree}
        </p>
        {children}
      </>
    )}
  </div>
);

const MAX_KWH = 5000;
const MAX_M3 = 300;

function Electricite({ e }: { e: PrixOfficiels['electricite'] }) {
  const id = useId();
  const [choix, setChoix] = useState(e.compteurs[0]!.id);
  const [saisie, setSaisie] = useState('150');
  const [abidjan, setAbidjan] = useState(true);
  const c = e.compteurs.find((x) => x.id === choix)!;
  const kwh = lireNombre(saisie, MAX_KWH);
  const f = kwh === null ? null : factureElectricite(c, kwh, abidjan ? e.ordures.abidjan : e.ordures.ailleurs);
  return (
    <article id="electricite" className={styles.facture} aria-labelledby={`${id}-t`}>
      <h3 id={`${id}-t`}>Électricité</h3>
      <div className={styles.saisie}>
        <label>
          Ton compteur
          <select value={choix} onChange={(ev) => setChoix(ev.target.value)}>
            {e.compteurs.map((x) => (
              <option key={x.id} value={x.id}>
                {x.nom}
              </option>
            ))}
          </select>
        </label>
        <Quantite nom="Kilowattheures en 2 mois" valeur={saisie} max={MAX_KWH} changer={setSaisie} />
        <label className={styles.case}>
          <input type="checkbox" checked={abidjan} onChange={(ev) => setAbidjan(ev.target.checked)} />
          <span>J'habite à Abidjan</span>
        </label>
      </div>
      <Resultat montant={f && f.total} duree="2 mois">
        {f && (
          <p>
            Courant {nombre(Math.round(f.energie))}{INSECABLE}F, prime fixe {nombre(Math.round(f.prime))}{INSECABLE}F, taxes {nombre(Math.round(f.taxes))}{INSECABLE}F.
            {c.plafond !== null && kwh !== null && kwh > c.plafond && ` Attention${INSECABLE}: au-dessus de ${c.plafond}${INSECABLE}kWh en moyenne, tu passes au tarif général, plus cher.`}
          </p>
        )}
      </Resultat>
      <table>
        <caption>Prix du kilowattheure, taxes et redevances en plus</caption>
        <tbody>
          <tr>
            <th scope="row">
              Les {seuil(c)} premiers kWh
            </th>
            <td>{francs(c.premiere)}</td>
          </tr>
          <tr>
            <th scope="row">Au-delà</th>
            <td>{francs(c.ensuite)}</td>
          </tr>
          <tr>
            <th scope="row">Prime fixe{c.prime_par_kva && ', par kVA'}, tous les 2 mois</th>
            <td>{francs(c.prime)}</td>
          </tr>
        </tbody>
      </table>
      <Periode p={e} />
      <Preuve p={e} />
    </article>
  );
}

function Eau({ e }: { e: PrixOfficiels['eau'] }) {
  const id = useId();
  const [saisie, setSaisie] = useState('30');
  const m3 = lireNombre(saisie, MAX_M3);
  const f = m3 === null ? null : factureEau(e, m3);
  return (
    <article id="eau" className={styles.facture} aria-labelledby={`${id}-t`}>
      <h3 id={`${id}-t`}>Eau</h3>
      <div className={styles.saisie}>
        <Quantite nom="Mètres cubes en 3 mois" valeur={saisie} max={MAX_M3} changer={setSaisie} />
        <p>
          1 mètre cube, c'est 1{INSECABLE}000 litres. Tu paies au moins {e.minimum}{INSECABLE}m³, même si tu consommes moins.
        </p>
      </div>
      <Resultat montant={f && f.eau} duree="3 mois">
        {f && f.assainissement !== null && (
          <p>
            Et {nombre(Math.round(f.eau + f.assainissement))}{INSECABLE}F si ta facture compte aussi l'assainissement.
          </p>
        )}
      </Resultat>
      <table>
        <caption>Prix du mètre cube, taxes comprises</caption>
        <thead>
          <tr>
            <th scope="col">En 3 mois</th>
            <th scope="col">Eau seule</th>
            <th scope="col">Avec assainissement</th>
          </tr>
        </thead>
        <tbody>
          {e.tranches.map((t, i) => (
            <tr key={t.id}>
              <th scope="row">{nomTranche(e.tranches, i)}</th>
              <td>{francs(t.montant)}</td>
              <td>{francs(t.avec_assainissement)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Periode p={e} />
      <Preuve p={e} />
    </article>
  );
}

export default function Prix() {
  const prix = use(lire());
  useAncre();
  const { carburant, gaz, smig } = prix;
  const dates = carburant.produits[0]!.historique.map((h) => h.depuis);
  return (
    <Cadre pleinEcran>
      <title>{`Prix officiels · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Combien ça coûte{INSECABLE}?</h1>
            <p>Les prix fixés par l'État, dans tout le pays.</p>
          </div>
          <div className={styles.caisses}>
            <Bloc3D id="carburant" fond="#b8350f" encre="#ffffff" flex="1.35 1 330px" rang={0}>
              <h2>Carburant</h2>
              <Periode p={carburant} />
              <table className={styles.carburant}>
                <thead>
                  <tr>
                    <th scope="col">Le litre</th>
                    {dates.map((d, i) => (
                      <th key={d} scope="col">
                        {i === dates.length - 1 ? `Depuis ${nomDuMois(d)}` : nomDuMois(d)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {carburant.produits.map((p) => (
                    <tr key={p.id}>
                      <th scope="row">{p.nom}</th>
                      {p.historique.map((h) => (
                        <td key={h.depuis}>{francs(h.montant)}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <Preuve p={carburant} />
            </Bloc3D>
            <Bloc3D id="gaz" fond="#1f57a4" encre="#ffffff" flex="1.1 1 280px" rang={1}>
              <h2>Gaz butane</h2>
              <Periode p={gaz} />
              <table className={styles.gaz}>
                <thead>
                  <tr>
                    <th scope="col">Bouteille</th>
                    <th scope="col">Recharge</th>
                    <th scope="col">Le kilo</th>
                  </tr>
                </thead>
                <tbody>
                  {gaz.bouteilles.map((b) => (
                    <tr key={b.id}>
                      <th scope="row">{nombre(b.kilos, 1)}{INSECABLE}kg</th>
                      <td>{francs(b.montant)}</td>
                      <td>{francs(Math.round(b.montant / b.kilos))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Preuve p={gaz} />
            </Bloc3D>
            <Bloc3D id="smig" fond="#0f7a4c" encre="#ffffff" flex="1 1 250px" rang={2}>
              <h2>SMIG</h2>
              <Periode p={smig} />
              <p className={styles.salaire}>
                <strong>{francs(smig.montant)}</strong> par mois
              </p>
              <p>
                C'est le salaire minimum. Avant, il était de {francs(smig.avant)}. Dans certains métiers, une convention collective donne plus.
              </p>
              <Preuve p={smig} />
            </Bloc3D>
          </div>
        </div>

        <div className={communs.fond}>
          <section className={communs.section}>
            <h2>Calcule ta facture</h2>
            <div className={styles.factures}>
              <Electricite e={prix.electricite} />
              <Eau e={prix.eau} />
            </div>
          </section>

          <section id="methode" className={communs.section}>
            <h2>Méthode et sources</h2>
            <div className={communs.explications}>
              <p>
                <b>Carburant et gaz</b>{INSECABLE}: l'État publie de nouveaux prix maximum chaque mois. Nous les relevons dans deux médias qui citent la Direction générale des hydrocarbures. Une fois le mois passé, la page le signale.
              </p>
              <p>
                <b>SMIG</b>{INSECABLE}: il vient du décret de décembre 2022. Le minimum des travailleurs agricoles, le SMAG, est à part{INSECABLE}: nous n'avons trouvé aucun montant sûr.
              </p>
              <p>
                <b>Électricité</b>{INSECABLE}: la grille est celle de la CIE pour les compteurs payés après usage. Elle dépasse de 10{INSECABLE}% celle du régulateur de 2019, ce qui correspond à la hausse de janvier 2024. Pour les compteurs prépayés, nous n'avons pas de grille à jour.
              </p>
              <p>
                <b>Eau</b>{INSECABLE}: le décret de 2004 s'applique encore, d'après la SODECI en décembre 2026. Les prix avec assainissement viennent d'une facture expliquée en 2018. Le gouvernement prévoit de réviser ce tarif en 2027.
              </p>
              <p>
                <b>Les factures calculées sont des estimations.</b> Notre calcul retrouve les exemples publiés par le régulateur, à environ 20 francs près. Mais les arrondis et tes dates de relevé peuvent changer le total.
              </p>
              <p>
                <b>Un vendeur te demande plus{INSECABLE}?</b> Pour le carburant et le gaz, ces prix sont des maximums. Nous ne les avons pas vérifiés sur place. Projet indépendant, sans lien avec les services cités.
              </p>
            </div>
            <ListeSources sources={sourcesDesPrix(prix)} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
