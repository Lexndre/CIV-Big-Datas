import { use } from 'react';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import famille from '../Famille/Famille.module.css';
import { PageSujet, Rangee } from '../PageSujet';
import { sourcesDesEtudes } from '../sources';
import { Bourse, Technique, Universite } from './Apres';
import { BourseDuMois } from './BourseDuMois';
import { Lire } from './Ecoles';

const preparer = async () => ({ education: await charger('education'), ecoles: await charger('ecoles'), cout: await charger('cout-de-la-vie') });
let lecture: ReturnType<typeof preparer> | null = null;
const lire = () => (lecture ??= preparer());

export default function Etudes() {
  const { education: donnees, ecoles, cout } = use(lire());
  return (
    <PageSujet
      id="etudes"
      titre={`Étudier ou apprendre un métier, à quel prix${INSECABLE}?`}
      phrase={"Les frais de l'université, les bourses, l'enseignement technique, et savoir lire à tout âge."}
      sommaire={[
        ['universite', "L'université"],
        ['bourse', 'La bourse'],
        ['technique', 'Le technique'],
        ['bourse-scolaire', 'La bourse scolaire'],
        ['lire', 'Lire et écrire'],
      ]}
      voisines={['education', 'travail', 'cout-de-la-vie']}
      methode={
        <>
          <p>
            <b>L'université</b>{INSECABLE}: les frais viennent d'un guide de 2026, qui suit le barème du ministère. La presse et un ancien barème donnent d'autres montants pour ceux que l'État n'a pas orientés, et pour les étrangers. Les bourses viennent d'un guide de 2025. Vérifie auprès de ton université avant de payer.
          </p>
          <p>
            <b>Le technique</b>{INSECABLE}: l'annuaire du ministère pour 2024-2025, présenté en août 2026. Le détail par région n'est pas encore en ligne.
          </p>
          <p>
            <b>Savoir lire et écrire</b>{INSECABLE}: d'après les recensements de 1988, 1998 et 2021.
          </p>
          <p>
            <b>La bourse, par mois</b>{INSECABLE}: le prix de la chambre en cité date de 2013, nous n'avons pas trouvé plus récent.
          </p>
        </>
      }
      sources={sourcesDesEtudes(donnees, ecoles, cout)}
    >
      <Rangee>
        <Universite {...donnees} />
        <div className={famille.pile}>
          <BourseDuMois cout={cout} universite={donnees.universite} />
          <Bourse {...donnees} />
        </div>
      </Rangee>
      <Rangee>
        <Technique {...donnees} />
        <Lire {...ecoles} />
      </Rangee>
    </PageSujet>
  );
}
