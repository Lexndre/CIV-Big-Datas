import { useState } from 'react';
import { useParametre } from '../../app/useParametre';
import { INSECABLE } from '../../contenu/format';
import type { Travail } from '../../data/types';
import { entre } from '../../domaines/famille';
import { francs, nombre } from '../../domaines/outils';
import { feuilleDePaie } from '../../domaines/travail';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Champ } from '../Champ';
import { Choix, Faits } from '../Culture/Faits';
import famille from '../Famille/Famille.module.css';
import { NotreCalcul } from '../NotreCalcul';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { lireNombre } from '../Quantite';

const NIVEAUX = [
  { id: 'debutant', nom: 'Débutant' },
  { id: 'confirme', nom: "Avec de l'expérience" },
] as const;

function Prive({ prive }: Travail) {
  const [voulu, choisir] = useParametre('prive');
  const niveau = NIVEAUX.find((n) => n.id === voulu) ?? NIVEAUX[0];
  const lignes = prive.secteurs.map((s) => ({ nom: s.nom, part: s[niveau.id][1], valeur: entre(s[niveau.id]) })).toSorted((a, b) => b.part - a.part);
  return (
    <Bloc3D id="prive" fond="#6d3a83" encre="#ffffff" flex="1.3 1 460px" rang={0}>
      <h2>Dans le privé, secteur par secteur</h2>
      <Choix nom="Expérience" options={NIVEAUX} choisi={niveau.id} choisir={choisir} />
      <div aria-live="polite">
        <Parts titre="Salaires du privé, par mois" lignes={lignes} max={lignes[0]!.part} ecrire={francs} />
      </div>
      <p>Ce sont des estimations de presse pour Abidjan. Elles parlent des entreprises déclarées. L'État ne publie pas les salaires du privé.</p>
      <Preuve p={prive} />
    </Bloc3D>
  );
}

function Paie({ cotisations: c }: Travail) {
  const [saisie, setSaisie] = useState('150000');
  const brut = lireNombre(saisie, 100_000_000) ?? 0;
  const { retraite, cmu, reste, patron } = feuilleDePaie(brut, c);
  const arrondi = (n: number) => francs(Math.round(n));
  return (
    <Bloc3D id="ta-paie" fond="#1b6f80" encre="#ffffff" flex="1 1 380px" rang={1}>
      <h2>Ce qu'on retire de ta paie</h2>
      <div className={famille.champs}>
        <Champ nom="Ton salaire brut" unite="francs par mois" valeur={saisie} changer={setSaisie} />
      </div>
      <div className={population.total} aria-live="polite">
        <GrosChiffre taille={52}>{brut > cmu ? arrondi(reste) : 'n.d.'}</GrosChiffre>
        <p className={prix.periode}>par mois, avant l'impôt sur le salaire.</p>
      </div>
      <Faits
        lignes={[
          [`Pour ta retraite, ${nombre(c.salarie, 1)}${INSECABLE}%`, arrondi(retraite)],
          ['Pour ta CMU', francs(cmu)],
          ['Ce que ton patron paie en plus', brut ? `${nombre(Math.round(patron[0]))} à ${arrondi(patron[1])}` : 'n.d.'],
          ['À ton compte, la cotisation', `${c.independant}${INSECABLE}% du revenu`],
        ]}
      />
      <NotreCalcul p={c}>
        Les taux de janvier 2025. L'impôt dépend de ta famille, il n'est pas compté. Rien n'est enregistré ni envoyé.
      </NotreCalcul>
    </Bloc3D>
  );
}

export const LaPaie = (travail: Travail) => (
  <div className={prix.caisses}>
    <Prive {...travail} />
    <Paie {...travail} />
  </div>
);
