import { useState } from 'react';
import { chezToiDans, useChezToi } from '../../app/useChezToi';
import { useParametre } from '../../app/useParametre';
import { INSECABLE } from '../../contenu/format';
import type { Logement } from '../../data/types';
import { entre } from '../../domaines/famille';
import { francs, nombre } from '../../domaines/outils';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Champ } from '../Champ';
import { Faits } from '../Culture/Faits';
import famille from '../Famille/Famille.module.css';
import marche from '../Marche/Marche.module.css';
import { NotreCalcul } from '../NotreCalcul';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { lireNombre } from '../Quantite';

const Loin = ({ ailleurs }: Logement) => (
  <Bloc3D id="ailleurs" fond="#1f57a4" encre="#ffffff" flex="1 1 380px" rang={0}>
    <h2>Louer hors d'Abidjan</h2>
    <p className={marche.resume}>Un deux-pièces, par mois.</p>
    <Parts titre="Loyers hors d'Abidjan" lignes={ailleurs.villes.map((v) => ({ nom: v.nom, part: v.loyer?.[1] ?? null, valeur: v.loyer ? entre(v.loyer) : 'n.d.' }))} max={150_000} ecrire={francs} />
    <p>C'est l'avis d'un guide pour ceux qui s'installent. Tu loues dans une de ces villes{INSECABLE}? Ton loyer nous intéresse.</p>
    <Preuve p={ailleurs} />
  </Bloc3D>
);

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

export const Ailleurs = (logement: Logement) => (
  <div className={prix.caisses}>
    <Loin {...logement} />
    <Ciment {...logement} />
  </div>
);
