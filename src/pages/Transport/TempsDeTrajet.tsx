import { use, useState } from 'react';
import { Link } from 'react-router';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { TempsDeTrajet } from '../../data/types';
import { francs, nombre } from '../../domaines/outils';
import { CHEMIN_TRAJET } from '../../domaines/registre';
import { aChronometrer, deCommune, duree, enUneHeure, nosTemps, parDuree, surLaRoute, vitesse } from '../../domaines/trajets';
import { Bloc3D } from '../../ui/Bloc3D';
import { Marque } from '../../ui/Marque';
import { Choix, Faits } from '../Culture/Faits';
import { PageSujet, Rangee } from '../PageSujet';
import { Parts } from '../Parts';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';
import { lireNombre, Quantite } from '../Quantite';
import { sourcesDuTempsDeTrajet } from '../sources';
import { Attente } from './Attente';
import type { BasesDuTrajet } from './bases';
import styles from './Transport.module.css';

let lecture: Promise<BasesDuTrajet> | null = null;
const lire = () => (lecture ??= Promise.all([charger('temps-de-trajet'), charger('nos-trajets'), charger('releves')]).then(([temps, nos, { regles }]) => ({ temps, nos, regles })));

const MAX = { minutes: 480, parJour: 20, jours: 31 };

function TaRoute({ menages }: Pick<TempsDeTrajet, 'menages'>) {
  const [minutes, setMinutes] = useState(String(menages.trajet));
  const [parJour, setParJour] = useState('2');
  const [jours, setJours] = useState('22');
  const total = surLaRoute(lireNombre(minutes, MAX.minutes) ?? 0, lireNombre(parJour, MAX.parJour) ?? 0, lireNombre(jours, MAX.jours) ?? 0);
  return (
    <Bloc3D id="ta-route" fond="#f5b32a" encre="#2b1a2e" flex="1.5 1 440px" rang={0}>
      <h2>Ton temps sur la route</h2>
      <div className={styles.calcul}>
        <div className={prix.saisie}>
          <Quantite nom="Minutes par trajet" valeur={minutes} max={MAX.minutes} changer={setMinutes} />
          <Quantite nom="Trajets par jour" valeur={parJour} max={MAX.parJour} changer={setParJour} />
          <Quantite nom="Jours par mois" valeur={jours} max={MAX.jours} changer={setJours} />
        </div>
        <p aria-live="polite">
          {total.mois ? (
            <>
              <strong>{duree(total.mois)}</strong> par mois. En un an, {nombre(total.an, 1)} jours entiers, nuits comprises.
            </>
          ) : (
            'Écris tes trajets pour voir le temps.'
          )}
        </p>
      </div>
      <Faits
        lignes={[
          ['Un trajet à Abidjan, en moyenne', duree(menages.trajet)],
          ['Depuis les quartiers éloignés', duree(menages.loin)],
          ['Toute une famille, en un jour', duree(menages.trajet * menages.par_jour)],
        ]}
      />
      <p>
        <Marque /> {menages.trajet} minutes, attente comprise, c'est la moyenne publiée en 2019. Mets ton vrai temps.
      </p>
      <Preuve p={menages} />
    </Bloc3D>
  );
}

function Yopougon({ yopougon }: Pick<TempsDeTrajet, 'yopougon'>) {
  const axes = yopougon.axes.toSorted((a, b) => b.pointe - a.pointe);
  const [libre, allure] = [axes.map((a) => a.libre), axes.map(vitesse)];
  return (
    <Bloc3D id="yopougon" fond="#2b1a2e" encre="#ffffff" flex="1 1 380px" rang={1}>
      <h2>Sortir de Yopougon</h2>
      <p className={prix.periode}>En voiture, aux heures de pointe, jusqu'à la sortie vers Adjamé. En 2019, avant le 4e pont.</p>
      <Parts titre="Le temps pour sortir de Yopougon" lignes={axes.map((a) => ({ nom: a.nom, part: a.pointe }))} max={axes[0]!.pointe} ecrire={duree} />
      <Faits
        lignes={[
          ['À la vitesse autorisée', `${nombre(Math.round(Math.min(...libre)))} à ${duree(Math.max(...libre))}`],
          ['Vitesse réelle', `${nombre(Math.round(Math.min(...allure)))} à ${nombre(Math.round(Math.max(...allure)))}${INSECABLE}km/h`],
        ]}
      />
      <p>
        <Marque /> La vitesse{INSECABLE}: la distance ÷ le temps.
      </p>
      <Preuve p={yopougon} />
    </Bloc3D>
  );
}

