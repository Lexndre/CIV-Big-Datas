/** Se soigner : les tarifs, l'attente, le trajet et ce qu'on fait sans docteur. */
import { INSECABLE } from '../contenu/format';
import type { NiveauDeSoin, PreuvePrix, SeSoigner } from '../data/types';
import type { ChiffreDePage } from './catalogue';
import { entre } from './famille';
import { enPart, francs, nombre } from './outils';

export const VISITES = [
  { id: 'generaliste', nom: 'Un médecin' },
  { id: 'specialiste', nom: 'Un spécialiste' },
  { id: 'urgences', nom: 'Les urgences' },
] as const;
export type IdVisite = (typeof VISITES)[number]['id'];

/** Le tarif de la visite, et ce que paie une personne assurée à la CMU. null : cette visite n'existe pas à ce niveau. */
export function visite(niveau: NiveauDeSoin, quoi: IdVisite, part: number): { tarif: number; assure: number } | null {
  const tarif = niveau[quoi];
  return tarif === null ? null : { tarif, assure: Math.round((tarif * part) / 100) };
}

/** Parmi celles et ceux qui sont allés à l'hôpital public. Les réponses de l'enquête comptent tous les adultes. */
export const parmi = (part: number, alles: number): number => Math.round((part / alles) * 100);

export const attenduLongtemps = ({ une_deux, quelques, souvent }: SeSoigner['attente']['longtemps']): number => une_deux + quelques + souvent;

const sansAccent = (nom: string) => nom.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll(' ', '-');

