import { use } from 'react';
import { INSECABLE } from '../../contenu/format';
import { charger } from '../../data/chargement';
import type { Telephone } from '../../data/types';
import { comptesEcrits } from '../../domaines/telephone';
import { Bloc3D } from '../../ui/Bloc3D';
import marche from '../Marche/Marche.module.css';
import { PageSujet, Rangee } from '../PageSujet';
import { Parts } from '../Parts';
import { Preuve } from '../Preuve';
import { sourcesDesMedias } from '../sources';

let lecture: Promise<Telephone> | null = null;
const lire = () => (lecture ??= charger('telephone'));

const Reseaux = ({ reseaux }: Pick<Telephone, 'reseaux'>) => (
  <Bloc3D id="reseaux" fond="#6d3a83" encre="#ffffff" flex="1 1 100%" rang={0}>
    <h2>Facebook loin devant</h2>
    <p className={marche.resume}>Comptes que chaque réseau dit pouvoir toucher, fin 2026</p>
    <Parts titre="Comptes par réseau social" lignes={reseaux.liste.map((r) => ({ nom: r.nom, part: r.comptes }))} max={reseaux.liste[0]!.comptes} ecrire={comptesEcrits} />
    <p>Une personne peut avoir plusieurs comptes. TikTok, WhatsApp et YouTube{INSECABLE}: n.d.</p>
    <Preuve p={reseaux} />
  </Bloc3D>
);

export default function Medias() {
  const { reseaux } = use(lire());
  return (
    <PageSujet
      id="medias"
      titre={`Que regarde, écoute et lit le pays${INSECABLE}?`}
      phrase="Les réseaux sociaux, la télé, la radio et les journaux."
      sommaire={[
        ['reseaux', 'Les réseaux'],
        ['chaque-jour', 'Chaque jour'],
        ['tele', 'La télé'],
        ['radio', 'La radio'],
        ['journaux', 'Les journaux'],
        ['createurs', 'Publier'],
      ]}
      voisines={['telephone', 'musique', 'elections']}
      methode={null}
      sources={sourcesDesMedias(reseaux)}
    >
      <Rangee>
        <Reseaux reseaux={reseaux} />
      </Rangee>
    </PageSujet>
  );
}
