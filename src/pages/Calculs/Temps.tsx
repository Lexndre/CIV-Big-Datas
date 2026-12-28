import { useState } from 'react';
import { INSECABLE } from '../../contenu/format';
import { preuveDuCalcul } from '../../domaines/calculs';
import { francs, nombre } from '../../domaines/outils';
import { choses, duree, gainParHeure, heuresDuMois, hierEtAujourdhui, preuveDHier, preuveDeLheure, terrains, type BasesDuTemps } from '../../domaines/temps';
import { Bloc3D } from '../../ui/Bloc3D';
import { Choix, Faits } from '../Culture/Faits';
import marche from '../Marche/Marche.module.css';
import { NotreCalcul } from '../NotreCalcul';
import population from '../Population/Population.module.css';
import prix from '../Prix/Prix.module.css';
import { lireNombre } from '../Quantite';
import saisie from './Smig.module.css';
import styles from './Temps.module.css';

const SURFACES = [
  { id: '1', nom: '1 m²' },
  { id: '100', nom: '100 m²' },
  { id: '500', nom: '500 m²' },
] as const;

const PRIX_MAX = 1_000_000_000;

/** Un mois de travail : une case par heure, une colonne par jour. */
function Mois({ heures, total, jour }: { heures: number; total: number; jour: number }) {
  return (
    <div className={styles.mois} aria-hidden="true" style={{ gridTemplateRows: `repeat(${jour}, auto)`, gridTemplateColumns: `repeat(${Math.ceil(total / jour)}, minmax(0, 1fr))` }}>
      {Array.from({ length: total }, (_, i) => (
        <i key={i}>
          <i style={{ transform: `scaleX(${Math.min(1, Math.max(0, heures - i))})` }} />
        </i>
      ))}
    </div>
  );
}

