import { use } from 'react';
import { Cadre } from '../../app/Cadre';
import { useAncre } from '../../app/useAncre';
import { NOM_SITE } from '../../contenu/accueil';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { NumeroUtile } from '../../data/types';
import { ouvrirSerie, SERIES } from '../../domaines/fiches';
import { ouvrirSujet } from '../../domaines/sujets';
import { FIABILITES, grouper, jour, texteOu } from '../../domaines/outils';
import { Bloc3D } from '../../ui/Bloc3D';
import { Contribuer } from '../Accueil/Contribuer';
import { Entete } from '../Accueil/Entete';
import communs from '../pratique.module.css';
import { sourcesDesNumeros } from '../sources';
import { PartiesEnDonnees, sourcesDuSujet } from '../EnDonnees';
import { propre } from '../Culture/propre';
import { ListeFiches } from '../Fiches/ListeFiches';
import { ListeSources } from '../ListeSources';
import population from '../Population/Population.module.css';
import styles from './NumerosUtiles.module.css';

/** Fond des trois caisses d'urgence. Texte blanc, contraste d'au moins 4,5:1. */
const FONDS: Record<string, string> = { samu: '#1f57a4', pompiers: '#b8350f', police: '#2b1a2e' };

const GESTES = SERIES.find((s) => s.id === 'gestes')!;

let lecture: Promise<NumeroUtile[]> | null = null;
const lire = () => (lecture ??= charger('numeros-utiles'));

const tel = (numero: string) => `tel:${numero.replaceAll(' ', '')}`;

const Autres = ({ n }: { n: NumeroUtile }) =>
  n.autres.length > 0 && (
    <p className={styles.autres}>
      Sinon{INSECABLE}:{' '}
      {n.autres.map((a) => (
        <a key={a} href={tel(a)} aria-label={`${n.nom}, ${a}`}>
          {a}
        </a>
      ))}
    </p>
  );

const Preuve = ({ n }: { n: NumeroUtile }) => (
  <p className={communs.preuve}>
    <b title={FIABILITES[n.fiabilite]}>{n.fiabilite}</b> {n.sources.length} sources au {jour(n.collecte_le)}
  </p>
);

export default function NumerosUtiles() {
  const numeros = use(lire());
  const sujet = use(ouvrirSujet('numeros-utiles')!);
  const gestes = use(ouvrirSerie(GESTES));
  useAncre();
  const urgences = numeros.filter((n) => n.id in FONDS);
  const groupes = grouper(numeros.filter((n) => !(n.id in FONDS)), (n) => n.groupe);
  return (
    <Cadre pleinEcran>
      <title>{`Numéros utiles · ${NOM_SITE}`}</title>
      <Entete />
      <main>
        <div className={communs.ouverture}>
          <div className={communs.accroche}>
            <h1>Quel numéro appeler{INSECABLE}?</h1>
            <p>En cas d'urgence, touche une caisse pour appeler. En attendant les secours, regarde les gestes qui sauvent.</p>
            <p className={population.sauts}>
              <a href={`#${GESTES.ancre}`}>{GESTES.nom}</a>
              {sujet.parties.map((p) => (
                <a key={p.id} href={`#${p.id}`}>
                  {propre(p.titre)}
                </a>
              ))}
            </p>
          </div>
          <div className={styles.urgences}>
            {urgences.map((n, i) => (
              <Bloc3D key={n.id} id={n.id} fond={FONDS[n.id]!} encre="#ffffff" flex="1 1 230px" rang={i}>
                <a className={styles.appel} href={tel(n.numero)}>
                  <span>{n.nom}</span> <strong>{n.numero}</strong>
                </a>
                <p>{n.quand}</p>
                <Autres n={n} />
                <Preuve n={n} />
              </Bloc3D>
            ))}
          </div>
          <PartiesEnDonnees parties={sujet.parties} />
        </div>

        <div className={communs.fond}>
          <ListeFiches serie={GESTES} fiches={gestes} />
          {[...groupes].map(([nom, liste]) => (
            <section key={nom} className={communs.section}>
              <h2>{nom}</h2>
              <ul className={styles.cartes}>
                {liste.map((n) => (
                  <li key={n.id} id={n.id}>
                    <a className={styles.appel} href={tel(n.numero)}>
                      <span>{n.nom}</span> <strong>{n.numero}</strong>
                    </a>
                    <p>{n.quand}</p>
                    <dl>
                      <div>
                        <dt>Appel{INSECABLE}:</dt> <dd>{texteOu(n.cout)}</dd>
                      </div>
                      <div>
                        <dt>Horaires{INSECABLE}:</dt> <dd>{texteOu(n.horaires)}</dd>
                      </div>
                    </dl>
                    {n.remarque && <p className={styles.remarque}>{n.remarque}</p>}
                    <Preuve n={n} />
                  </li>
                ))}
              </ul>
            </section>
          ))}

          <section id="methode" className={communs.section}>
            <h2>Méthode et sources</h2>
            <div className={communs.explications}>
                <p>Chaque numéro figure dans au moins deux sources. Nous n'en avons appelé aucun pour le vérifier.</p>
                <p>
                  <b>Les numéros d'urgence sont gratuits</b>{INSECABLE}: l'ARTCI, qui règle les télécoms, l'écrit dans son plan de numérotation. Ce plan date de 2014, nous l'avons donc comparé à des pages plus récentes.
                </p>
                <p>
                  <b>Pour la police, les sources se contredisent.</b> {numeros.find((n) => n.id === 'police')?.remarque} Nous gardons le 170, le seul que le plan de l'ARTCI appelle «{INSECABLE}Police
                  Secours{INSECABLE}».
                </p>
                <p>
                  <b>Mis de côté pour l'instant</b>{INSECABLE}: les numéros sans source officielle, comme le 139 pour l'écoute psychologique ou le 1324 pour les enfants. Projet indépendant, sans lien avec les services cités.
                </p>
                {sujet.methode.map(([nom, texte]) => (
                  <p key={nom}>
                    <b>{nom}</b>{INSECABLE}: {propre(texte)}
                  </p>
                ))}
            </div>
            <ListeSources sources={[...sourcesDesNumeros(numeros), ...sourcesDuSujet(sujet)]} />
          </section>
        </div>
        <Contribuer />
      </main>
    </Cadre>
  );
}
