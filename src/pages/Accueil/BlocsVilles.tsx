import { useRef } from 'react';
import { BLOCS, CHIFFRES, HABITANTS_PAR_PERSONNAGE } from '../../contenu/accueil';
import { formater } from '../../contenu/format';
import { Bloc3D, GrosChiffre } from '../../ui/Bloc3D';
import styles from './BlocsVilles.module.css';
import { ChoixVille } from './ChoixVille';
import { Coeurs, FacadeBanque, FileAttente, Magasins } from './Illustrations';
import { useDejaVu } from './visibilite';

const { habitantsParPharmacieAbidjan, habitantsParPharmacieAilleurs, habitantsParGuichetAilleurs, proximiteSante, magasinsDeuxGroupes } = CHIFFRES;

const personnages = (habitants: number) => Math.round(habitants / HABITANTS_PAR_PERSONNAGE);

export function BlocsVilles() {
  const blocs = useRef<HTMLDivElement>(null);
  const vu = useDejaVu(blocs);
  return (
    <section id="chez-toi" className={styles.section}>
      <div className={styles.contenu}>
        <h2 className={styles.titre}>{BLOCS.titre}</h2>
        <div ref={blocs} className={`${styles.blocs} ${vu ? '' : 'attente'}`}>
          <Bloc3D fond="#0f7a4c" encre="#ffffff" flex="999 1 560px" rang={0} titre={BLOCS.ville.titre}>
            <ChoixVille />
          </Bloc3D>
          <Bloc3D fond="#1f57a4" encre="#ffffff" flex="1 1 320px" rang={1} titre={BLOCS.sante.titre}>
            <GrosChiffre taille={92}>{BLOCS.sante.chiffre}</GrosChiffre>
            <p className={styles.suite}>{BLOCS.sante.texte}</p>
            <Coeurs pleins={Math.round(proximiteSante.valeur / 10)} />
          </Bloc3D>
          <Bloc3D fond="#f4e3bf" encre="#2b1a2e" flex="1.5 1 420px" rang={2} titre={BLOCS.pharmacie.titre}>
            <p className={styles.avant}>{BLOCS.pharmacie.abidjan}</p>
            <GrosChiffre taille={58}>{formater(habitantsParPharmacieAbidjan.valeur)}</GrosChiffre>
            <FileAttente nombre={personnages(habitantsParPharmacieAbidjan.valeur)} />
            <p className={`${styles.avant} ${styles.ailleurs}`}>{BLOCS.pharmacie.ailleurs}</p>
            <GrosChiffre taille={58}>{formater(habitantsParPharmacieAilleurs.valeur)}</GrosChiffre>
            <FileAttente nombre={personnages(habitantsParPharmacieAilleurs.valeur)} />
            <p className={styles.note}>{BLOCS.pharmacie.note}</p>
          </Bloc3D>
          <Bloc3D fond="#f5b32a" encre="#2b1a2e" flex="1 1 270px" rang={3} titre={BLOCS.banque.titre}>
            <p className={styles.avant}>{BLOCS.banque.avant}</p>
            <GrosChiffre taille={72}>{formater(habitantsParGuichetAilleurs.valeur)}</GrosChiffre>
            <p className={styles.suite}>{BLOCS.banque.apres}</p>
            <div className={styles.enBas}>
              <FacadeBanque />
            </div>
          </Bloc3D>
          <Bloc3D fond="#c43f18" encre="#ffffff" flex="1 1 270px" rang={4} titre={BLOCS.supermarche.titre}>
            <GrosChiffre taille={66}>{BLOCS.supermarche.chiffre}</GrosChiffre>
            <p className={styles.suite}>{BLOCS.supermarche.texte}</p>
            <Magasins pleins={magasinsDeuxGroupes.valeur} />
          </Bloc3D>
        </div>
      </div>
    </section>
  );
}
