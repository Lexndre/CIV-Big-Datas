import { INSECABLE } from '../../contenu/format';
import type { Logement } from '../../data/types';
import { entre } from '../../domaines/famille';
import { francs } from '../../domaines/outils';
import { Bloc3D } from '../../ui/Bloc3D';
import marche from '../Marche/Marche.module.css';
import { Parts } from '../Parts';
import { Preuve } from '../Preuve';

export const Ailleurs = ({ ailleurs }: Logement) => (
  <Bloc3D id="ailleurs" fond="#1f57a4" encre="#ffffff" flex="1 1 380px" rang={1}>
    <h2>Louer hors d'Abidjan</h2>
    <p className={marche.resume}>Un deux-pièces, par mois.</p>
    <Parts titre="Loyers hors d'Abidjan" lignes={ailleurs.villes.map((v) => ({ nom: v.nom, part: v.loyer?.[1] ?? null, valeur: v.loyer ? entre(v.loyer) : 'n.d.' }))} max={150_000} ecrire={francs} />
    <p>C'est l'avis d'un guide pour ceux qui s'installent. Tu loues dans une de ces villes{INSECABLE}? Ton loyer nous intéresse.</p>
    <Preuve p={ailleurs} />
  </Bloc3D>
);
