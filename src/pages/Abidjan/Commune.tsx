import { use, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { Cadre } from '../../app/Cadre';
import { cheminCommune, ouvrirAbidjan, ouvrirPoints } from '../../carte/abidjan';
import { ouvrirCommune, type PageCommune } from '../../carte/commune';
import { decorAbidjan } from '../../carte/decor';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { estUnCalcul } from '../../domaines/marques';
import { jour, texteOu } from '../../domaines/outils';
import { CHEMIN_ABIDJAN, cheminComparer } from '../../domaines/registre';
import { CestChezToi } from '../../ui/CestChezToi';
import { Marque } from '../../ui/Marque';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import { Statistiques } from '../Statistiques';
import styles from './Commune.module.css';
import { Pastille } from './Fiches';
import { Plan } from './Plan';

function Contenu({ page }: { page: PageCommune }) {
  const { commune, faits, themes, listes, pieges } = page;
  const base = use(ouvrirAbidjan());
  const charges = use(ouvrirPoints());
  const donnees = useMemo(() => ({ ...base, services: [...base.services, ...charges] }), [base, charges]);
  const aller = useNavigate();
  /** La statistique comparée. Elle reste la même en changeant de commune. */
  const [mesure, setMesure] = useState('habitants');
  const exemples = themes.some((t) => t.lignes.some((l) => l.fictif));

  return (
    <>
      <title>{`${commune.nom}, commune d'Abidjan · ${NOM_SITE}`}</title>
      <main>
        <div className={styles.ouverture}>
          <div className={styles.tete}>
            <h1>
              <Pastille commune={commune.nom} />
              {commune.nom}
            </h1>
            <div>
              <CestChezToi id={commune.id.replace('commune-', '')} />
              <Link to={cheminComparer('communes', commune.id.replace('commune-', ''))}>Compare</Link>
              <Link to={CHEMIN_ABIDJAN}>Toute la carte d'Abidjan</Link>
              <select aria-label="Change de commune" value={commune.id} onChange={(e) => void aller(cheminCommune(base.communes.find((c) => c.id === e.target.value)!.nom))}>
                {base.communes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nom}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <ul className={styles.chiffres} aria-label={`${commune.nom} en chiffres`}>
            {faits.map((f) => (
              <li key={f.id} id={f.id}>
                <strong>{f.valeur}</strong>
                <span>{f.nom}</span>
                <small>{f.detail}</small>
                {estUnCalcul(f.source) && <Marque />}
              </li>
            ))}
          </ul>
          <p className={styles.sources}>
            Sources. {faits.map((f) => `${f.sujet}${INSECABLE}: ${f.id === 'densite' ? 'calculée avec les deux premiers' : `${texteOu(f.source)}, ${jour(f.date)}`}`).join('. ')}.
          </p>
        </div>

        <div className={styles.fond}>
          <div className={styles.corps}>
            <Plan
              carte={base.carte}
              donnees={donnees}
              commune={commune}
              listes={listes}
              decor={decorAbidjan(base.carte)}
              reste={commune.nonPlaces.length > 0 ? `Le décret de 1980 cite aussi ${commune.nonPlaces.join(', ')}. La carte ne les place pas encore.` : null}
              chemin={cheminCommune}
            />

            <Statistiques nom={commune.nom} themes={themes} choix={mesure} choisir={setMesure}>
              {exemples && (
                <p className={styles.avis}>
                  <b>Page en construction.</b> Les valeurs marquées « Exemple » sont inventées. Elles gardent la place des vraies, qui arriveront avec leur source.
                </p>
              )}
            </Statistiques>

            <div className={styles.bas}>
              {pieges.length > 0 && (
                <section id="pieges">
                  <h2>Les noms qui trompent</h2>
                  <ul className={styles.pieges}>
                    {pieges.map((p) => (
                      <li key={p.cle}>
                        <Link to={p.lien}>{p.nom}</Link> {p.texte}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <section id="methode" className={styles.methode}>
                <h2>Méthode</h2>
                <p>
                  La carte et les listes viennent d'OpenStreetMap ({base.carte.licence}), extrait du {jour(base.carte.date)}. Les limites ne sont pas officielles, et aucun lieu n'a encore été vérifié sur le terrain.
                </p>
                <p>Le registre officiel et la carte ne comptent pas toujours les mêmes pharmacies{INSECABLE}: chacun a ses oublis.</p>
                <p>
                  <Link to={`${CHEMIN_ABIDJAN}#methode`}>Lis toute la méthode</Link>
                </p>
              </section>
            </div>
          </div>
        </div>
        <Contribuer />
      </main>
    </>
  );
}

/** Tout ce que le site sait d'une commune. Le modèle des pages de lieu pour le reste du pays. */
export default function Commune() {
  const page = use(ouvrirCommune(useParams().adresse ?? ''));
  if (!page) return <Navigate to={CHEMIN_ABIDJAN} replace />;
  return (
    <Cadre pleinEcran>
      <Entete />
      <Contenu page={page} />
    </Cadre>
  );
}
