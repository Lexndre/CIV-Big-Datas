import { useId, useState, type ReactNode } from 'react';
import { INSECABLE } from '../../contenu/format';
import type { PrixOfficiels } from '../../data/types';
import { francs, nombre } from '../../domaines/outils';
import { factureEau, factureElectricite, nomTranche, seuil } from '../../domaines/prix';
import { Preuve } from '../Preuve';
import { lireNombre, Quantite } from '../Quantite';
import { Periode } from './Periode';
import styles from './Prix.module.css';

const MAX_KWH = 5000;

const MAX_M3 = 300;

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

function Electricite({ e }: { e: PrixOfficiels['electricite'] }) {
  const id = useId();
  const [choix, setChoix] = useState(e.compteurs[0]!.id);
  const [saisie, setSaisie] = useState('150');
  const [abidjan, setAbidjan] = useState(true);
  const c = e.compteurs.find((x) => x.id === choix)!;
  const kwh = lireNombre(saisie, MAX_KWH);
  const f = kwh === null ? null : factureElectricite(c, kwh, abidjan ? e.ordures.abidjan : e.ordures.ailleurs);
  return (
    <article id="facture-courant" className={styles.facture} aria-labelledby={`${id}-t`}>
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
    <article id="facture-eau" className={styles.facture} aria-labelledby={`${id}-t`}>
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

/** Ce que tu vas payer, au tarif de l'État. */
export const Factures = ({ prix }: { prix: PrixOfficiels }) => (
  <div className={styles.factures}>
    <Electricite e={prix.electricite} />
    <Eau e={prix.eau} />
  </div>
);