export function Temps(bases: BasesDuTemps) {
  const { budget, prix: tarifs } = bases;
  const { semaine, garde, jour } = budget.duree;
  const smig = tarifs.smig.montant;
  const [salaire, setSalaire] = useState(String(smig));
  const [horaire, setHoraire] = useState(String(semaine));
  const [choisie, setChoisie] = useState('loyer');
  const [autre, setAutre] = useState('');
  const [surface, setSurface] = useState<(typeof SURFACES)[number]['id']>('100');

  const gain = lireNombre(salaire, PRIX_MAX) || smig;
  const mois = heuresDuMois(Number(horaire));
  const heure = gainParHeure(gain, Number(horaire));
  const liste = choses(bases);
  const libre = lireNombre(autre, PRIX_MAX);
  const chose =
    choisie === 'autre' && libre ? { nom: 'Ton prix', montant: libre, detail: 'celui que tu as écrit', preuve: preuveDeLheure(bases) } : (liste.find((c) => c.id === choisie) ?? liste.find((c) => c.id === 'loyer')!);
  const heures = chose.montant / heure;
  const { en_2013 } = budget;
  const paires = hierEtAujourdhui(bases);
  const max = Math.max(...paires.flatMap((p) => [p.avant, p.apres]));
  const gaz2013 = en_2013.prix.find((p) => p.id === 'gaz')!.montant;
  const m2 = Number(surface);

  return (
    <section id="temps" className={population.evolution}>
      <h2>Combien de travail pour ça{INSECABLE}?</h2>
      <div className={prix.caisses}>
        <Bloc3D id="heures" fond="#6d3a83" encre="#ffffff" flex="1 1 100%" rang={0}>
          <h2>Le prix, en heures de travail</h2>
          <div className={saisie.deux}>
            <ul className={styles.choses} aria-label="Choisis un achat">
              {liste.map((c) => (
                <li key={c.id}>
                  <button type="button" aria-pressed={chose === c} onClick={() => setChoisie(c.id)}>
                    <span>
                      {c.nom}
                      <small>{francs(c.montant)}</small>
                    </span>
                    <b>{duree(c.montant / heure, mois)}</b>
                  </button>
                </li>
              ))}
            </ul>
            <div className={saisie.resultat}>
              <div className={saisie.champs}>
                <label className={saisie.champ}>
                  <span>Salaire du mois, en F</span>
                  <input className={styles.large} type="text" inputMode="numeric" value={salaire} onChange={(e) => setSalaire(e.target.value)} />
                </label>
                <label className={saisie.champ}>
                  <span>Un autre prix, en F</span>
                  <input
                    className={styles.large}
                    type="text"
                    inputMode="numeric"
                    value={autre}
                    onChange={(e) => {
                      setAutre(e.target.value);
                      setChoisie('autre');
                    }}
                  />
                </label>
              </div>
              <div className={styles.horaire}>
                <Choix
                  nom="Choisis tes heures"
                  options={[
                    { id: String(semaine), nom: `${semaine}${INSECABLE}h par semaine` },
                    { id: String(garde), nom: `Gardien, nounou${INSECABLE}: ${garde}${INSECABLE}h` },
                  ]}
                  choisi={horaire}
                  choisir={setHoraire}
                />
              </div>
              <div className={styles.reponse} aria-live="polite">
                <p>{chose.nom}</p>
                <strong>{duree(heures, mois)}</strong>
                <p>
                  de travail pour {francs(Math.round(chose.montant))}{INSECABLE}: {chose.detail}.
                </p>
              </div>
              <Mois heures={heures} total={Math.round(mois)} jour={jour} />
              <p>
                Un mois de travail. Une case, c'est une heure. Une colonne, c'est un jour.
                {heures > mois && ` Il en faut ${nombre(heures / mois, heures < 10 * mois ? 1 : 0)} comme lui.`}
              </p>
            </div>
          </div>
          <NotreCalcul p={preuveDuCalcul(preuveDeLheure(bases), chose.preuve)}>
            {francs(gain)} ÷ {nombre(mois, 1)} heures par mois = {francs(Math.round(heure))} de l'heure, avant ce qui est retenu.
          </NotreCalcul>
        </Bloc3D>
      </div>
      <div className={prix.caisses}>
        <Bloc3D id="en-2013" fond="#1b6f80" encre="#ffffff" flex="1.35 1 440px" rang={1}>
          <h2>Faut-il travailler plus qu'en 2013{INSECABLE}?</h2>
          <p className={marche.resume}>
            Au SMIG{INSECABLE}: {francs(en_2013.smig)} fin 2013, {francs(smig)} aujourd'hui
          </p>
          <ol className={styles.paires}>
            {paires.map((p) => (
              <li key={p.id}>
                <span>{p.nom}</span>
                {([['2013', p.avant], [tarifs.gaz.debut.slice(0, 4), p.apres]] as const).map(([annee, h], i) => (
                  <div key={annee} className={i ? styles.maintenant : undefined}>
                    <small>{annee}</small>
                    <i aria-hidden="true">
                      <i style={{ width: `${(h / max) * 100}%` }} />
                    </i>
                    <b>{duree(h, heuresDuMois(semaine))}</b>
                  </div>
                ))}
              </li>
            ))}
          </ol>
          <p>
            Avant la hausse de novembre 2013, le SMIG était à {francs(en_2013.smig_avant)}{INSECABLE}: la bouteille de gaz demandait {duree(gaz2013 / gainParHeure(en_2013.smig_avant, semaine), heuresDuMois(semaine))}.
          </p>
          <NotreCalcul p={preuveDHier(bases)}>Prix ÷ SMIG de l'heure, à {semaine} heures par semaine. L'essence de 2013 est celle de juillet 2014.</NotreCalcul>
        </Bloc3D>
        <Bloc3D id="terrain" fond="#8f2a4a" encre="#ffffff" flex="1 1 340px" rang={2}>
          <h2>Pour un terrain</h2>
          <p className={marche.resume}>Tout le salaire de {francs(gain)}, sans rien manger ni louer</p>
          <Choix nom="Choisis une surface" options={SURFACES} choisi={surface} choisir={setSurface} />
          <Faits lignes={terrains(bases).map((l) => [l.min === null ? `${l.nom}, au plus` : l.nom, duree((l.metre * m2) / heure, mois)])} />
          <NotreCalcul p={preuveDuCalcul(preuveDeLheure(bases), bases.logement.terrains)}>Le mètre carré le moins cher des annonces × {m2} ÷ le salaire.</NotreCalcul>
        </Bloc3D>
      </div>
    </section>
  );
}
