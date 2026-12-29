import { useState } from 'react';
import { useParametre } from '../app/useParametre';
import { INSECABLE } from '../contenu/format';
import type { BlocDeSujet } from '../data/types';
import { echelle, nombre } from '../domaines/outils';
import { ecrirePart } from '../domaines/sujets';
import { Courbe } from '../ui/Courbe';
import { GrosChiffre } from '../ui/Bloc3D';
import styles from './CourbeChoisie.module.css';
import { propre } from './Culture/propre';

/** Quatre ou cinq années sous la courbe, la première et la dernière comprises. */
function reperesDesAnnees(depuis: number, combien: number): number[] {
  const pas = Math.max(1, Math.ceil((combien - 1) / 4));
  const liste = Array.from({ length: Math.floor((combien - 1) / pas) + 1 }, (_, i) => depuis + (combien - 1) - i * pas).reverse();
  return liste[0]! - depuis > pas / 2 ? [depuis, ...liste] : liste;
}

/** Une valeur par année : on choisit la ligne et l'année, la page dit l'écart avec la première. */
export function CourbeChoisie({ id, unite, depuis, series }: { id: string } & NonNullable<BlocDeSujet['courbe']>) {
  const [lue, choisir] = useParametre(id);
  const rang = Math.min(series.length - 1, Math.max(0, Math.trunc(Number(lue ?? 1)) - 1 || 0));
  const [nom, valeurs] = series[rang]!;
  const premiere = valeurs.findIndex((v) => v !== null);
  const derniere = valeurs.findLastIndex((v) => v !== null);
  const [touchee, toucher] = useState<number | null>(null);
  const i = Math.min(derniere, Math.max(premiere, (touchee ?? depuis + derniere) - depuis));
  const ecrire = ecrirePart(unite);
  const reperes = echelle(Math.max(...valeurs.map((v) => v ?? 0)));
  const ecart = valeurs[i] && valeurs[premiere] && i > premiere ? Math.round((valeurs[i] / valeurs[premiere] - 1) * 100) : null;
  return (
    <div className={styles.annees}>
      {series.length > 1 && (
        <div className={styles.choix} role="group" aria-label="Choisis une ligne">
          {series.map(([n], k) => (
            <button key={n} type="button" aria-pressed={k === rang} onClick={() => choisir(String(k + 1))}>
              {propre(n)}
            </button>
          ))}
        </div>
      )}
      <div className={styles.lu} aria-live="polite">
        <GrosChiffre taille={46}>{valeurs[i] == null ? 'n.d.' : ecrire(valeurs[i])}</GrosChiffre>
        <p>
          {propre(nom)}, en {depuis + i}.{ecart !== null && ` ${ecart > 0 ? `Hausse de ${nombre(ecart)}` : ecart < 0 ? `Baisse de ${nombre(-ecart)}` : `Écart de 0`}${INSECABLE}% depuis ${depuis + premiere}.`}
        </p>
      </div>
      <Courbe valeurs={valeurs} debut={depuis} annee={depuis + i} annees={reperesDesAnnees(depuis, valeurs.length)} min={0} max={reperes[2]} reperes={reperes} choisir={toucher} />
      <input
        type="range"
        className={styles.glisser}
        aria-label={`Année, ${nom}`}
        min={depuis + premiere}
        max={depuis + derniere}
        value={depuis + i}
        onChange={(e) => toucher(Number(e.target.value))}
      />
    </div>
  );
}
