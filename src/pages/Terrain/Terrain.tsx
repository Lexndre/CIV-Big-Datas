import { use, useState } from 'react';
import { chezToiDans, useChezToi } from '../../app/useChezToi';
import { useParametre } from '../../app/useParametre';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { Logement } from '../../data/types';
import { motsDeLaPage } from '../../domaines/demenagements';
import { fourchette, MOTS, prixDuTerrain } from '../../domaines/logement';
import { francs, nombre } from '../../domaines/outils';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Champ } from '../Champ';
import culture from '../Culture/Culture.module.css';
import { Faits } from '../Culture/Faits';
import famille from '../Famille/Famille.module.css';
import styles from '../Logement/Logement.module.css';
import marche from '../Marche/Marche.module.css';
import { NotreCalcul } from '../NotreCalcul';
import { PageSujet, Rangee } from '../PageSujet';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { lireNombre, Quantite } from '../Quantite';
import { sourcesDuTerrain } from '../sources';
import telephone from '../Telephone/Telephone.module.css';

let lecture: Promise<Logement> | null = null;
const lire = () => (lecture ??= charger('logement'));

function Terrains({ terrains }: Logement) {
  const [demande, choisir] = useParametre('terrain');
  const [saisie, setSaisie] = useState('400');
  const metres = lireNombre(saisie, 10_000) ?? 0;
  const lieu = terrains.lieux.find((t) => t.id === demande) ?? terrains.lieux.find((t) => t.id === 'bingerville')!;
  const cout = prixDuTerrain(lieu, metres);
  return (
    <Bloc3D id="terrains" fond="#f5b32a" encre="#2b1a2e" flex="1.4 1 480px" rang={0}>
      <h2>Le prix d'un terrain</h2>
      <p className={marche.resume}>Le prix change beaucoup d'une rue à l'autre. Touche un lieu.</p>
      <ul className={`${telephone.lieux} ${culture.boutons}`} aria-label="Lieux">
        {terrains.lieux.map((t) => (
          <li key={t.id}>
            <button type="button" aria-pressed={t.id === lieu.id} onClick={() => choisir(t.id)}>
              <span>{t.nom}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className={`${population.age} ${styles.champs}`}>
        <Quantite nom="Mètres carrés" valeur={saisie} max={10_000} changer={setSaisie} />
      </div>
      <div aria-live="polite">
        <p className={styles.bilan}>
          {lieu.nom}{INSECABLE}: <b>{metres ? fourchette(cout.min, cout.max) : 'n.d.'}</b>
        </p>
        <p className={telephone.unite}>
          Le mètre carré{INSECABLE}: {fourchette(lieu.min, lieu.max)}. {lieu.impots === null ? 'Valeur pour les impôts\u00a0: n.d.' : `Pour les impôts, il vaut ${francs(lieu.impots)}.`}
        </p>
      </div>
      <Preuve p={terrains} />
    </Bloc3D>
  );
}

function Ciment({ ciment }: Logement) {
  const chezMoi = useChezToi();
  const [voulue, choisir] = useParametre('ville');
  const [saisie, setSaisie] = useState('100');
  const ville = ciment.villes.find((v) => v.id === voulue) ?? chezToiDans(chezMoi, ciment.villes) ?? ciment.villes[0]!;
  const sacs = lireNombre(saisie, 100_000) ?? 0;
  const chers = [...ciment.villes].sort((a, b) => a.sac - b.sac);
  const reperes = [...new Set([chers[0]!, ville, chers.at(-1)!])].sort((a, b) => a.sac - b.sac);
  return (
    <Bloc3D id="ciment" fond="#4a3b56" encre="#ffffff" flex="1.3 1 440px" rang={1}>
      <h2>Le sac de ciment</h2>
      <label className={marche.ville}>
        <span>Ta ville</span>
        <select value={ville.id} onChange={(e) => choisir(e.target.value)}>
          {ciment.villes
            .toSorted((a, b) => a.nom.localeCompare(b.nom, 'fr'))
            .map((v) => (
              <option key={v.id} value={v.id}>
                {v.nom}
              </option>
            ))}
        </select>
      </label>
      <div className={population.total} aria-live="polite">
        <GrosChiffre taille={60}>{francs(ville.sac)}</GrosChiffre>
        <p className={prix.periode}>au plus, pour un sac de {ciment.kilos} kg. C'est la loi.</p>
      </div>
      <Parts titre="Le sac de ciment, de la ville la moins chère à la plus chère" lignes={reperes.map((v) => ({ nom: v.nom, part: v.sac, repere: v === ville }))} max={chers.at(-1)!.sac} ecrire={francs} />
      <div className={famille.champs}>
        <Champ nom="Combien de sacs" unite={`de ${ciment.kilos} kg`} valeur={saisie} changer={setSaisie} />
      </div>
      <Faits lignes={[[`${nombre(sacs)} sacs à ${ville.nom}`, francs(sacs * ville.sac)]]} />
      <NotreCalcul p={ciment}>Les sacs × le plus haut prix permis, pour le ciment CPJ 42.5. On te demande plus cher{INSECABLE}? Le numéro contre la vie chère est le 1343.</NotreCalcul>
    </Bloc3D>
  );
}

export default function Terrain() {
  const logement = use(lire());
  return (
    <PageSujet
      id="terrain"
      titre={`Comment acheter un terrain et construire${INSECABLE}?`}
      phrase="Les étapes, les papiers qui comptent, les pièges, et le prix d'une maison."
      sommaire={[
        ['terrains', 'Le prix'],
        ['etapes', 'Les étapes'],
        ['papiers', 'Les papiers'],
        ['pieges', 'Les pièges'],
        ['maison', 'Bâtir une maison'],
        ['permis', 'Le permis'],
      ]}
      voisines={['logement', 'demarches', 'eau-et-courant']}
      mots={motsDeLaPage('/terrain', '/logement', MOTS)}
      methode={
        <>
          <p>
            <b>Le prix des terrains</b>{INSECABLE}: les prix sont ceux qu'estime une agence, sans la zone industrielle de Yopougon. La valeur pour les impôts est celle de l'administration, pour 2024 à 2026.
          </p>
          <p>
            <b>Le ciment</b>{INSECABLE}: la liste des prix maxima du ministère du Commerce, ville par ville. Un autre guide lit une limite plus haute à Abidjan, autour de 5{INSECABLE}300{INSECABLE}F. Nous suivons le tableau officiel.
          </p>
        </>
      }
      sources={sourcesDuTerrain(logement)}
    >
      <Rangee>
        <Terrains {...logement} />
        <Ciment {...logement} />
      </Rangee>
    </PageSujet>
  );
}