export function listeSeSoigner(s: SeSoigner): ChiffreDePage[] {
  const ligne = (id: string, nom: string, valeur: string, detail: string, mots: string, lien: string, preuve: PreuvePrix, plus: Partial<ChiffreDePage> = {}): ChiffreDePage => ({ id, nom, valeur, detail: detail.replaceAll(' :', `${INSECABLE}:`), mots: `santé soin hôpital ${mots}`, lien, sorte: 'Petite donnée', date: preuve.debut, preuve, ...plus });
  const adultes = 'des adultes, dans tout le pays, en un an';
  const { attente: a, maternite: m } = s;
  return [
    ...s.public.niveaux.flatMap((n) =>
      VISITES.flatMap((v) => {
        const prix = visite(n, v.id, s.public.part);
        return prix ? [ligne(`public-${n.id}-${v.id}`, `${v.nom}, ${n.nom}`, francs(prix.tarif), `le tarif public. Avec la CMU : ${francs(prix.assure)}`, 'consultation médecin docteur tarif prix public cmu chu chr', `?niveau=${n.id}&visite=${v.id}#public`, s.public, { sorte: 'Tarif officiel' })] : [];
      }),
    ),
    ...s.prive.soins.map((x) => ligne(`prive-${x.id}`, `${x.nom}, dans le privé`, entre(x.prix), `à ${s.prive.commune}, le tarif affiché par l'hôpital`, 'clinique privé consultation prix tarif', '#prive', s.prive, { sorte: 'Prix relevé' })),
    ...s.cliniques.soins.map((x) => ligne(`clinique-${x.id}`, `${x.nom}, en clinique`, francs(x.jour), `le barème de 2019 pour les assurés. La nuit et le dimanche : ${francs(x.nuit)}`, 'clinique privé consultation prix tarif', '#prive', s.cliniques, { sorte: 'Prix relevé' })),
    ligne('accouchement-public', 'Accoucher dans le public', 'Gratuit', 'accouchement et kit, sans les autres médicaments', 'accouchement maternité naissance bébé sage-femme', '#accoucher', s.public, { sorte: 'Tarif officiel' }),
    ligne('maternite', 'Naissances dans un centre de santé', enPart(m.pays), `des naissances. À la maison : ${enPart(m.maison)}`, 'accouchement maternité naissance bébé', '#accoucher', m),
    ...m.districts.map((d) => ligne(`maternite-${sansAccent(d.nom)}`, `Naissances dans un centre de santé, ${d.nom}`, enPart(d.part), 'des naissances du district', 'accouchement maternité naissance district', '#accoucher', m)),
    ligne('palu', "Ce qu'une famille paie pour un palu", entre(s.palu.episode), 'selon des familles de trois régions, malgré les soins gratuits', 'paludisme palu fièvre traitement coût', '#palu', s.palu, { sorte: 'Prix relevé' }),
    ...s.tests.liste.map((t) => ligne(`test-${t.id}`, `Test en pharmacie, ${t.nom}`, entre(t.prix), `un ordre de prix. Le résultat en ${t.minutes} min`, 'analyse examen dépistage pharmacie test', '#tests', s.tests, { sorte: 'Prix relevé' })),
    ligne('attente', "Ont attendu longtemps à l'hôpital public", `${parmi(attenduLongtemps(a.longtemps), a.alles)}${INSECABLE}%`, 'des personnes qui y sont allées dans l’année', 'attente file queue', '#attente', a, { sorte: 'Notre calcul' }),
    ligne('attente-cher', "Ont trouvé l'hôpital public trop cher", `${parmi(a.cher, a.alles)}${INSECABLE}%`, 'des personnes qui y sont allées dans l’année, une fois ou plus', 'coût cher prix', '#attente', a, { sorte: 'Notre calcul' }),
    ligne('manque', 'Ont manqué de soins ou de médicaments', enPart(100 - s.manque.jamais), `${adultes}, une fois ou plus`, 'manque médicaments', '#manque', s.manque),
    ...s.trajet.parts.map((t, i) => ligne(`trajet-${i}`, `Le centre de santé est à ${t.nom.toLowerCase().replace(/^une /, 'une ')}`, enPart(t.part), 'des femmes de 15 à 49 ans', 'trajet distance loin', '#trajet', s.trajet)),
    ligne('antibiotiques', 'Antibiotiques achetés sans ordonnance', enPart(s.antibiotiques.sans), `de ${nombre(s.antibiotiques.achats)} achats vus dans des pharmacies d'Abidjan, étude de 2010`, 'automédication pharmacie ordonnance', '#sans-docteur', s.antibiotiques),
    ligne('palu-enfants', 'Enfants qui ont le palu', enPart(s.palu_enfants.pays), 'des enfants de 6 mois à 4 ans, au moment de l’enquête', 'paludisme palu fièvre moustique enfant', '#palu-enfants', s.palu_enfants, { sorte: 'Chiffre clé' }),
    ...s.palu_enfants.districts.map((d) => ligne(`palu-enfants-${sansAccent(d.nom)}`, `Enfants qui ont le palu, ${d.nom}`, enPart(d.part), 'des enfants de 6 mois à 4 ans du district', 'paludisme palu district région', '#palu-enfants', s.palu_enfants)),
    ligne('palu-cas', 'Cas de palu en un an', `${nombre(s.palu_pays.cas)} pour 1${INSECABLE}000 habitants`, `et ${s.palu_pays.consultations} consultations sur 100`, 'paludisme palu', '#palu-pays', s.palu_pays),
    ligne('vaccins', 'Enfants avec les vaccins de base', enPart(s.vaccins.base), "des enfants de 1 an, à l'enquête de 2021", 'vaccin vaccination bébé rougeole bcg polio carnet', '#vaccins', s.vaccins, { sorte: 'Chiffre clé' }),
    ...s.vaccins.districts.map((d) => ligne(`vaccins-${sansAccent(d.nom)}`, `Enfants avec tous leurs vaccins, ${d.nom}`, enPart(d.part), 'des enfants de 1 an du district', 'vaccin vaccination bébé district région', '#vaccins', s.vaccins)),
    ligne('vaccin-palu', 'Vaccin contre le palu', `${s.vaccin_palu.mois.length} doses`, `à ${s.vaccin_palu.mois.join(', ')} mois`, 'vaccin paludisme bébé r21', '#vaccins', s.vaccin_palu),
    ligne('cmu-inscrits', 'Inscrits à la CMU', nombre(s.cmu.inscrits), `soit ${enPart(s.cmu.part)} des habitants, selon l'État`, 'couverture maladie universelle assurance cnam enrôlés', '#cmu', s.cmu, { sorte: 'Chiffre clé' }),
    ligne('cmu-soignes', 'Soignés avec la CMU', nombre(s.cmu.soignes), `personnes depuis ${s.cmu.depuis}`, 'couverture maladie universelle assurance cnam', '#cmu', s.cmu),
    ligne('garde', 'Pharmacie de garde', 'Jour et nuit', `du ${s.garde.debut_semaine} au ${s.garde.fin_semaine}, à tour de rôle`, 'pharmacie garde nuit dimanche ouverte', '#garde', s.garde),
    ligne('tradipraticiens', 'Tradipraticiens recensés', nombre(s.plantes.praticiens), 'par le programme national de médecine traditionnelle, environ', 'plantes médecine traditionnelle guérisseur indigénat', '#sans-docteur', s.plantes),
  ];
}
