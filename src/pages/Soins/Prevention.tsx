import { INSECABLE } from '../../contenu/format';
import type { SeSoigner } from '../../data/types';
import { enPart, nombre } from '../../domaines/outils';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Faits } from '../Culture/Faits';
import famille from '../Famille/Famille.module.css';
import { NotreCalcul } from '../NotreCalcul';
import { Parts } from '../Parts';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';

const PaluEnfants = ({ s: { palu_enfants: p } }: { s: SeSoigner }) => (
  <Bloc3D id="palu-enfants" fond="#b8350f" encre="#ffffff" flex="1.2 1 420px" rang={0}>
    <h2>Le palu chez les petits</h2>
    <div className={population.total}>
      <GrosChiffre taille={60}>{`${p.pays} sur 100`}</GrosChiffre>
      <p className={prix.periode}>
        enfants de 6 mois à 4 ans avaient le palu quand on les a testés. En ville{INSECABLE}: {p.ville}. Au village{INSECABLE}: {p.village}.
      </p>
    </div>
    <Parts titre="Enfants qui ont le palu, par district" lignes={p.districts} max={50} ecrire={enPart} />
    <Preuve p={p} />
  </Bloc3D>
);

const PaluPays = ({ s: { palu_pays: p } }: { s: SeSoigner }) => (
  <Bloc3D id="palu-pays" fond="#4a3b56" encre="#ffffff" flex="1 0 auto" rang={1}>
    <h2>Le palu dans le pays, en {p.debut}</h2>
    <Faits
      lignes={[
        [`Cas pour 1${INSECABLE}000 habitants`, nombre(p.cas)],
        ['Consultations pour un palu', `${p.consultations} sur 100`],
        ['Dorment sous une moustiquaire', `${enPart(p.moustiquaires.apres)}, contre ${p.moustiquaires.avant} en 2021`],
        ["Morts, selon le ministère", nombre(p.morts.apres)],
        ["Morts, selon le programme palu", nombre(p.autre_bilan)],
      ]}
    />
    <p>Les deux bilans de morts ne sont pas d'accord. Nous donnons les deux.</p>
    <Preuve p={p} />
  </Bloc3D>
);

const Cmu = ({ s: { cmu: c } }: { s: SeSoigner }) => (
  <Bloc3D id="cmu" fond="#0f7a4c" encre="#ffffff" flex="1 0 auto" rang={2}>
    <h2>Qui a la CMU{INSECABLE}?</h2>
    <div className={population.total}>
      <GrosChiffre taille={44}>{`${nombre(c.inscrits / 1e6, 1)} millions`}</GrosChiffre>
      <p className={prix.periode}>d'inscrits, soit {c.part} habitants sur 100, selon l'État.</p>
    </div>
    <NotreCalcul p={c}>
      {nombre(c.soignes)} personnes se sont déjà soignées avec{INSECABLE}: {Math.round((c.soignes / c.inscrits) * 100)} inscrits sur 100. Être inscrit ne suffit pas, il faut la carte et payer chaque mois.
    </NotreCalcul>
  </Bloc3D>
);

const Vaccins = ({ s: { vaccins: v, vaccin_palu: n } }: { s: SeSoigner }) => (
  <Bloc3D id="vaccins" fond="#1f57a4" encre="#ffffff" flex="1 1 100%" rang={0}>
    <h2>Les vaccins des bébés</h2>
    <div className={famille.deux}>
      <div>
        <div className={population.total}>
          <GrosChiffre taille={60}>{`${v.base} sur 100`}</GrosChiffre>
          <p className={prix.periode}>enfants de 1 an avaient tous les vaccins de base en {v.debut}.</p>
        </div>
        <Parts titre="Enfants avec les vaccins de base, par enquête" lignes={v.annees.map((a) => ({ nom: String(a.annee), part: a.part, repere: String(a.annee) === v.debut }))} max={100} ecrire={enPart} />
        <h3 className={famille.titre}>Le nouveau vaccin contre le palu</h3>
        <Faits
          lignes={[
            ['Les doses', String(n.mois.length)],
            ["L'âge", `${n.mois.slice(0, -1).join(', ')} et ${n.mois.at(-1)} mois`],
            ['Où', `les ${n.districts} districts de santé, depuis juillet 2025`],
          ]}
        />
        <Preuve p={n} />
      </div>
      <div>
        <h3>Tous les vaccins prévus, par district</h3>
        <Parts titre="Enfants avec tous les vaccins prévus, par district" lignes={v.districts} max={50} ecrire={enPart} />
        <p>
          Dans tout le pays{INSECABLE}: {v.complet} sur 100. {v.aucun} sur 100 n'ont reçu aucun vaccin.
        </p>
      </div>
    </div>
    <Preuve p={v} />
  </Bloc3D>
);

const Garde = ({ s: { garde: g } }: { s: SeSoigner }) => (
  <Bloc3D id="garde" fond="#f5b32a" encre="#2b1a2e" flex="1 0 auto" rang={3}>
    <h2>La pharmacie de garde</h2>
    <p>
      Ouverte jour et nuit, du {g.debut_semaine} au {g.fin_semaine}. La semaine d'après, c'est une autre. L'union des pharmaciens fait la liste.
    </p>
    <Preuve p={g} />
  </Bloc3D>
);

export const Prevention = ({ s }: { s: SeSoigner }) => (
  <>
    <div className={prix.caisses}>
      <PaluEnfants s={s} />
      <div className={famille.pile}>
        <PaluPays s={s} />
        <Cmu s={s} />
        <Garde s={s} />
      </div>
    </div>
    <div className={prix.caisses}>
      <Vaccins s={s} />
    </div>
  </>
);
