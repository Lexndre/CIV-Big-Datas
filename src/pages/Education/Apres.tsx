import { useParametre } from '../../app/useParametre';
import { INSECABLE } from '../../contenu/format';
import type { Education } from '../../data/types';
import { entre } from '../../domaines/famille';
import { francs, nombre } from '../../domaines/outils';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import { Choix, Faits } from '../Culture/Faits';
import famille from '../Famille/Famille.module.css';
import { NotreCalcul } from '../NotreCalcul';
import population from '../Population/Population.module.css';
import { Preuve } from '../Preuve';
import prix from '../Prix/Prix.module.css';

function Universite({ universite: u }: Education) {
  const [voulu, choisir] = useParametre('etude');
  const niveau = u.niveaux.find((n) => n.id === voulu) ?? u.niveaux[0]!;
  return (
    <Bloc3D id="universite" fond="#6d3a83" encre="#ffffff" flex="1.4 1 460px" rang={0}>
      <h2>Aller à l'université</h2>
      <Choix nom="Tes études" options={u.niveaux} choisi={niveau.id} choisir={choisir} />
      <div className={population.total} aria-live="polite">
        <GrosChiffre taille={60}>{francs(niveau.inscription)}</GrosChiffre>
        <p className={prix.periode}>par an pour s'inscrire dans le public, si l'État t'y a envoyé.</p>
      </div>
      <h3 className={famille.titre}>Ce que la faculté ajoute</h3>
      <Faits
        lignes={[
          ...u.faculte.map((f) => [f.nom, entre(f.prix)] as const),
          ['Dans une école privée, par an', entre(u.prive)],
          ['La bourse, si tu l\u2019as', `${francs(niveau.bourse / 12)} par mois`],
        ]}
      />
      <NotreCalcul p={u}>
        Avec la bourse, une fois l'inscription payée, il reste {francs(niveau.bourse - niveau.inscription)} pour l'année. Environ {u.boursiers} étudiants sur 100 sont aidés.
      </NotreCalcul>
    </Bloc3D>
  );
}

const Technique = ({ technique: t }: Education) => (
  <Bloc3D id="technique" fond="#1b6f80" encre="#ffffff" flex="1 0 auto" rang={1}>
    <h2>Apprendre un métier à l'école</h2>
    <div className={population.total}>
      <GrosChiffre taille={48}>{nombre(t.eleves)}</GrosChiffre>
      <p className={prix.periode}>élèves dans le technique et le professionnel, en {t.debut}.</p>
    </div>
    <Faits
      lignes={[
        ['Établissements', nombre(t.etablissements)],
        ['Filles', `${nombre(t.filles)}, ${nombre((t.filles / t.eleves) * 100)}${INSECABLE}%`],
      ]}
    />
    <Preuve p={t} />
  </Bloc3D>
);

const Bourse = ({ bourse_scolaire: b }: Education) => (
  <Bloc3D id="bourse-scolaire" fond="#f5b32a" encre="#2b1a2e" flex="1 0 auto" rang={2}>
    <h2>La bourse au collège et au lycée</h2>
    <div className={population.total}>
      <GrosChiffre taille={48}>{francs(b.montant)}</GrosChiffre>
      <p className={prix.periode}>pour l'année. Ce montant n'a pas bougé depuis des dizaines d'années.</p>
    </div>
    <p>En avril 2026, l'État a dit avoir entendu la demande de l'augmenter, sans donner de date.</p>
    <Preuve p={b} />
  </Bloc3D>
);

export const Apres = (education: Education) => (
  <section id="apres" className={population.evolution}>
    <h2>Université, bourses et technique</h2>
    <div className={prix.caisses}>
      <Universite {...education} />
      <div className={famille.pile}>
        <Technique {...education} />
        <Bourse {...education} />
      </div>
    </div>
  </section>
);