function Autour({ autour, assez }: Pick<TempsDeTrajet, 'autour'> & { assez: number }) {
  const [choix, setChoix] = useState(autour.villes[0]!.id);
  const ville = autour.villes.find((v) => v.id === choix)!;
  const parts = parDuree(ville);
  return (
    <Bloc3D id="autour" fond="#0f7a4c" encre="#ffffff" flex="1.3 1 440px" rang={2}>
      <h2>Habiter à côté, travailler à Abidjan</h2>
      <p className={prix.periode}>100 travailleurs interrogés dans chaque ville, entre 2009 et 2011.</p>
      <Choix nom="Ville" options={autour.villes} choisi={choix} choisir={setChoix} />
      <div aria-live="polite">
        <Parts titre={`Le temps ${deCommune(ville.nom)} au travail`} lignes={autour.durees.map((nom, i) => ({ nom, part: parts[i]! }))} max={100} ecrire={(n) => `${n} sur 100`} />
        <Faits lignes={enUneHeure(ville, assez).map((c) => [`Vers ${c.commune === 'Plateau' ? 'le Plateau' : c.commune}, en une heure ou moins`, `${c.vite} sur ${c.sur}`])} />
      </div>
      <p>Une commune où vont moins de {assez} personnes n'est pas détaillée.</p>
      <Preuve p={autour} />
    </Bloc3D>
  );
}

const Pont = ({ pont }: Pick<TempsDeTrajet, 'pont'>) => (
  <Bloc3D id="quatrieme-pont" fond="#1f57a4" encre="#ffffff" flex="1 1 320px" rang={3}>
    <h2>Avec le 4e pont</h2>
    <p className={prix.periode}>Entre Yopougon et Adjamé ou le Plateau, en 2024.</p>
    <Faits
      lignes={[
        [
          <>
            Vers le Plateau
            <small>Annoncé par le Premier ministre</small>
          </>,
          duree(pont.annonce.plateau),
        ],
        [
          <>
            Vers Adjamé
            <small>Annoncé par le Premier ministre</small>
          </>,
          `moins de ${duree(pont.annonce.adjame)}`,
        ],
        [
          <>
            D'Adjamé à Niangon
            <small>Raconté par un passager de taxi</small>
          </>,
          duree(pont.taxi),
        ],
        [
          <>
            Traverser la ville, heure de pointe
            <small>Raconté par un habitant, contre {duree(pont.habitant.avant)} avant</small>
          </>,
          duree(pont.habitant.apres),
        ],
      ]}
    />
    <p>Une annonce et deux témoignages ne font pas une moyenne. C'est pour ça que nous chronométrons.</p>
    <Preuve p={pont} />
  </Bloc3D>
);

function DixTrajets({ nos, regles }: Pick<BasesDuTrajet, 'nos' | 'regles'>) {
  const liste = aChronometrer(nos, nosTemps(nos, regles, new Date().toISOString().slice(0, 10)));
  return (
    <Bloc3D id="dix-trajets" fond="#6d3a83" encre="#ffffff" flex="1 1 100%" rang={6}>
      <h2>Dix trajets à chronométrer</h2>
      <p className={prix.periode}>
        Tu en fais un{INSECABLE}? Lance le chronomètre à l'arrêt. Il faut {regles.trajets.nombre} trajets à la même heure, sur {regles.trajets.jours} jours au moins.
      </p>
      <ul className={styles.dix}>
        {liste.map((t) => (
          <li key={t.lien}>
            <h3>
              <Link to={t.lien}>{t.nom}</Link>
            </h3>
            <dl>
              {t.temps.map(({ id, nom, publie }) => (
                <div key={id}>
                  <dt>
                    {nom}
                    {publie && (
                      <small>
                        {publie.moyen}, {francs(Math.round(publie.prix))}, {publie.combien} trajets{publie.ancien && ', temps ancien'}
                      </small>
                    )}
                  </dt>
                  <dd>{publie ? duree(publie.milieu) : 'n.d.'}</dd>
                </div>
              ))}
            </dl>
          </li>
        ))}
      </ul>
      <p>
        <Marque sorte="releve" /> {nos.heures.map((h) => `${h.nom}, de ${h.debut}${INSECABLE}h à ${h.fin}${INSECABLE}h. `)}
        Du lundi au vendredi.
      </p>
      <p>
        <Link to={CHEMIN_TRAJET} className={styles.chronometrer}>
          Chronométrer un trajet
        </Link>
      </p>
    </Bloc3D>
  );
}

