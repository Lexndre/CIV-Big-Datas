import { useState } from 'react';
import { useParametre } from '../../app/useParametre';
import { INSECABLE } from '../../contenu/format';
import type { CoutDeLaVie, Education } from '../../data/types';
import { preuveDuCalcul } from '../../domaines/calculs';
import { ECOLES, MOIS_D_ECOLE, rentree, SEMAINES_D_ECOLE, toutCompris, uneAnnee } from '../../domaines/education';
import { entre } from '../../domaines/famille';
import { francs } from '../../domaines/outils';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Champ } from '../Champ';
import { Choix, Faits } from '../Culture/Faits';
import famille from '../Famille/Famille.module.css';
import { NotreCalcul } from '../NotreCalcul';
import population from '../Population/Population.module.css';
import prix from '../Prix/Prix.module.css';
import { lireNombre } from '../Quantite';

const LIVRES = [
  { id: 'louer', nom: 'Livres loués' },
  { id: 'acheter', nom: 'Livres achetés' },
] as const;

/** Une année d'école, tout compris : la rentrée, puis ce que la famille paie chaque jour et chaque mois. */
export function PrixAnnee({ education, ecole }: { education: Education; ecole: CoutDeLaVie['ecole'] }) {
  const [voulue, choisir] = useParametre('ecole');
  const [livres, setLivres] = useState('louer');
  const [enfants, setEnfants] = useState('1');
  const [midi, setMidi] = useState('0');
  const [transport, setTransport] = useState('0');
  const [cours, setCours] = useState('0');
  const { ecolage, annee_ecole: a } = education;
  const ou = ECOLES.find((e) => e.id === voulue) ?? ECOLES.find((e) => e.id === 'public')!;
  const college = ou.id === 'public' || ou.id === 'prive';
  const depart = rentree(ecole, education, ou.id, livres === 'acheter');
  const lire = (texte: string) => lireNombre(texte, 1_000_000) ?? 0;
  const annee = uneAnnee(depart.total, { midi: lire(midi), transport: lire(transport), cours: lire(cours) });
  const combien = lireNombre(enfants, 20) ?? 0;
  return (
    <Bloc3D id="prix-annee" fond="#1b6f80" encre="#ffffff" flex="1 1 100%" rang={0}>
      <h2>Combien coûte une année d'école{INSECABLE}?</h2>
      <Choix nom="Quelle école" options={ECOLES} choisi={ou.id} choisir={choisir} />
      {college && <Choix nom="Les livres" options={LIVRES} choisi={livres} choisir={setLivres} />}
      <div className={famille.champs}>
        <Champ nom="Enfants" unite="dans cette école" valeur={enfants} changer={setEnfants} />
        <Champ nom="Manger à midi" unite="F par jour" valeur={midi} changer={setMidi} />
        <Champ nom="Transport" unite="F par mois" valeur={transport} changer={setTransport} />
        <Champ nom="Cours de maison" unite="F par mois" valeur={cours} changer={setCours} />
      </div>
      <div className={population.total} aria-live="polite">
        <GrosChiffre taille={64}>{combien ? francs(annee.total * combien) : `0${INSECABLE}F`}</GrosChiffre>
        <p className={prix.periode}>
          pour {combien} enfant{combien > 1 && 's'}, sur l'année. Écris dans les cases ce que tu paies en plus{INSECABLE}: le total suit.
        </p>
      </div>
      <div className={famille.deux}>
        <div>
          <h3>À la rentrée, par enfant</h3>
          <Faits lignes={[...depart.lignes.map((l) => [l.nom, francs(l.prix)] as const), ...(toutCompris(ou.id) ? [] : [['Sac, chaussures, cotisations', 'n.d.'] as const])]} />
        </div>
        <div>
          <h3>Sur l'année, par enfant</h3>
          <Faits lignes={annee.lignes.map((l) => [l.nom, l.prix ? francs(l.prix) : `0${INSECABLE}F`] as const)} />
        </div>
      </div>
      <NotreCalcul p={preuveDuCalcul(ecole, ecolage, a)}>
        {ou.id === 'prive' && `L'État paie la scolarité, mais l'école demande ${entre(ecolage.prix)}, souvent ${francs(ecolage.souvent)}. `}
        {toutCompris(ou.id) && "Un total dit par des parents d'Abidjan. "}
        Nous comptons {MOIS_D_ECOLE} mois et {SEMAINES_D_ECOLE} semaines d'école. Un parent de Port-Bouët paie {francs(a.transport)} de car par mois.
      </NotreCalcul>
    </Bloc3D>
  );
}