export default function TempsDeTrajet() {
  const { temps, nos, regles } = use(lire());
  return (
    <PageSujet
      id="temps-de-trajet"
      titre={`Combien de temps tu passes en route${INSECABLE}?`}
      phrase={"Le temps moyen, l'attente à l'arrêt, et les trajets que nous chronométrons."}
      sommaire={[
        ['ta-route', 'Ton temps'],
        ['yopougon', 'Depuis Yopougon'],
        ['quatrieme-pont', 'Le 4e pont'],
        ['attente', "L'attente"],
        ['dix-trajets', 'Les trajets à chronométrer'],
      ]}
      voisines={['transport', 'quartier', 'securite']}
      methode={
        <>
          <p>
            <b>Temps moyen</b>{INSECABLE}: les 33 et 78 minutes viennent de la Banque mondiale, en 2019. Le temps d'une famille est notre calcul{INSECABLE}: 33 minutes pour chacun des 6 trajets environ qu'elle fait en un jour.
          </p>
          <p>
            <b>Yopougon</b>{INSECABLE}: un chercheur a roulé sur sept voies avec un chronomètre, de 6 h à 9 h et de 17 h à 20 h, du lundi au vendredi. L'étude ne dit pas combien de fois. Le 4e pont n'existait pas encore.
          </p>
          <p>
            <b>Bassam, Bingerville, Dabou</b>{INSECABLE}: une thèse a interrogé 300 travailleurs. C'est ancien, et 100 personnes ne parlent pas pour toute une ville.
          </p>
          <p>
            <b>Attente du bus</b>{INSECABLE}: 30 minutes en moyenne en 2013, écrit la Banque mondiale en 2019. C'est ancien, et le nombre de bus a changé depuis. Nous n'avons trouvé aucune moyenne plus récente, ni pour le gbaka, ni pour le wôrô-wôrô.
          </p>
          <p>
            <b>Attentes racontées</b>{INSECABLE}: six cas lus dans la presse, un par article. Deux sont des articles d'opinion. Aucun ne vaut pour toute la ligne, ni pour tous les jours.
          </p>
          <p>
            <b>Attentes relevées</b>{INSECABLE}: l'attente du milieu, par moyen et par moment, tous les arrêts ensemble. Mêmes règles que pour nos trajets. Le temps d'un trajet comprend déjà l'attente{INSECABLE}: ne l'ajoute pas une deuxième fois.
          </p>
          <p>
            <b>Nos trajets</b>{INSECABLE}: le temps du milieu, attente comprise, pour le même trajet, au même moment et avec le même moyen. Nous choisissons {regles.trajets.nombre} trajets sur {regles.trajets.jours} jours au moins. Avec si peu de trajets, un jour de pluie ou un accident peut peser. Un temps de plus de {regles.age.find((a) => a.id === 'services')!.frais} mois est marqué ancien.
          </p>
        </>
      }
      sources={sourcesDuTempsDeTrajet(temps)}
    >
      <Rangee>
        <TaRoute menages={temps.menages} />
        <Yopougon yopougon={temps.yopougon} />
      </Rangee>
      <Rangee>
        <Autour autour={temps.autour} assez={regles.reponses.groupe} />
        <Pont pont={temps.pont} />
      </Rangee>
      <Rangee>
        <Attente temps={temps} nos={nos} regles={regles} />
      </Rangee>
      <Rangee>
        <DixTrajets nos={nos} regles={regles} />
      </Rangee>
    </PageSujet>
  );
}
