/** Lignes, internet, forfaits, argent mobile et réseau : une liste à plat pour la recherche et le catalogue, et les mots expliqués. */
import { INSECABLE } from '../contenu/format';
import type { Forfait, PreuvePrix, ServiceTelecom, Telephone } from '../data/types';
import type { ChiffreDePage } from './catalogue';
import { enPart, francs, nombre } from './outils';
import { derniereAnnee } from './nature';

/** Les mots difficiles de la page, avec une phrase de tous les jours. */
export const MOTS = [
  { id: 'mot-operateur', nom: 'Opérateur', texte: "L'entreprise qui te donne le réseau. Pour le mobile, il y en a trois\u00a0: Orange, MTN et Moov Africa." },
  { id: 'mot-ligne-mobile', nom: 'Ligne mobile', texte: 'Une puce qui marche. Une personne avec deux puces compte pour deux lignes.' },
  { id: 'mot-gigaoctet', nom: 'Mégaoctet et gigaoctet', texte: "Ils mesurent ce que tu utilises d'internet. Un gigaoctet (Go) vaut 1\u00a0000 mégaoctets (Mo)." },
  { id: 'mot-forfait', nom: 'Forfait internet', texte: "Une quantité d'internet payée d'avance, à finir avant une date. Après, ce qui reste est souvent perdu." },
  { id: 'mot-2g-3g-4g-5g', nom: '2G, 3G, 4G, 5G', texte: "Les âges du réseau mobile. Plus le chiffre est grand, plus c'est rapide. Il faut un téléphone et une puce qui vont avec." },
  { id: 'mot-fibre', nom: 'Fibre optique', texte: 'Un fil de verre fin comme un cheveu. La lumière y porte internet, très vite, jusque chez toi.' },
  { id: 'mot-debit', nom: 'Débit', texte: "La vitesse d'internet, en mégabits par seconde (Mb/s). À 60\u00a0Mb/s, une chanson arrive en moins d'une seconde." },
  { id: 'mot-satellite', nom: 'Internet par satellite', texte: "Une antenne sur le toit parle à des satellites. C'est utile là où il n'y a ni fibre ni bon réseau." },
  { id: 'mot-argent-mobile', nom: 'Argent mobile (mobile money)', texte: "De l'argent gardé dans ton téléphone, sans compte en banque. Tu peux l'envoyer, payer et retirer." },
  { id: 'mot-compte-actif', nom: 'Compte actif', texte: "Un compte qui a servi il y a peu. Un compte ouvert puis oublié n'est pas compté." },
  { id: 'mot-smartphone', nom: 'Smartphone', texte: 'Un téléphone à écran tactile qui va sur internet et prend des applications.' },
  { id: 'mot-cable-sous-marin', nom: 'Câble sous-marin', texte: "Un gros fil posé au fond de la mer. Presque tout l'internet du pays arrive par là." },
] as const;

/** 30 391 540 → « 30,4 millions ». */
export const gros = (n: number): string => (n >= 1e9 ? `${nombre(n / 1e9, 1)}${INSECABLE}milliards` : n >= 2e6 ? `${nombre(n / 1e6, 1)}${INSECABLE}millions` : n >= 1e6 ? `${nombre(n / 1e6, 1)}${INSECABLE}million` : nombre(n));
export const comptesEcrits = (n: number): string => (n < 1e6 ? `${nombre(n)} comptes` : `${gros(n)} de comptes`);
export const volume = (go: number): string => (go < 1 ? `${nombre(go * 1000)}${INSECABLE}Mo` : `${nombre(go, 1)}${INSECABLE}Go`);
export const signe = (n: number, ecrire: (n: number) => string): string => `${n < 0 ? '−' : '+'}${INSECABLE}${ecrire(Math.abs(n))}`;

/** Le total d'un service, son progrès en un an, et qui a gagné le plus de monde. */
export function resumerService({ total, avant, operateurs }: ServiceTelecom) {
  const rang = operateurs.filter((o) => o.id !== 'autres');
  const premier = rang.toSorted((a, b) => b.nombre - a.nombre)[0]!;
  const progres = rang.toSorted((a, b) => b.nombre - b.avant - (a.nombre - a.avant))[0]!;
  return { hausse: (total / avant - 1) * 100, premier, part: (premier.nombre / total) * 100, progres, gagnes: progres.nombre - progres.avant };
}

/** Ce qu'on suit d'une année à l'autre, face au monde. */
export const MESURES = [
  { id: 'lignes', nom: 'Les lignes mobiles', titre: 'Lignes mobiles pour 100 habitants', unite: 'lignes mobiles pour 100 habitants', decimales: 0, bornes: [0, 200], reperes: [0, 100, 200] },
  { id: 'en_ligne', nom: 'Les gens en ligne', titre: 'Habitants qui utilisent internet, sur 100', unite: 'habitants sur 100 utilisent internet', decimales: 0, bornes: [0, 100], reperes: [0, 50, 100] },
  { id: 'maison', nom: 'Internet à la maison', titre: 'Abonnements fixes pour 100 habitants', unite: 'abonnements fixes pour 100 habitants', decimales: 1, bornes: [0, 25], reperes: [0, 10, 20] },
  { id: 'fixe', nom: 'Le téléphone fixe', titre: 'Téléphones fixes pour 100 habitants', unite: 'téléphones fixes pour 100 habitants', decimales: 1, bornes: [0, 20], reperes: [0, 10, 20] },
] as const;
export type Mesure = (typeof MESURES)[number];

/** Les quatre questions de l'enquête, posées aux femmes et aux hommes de 15 à 49 ans. */
export const QUESTIONS = [
  { id: 'smartphone', nom: 'Un smartphone', titre: 'Ont un smartphone' },
  { id: 'telephone', nom: 'Un téléphone', titre: 'Ont un téléphone à eux' },
  { id: 'internet', nom: 'Internet', titre: "Sont allés sur internet dans l'année" },
  { id: 'argent', nom: "L'argent mobile", titre: 'Envoient ou paient par téléphone' },
] as const;

export const DUREES = [
  { id: 'jours', nom: '1 à 3 jours', max: 3, budget: 500 },
  { id: 'semaine', nom: 'Une semaine', max: 10, budget: 1000 },
  { id: 'mois', nom: 'Un mois', max: 30, budget: 5000 },
] as const;
export type Duree = (typeof DUREES)[number];

const dureeDe = (f: Forfait): Duree => DUREES.find((d) => f.jours <= d.max)!;
export const forfaitsDe = (liste: readonly Forfait[], duree: Duree): Forfait[] => liste.filter((f) => dureeDe(f) === duree);

/** Le plus gros forfait qu'on peut s'offrir. À volume égal, le moins cher. null : rien à ce prix. */
export const meilleur = (liste: readonly Forfait[], budget: number): Forfait | null => liste.filter((f) => f.prix <= budget).toSorted((a, b) => b.go - a.go || a.prix - b.prix)[0] ?? null;

export const jours = (n: number): string => `${n}${INSECABLE}jour${n > 1 ? 's' : ''}`;

/** Les frais d'un envoi, au franc près. null : les sources se contredisent. */
export const frais = (montant: number, taux: number | null): number | null => (taux === null ? null : Math.round((montant * taux) / 100));

/** Par mois, pour une ligne ou un abonnement : trois mois de trafic partagés entre tous. */
export function parMois({ usages, operateurs }: Telephone) {
  const de = (id: string) => operateurs.services.find((s) => s.id === id)!.total;
  return {
    minutes: usages.minutes / 3 / de('mobile'),
    sms: usages.sms / 3 / de('mobile'),
    goMobile: usages.go_mobile / 3 / de('internet'),
    goMaison: usages.go_maison / 3 / de('maison'),
    depense: usages.recettes_mobile / 3 / de('mobile'),
  };
}

/** 93 → « 1 h 33 ». */
export const duree = (minutes: number): string => {
  const m = Math.round(minutes);
  return m < 60 ? `${m}${INSECABLE}min` : `${Math.floor(m / 60)}${INSECABLE}h${INSECABLE}${String(m % 60).padStart(2, '0')}`;
};

export function listeTelephone(t: Telephone): ChiffreDePage[] {
  const { operateurs, wave, gens, forfaits, transferts, comptes, couverture, cinq_g, cables, debit, usages, reseaux, numeros } = t;
  const donnee = (id: string, nom: string, valeur: string, detail: string, mots: string, lien: string, date: string, preuve: PreuvePrix, sorte: ChiffreDePage['sorte'] = 'Petite donnée'): ChiffreDePage => ({ id: `telephone-${id}`, nom, valeur, detail, mots, lien, sorte, date, preuve });
  const mois = parMois(t);
  const estime = "calculé d'après l'ARTCI, juillet à septembre 2026";
  return [
    ...operateurs.services.map((s) => donnee(`service-${s.id}`, `${s.nom}, total du pays`, gros(s.total), `${s.unite} fin septembre 2026`, 'téléphone abonnés puces clients nombre artci', `?service=${s.id}#operateurs`, operateurs.debut, operateurs, 'Chiffre clé')),
    ...operateurs.services.flatMap((s) => s.operateurs.map((o) => donnee(`${s.id}-${o.id}`, `${o.nom}, ${s.nom.replace(/^Le |^L'/, '').toLowerCase()}`, gros(o.nombre), `${s.unite}, soit ${enPart((o.nombre / s.total) * 100)} du total`, 'téléphone opérateur abonnés clients part de marché', `?service=${s.id}#operateurs`, operateurs.debut, operateurs))),
    donnee('wave', 'Wave, comptes ouverts', `plus de ${gros(wave.comptes)}`, "annoncé par l'entreprise, non vérifié", 'argent mobile money', '?service=argent#operateurs', wave.debut, wave),
    ...MESURES.map((m) => {
      const annee = derniereAnnee(t[m.id]);
      return donnee(`mesure-${m.id}`, `${m.titre}, ${annee}`, nombre(t[m.id].valeurs.at(-1)!, 1), 'moyenne du pays', 'téléphone internet connexion taux pénétration', `?mesure=${m.id}#annees`, String(annee), t[m.id], 'Chiffre clé');
    }),
    ...gens.lieux.flatMap((l) => QUESTIONS.map((q) => donnee(`gens-${l.id}-${q.id}`, `${q.titre}, ${l.nom}`, `${nombre(l[q.id][0])} femmes et ${nombre(l[q.id][1])} hommes sur 100`, 'de 15 à 49 ans, en 2021', 'téléphone équipement femmes hommes région district', `?lieu=${l.id}&question=${q.id}#gens`, gens.debut, gens))),
    ...forfaits.flatMap((o) => o.liste.map((f) => donnee(`forfait-${o.id}-${f.prix}-${f.go * 1000}`, `Forfait ${o.nom}, ${volume(f.go)}`, francs(f.prix), `${jours(f.jours)}${f.note ? `, ${f.note}` : ''}`, 'internet pass prix tarif data', `?duree=${dureeDe(f).id}#forfaits`, o.debut, o, 'Prix relevé'))),
    ...transferts.liste.map((s) => donnee(`frais-${s.id}`, `Frais ${s.nom}`, s.envoi === null || s.retrait === null ? 'n.d.' : `${s.envoi}${INSECABLE}% à l'envoi, ${s.retrait}${INSECABLE}% au retrait`, 'dans le pays, entre deux comptes du même service', 'argent mobile money transfert envoyer retirer tarif prix', '#transferts', transferts.debut, transferts, 'Prix relevé')),
    ...comptes.annees.map((a) => donnee(`comptes-${a.annee}`, `Adultes avec un compte, ${a.annee}`, enPart(a.part), `à la banque ou au téléphone. Femmes ${enPart(a.femmes)}, hommes ${enPart(a.hommes)}`, 'argent mobile money banque bancarisation', '#comptes', String(a.annee), comptes)),
    ...couverture.liste.map((c) => donnee(`couverture-${c.id}`, `Habitants couverts par la ${c.id.toUpperCase()}`, enPart(c.part), "chiffre de l'UIT pour 2024", 'réseau couverture antenne internet', '#couverture', couverture.debut, couverture)),
    donnee('5g', '5G en Côte d\'Ivoire', `${cinq_g.lieux.length} villes et localités`, `ouverte par ${cinq_g.operateur} le 11 décembre 2026`, `réseau internet rapide ${cinq_g.lieux.join(' ')}`, '#cinq-g', cinq_g.debut, cinq_g),
    donnee('fibre', 'Fibre optique posée dans le pays', `${nombre(cables.fibre_km)}${INSECABLE}km`, `contre ${nombre(cables.fibre_avant)}${INSECABLE}km un an plus tôt`, 'réseau câble internet', '#cables', cables.debut, cables, 'Chiffre clé'),
    donnee('debit', "Vitesse d'internet à la maison", `${nombre(debit.mbps, 1)}${INSECABLE}Mb/s`, 'la moitié des connexions va plus vite', 'débit rapide connexion mbps speedtest', '#cables', debit.debut, debit),
    donnee('appels', 'Appels par ligne mobile en un mois', duree(mois.minutes), estime, 'téléphone minutes voix', '#usages', usages.debut, usages, 'Notre calcul'),
    donnee('sms', 'SMS par ligne mobile en un mois', nombre(mois.sms), estime, 'téléphone messages texto', '#usages', usages.debut, usages, 'Notre calcul'),
    donnee('go-mobile', 'Internet mobile utilisé en un mois', volume(mois.goMobile), `par abonnement, ${estime}`, 'data gigaoctets consommation', '#usages', usages.debut, usages, 'Notre calcul'),
    donnee('go-maison', 'Internet utilisé à la maison en un mois', volume(Math.round(mois.goMaison)), `par abonnement, ${estime}`, 'data gigaoctets consommation box fibre', '#usages', usages.debut, usages, 'Notre calcul'),
    donnee('depense', 'Dépense par ligne mobile en un mois', francs(Math.round(mois.depense / 10) * 10), `hors taxes, ${estime}`, 'téléphone budget prix crédit', '#usages', usages.debut, usages, 'Notre calcul'),
    donnee('secteur', 'Chiffre d\'affaires des télécoms', `${gros(usages.secteur)} F`, 'en trois mois, de juillet à septembre 2026', 'téléphone argent entreprises économie', '#usages', usages.debut, usages),
    ...reseaux.liste.map((r) => donnee(`reseau-${r.id}`, `${r.nom} en Côte d'Ivoire`, comptesEcrits(r.comptes), 'fin 2026, un compte n\'est pas toujours une personne', 'réseau social utilisateurs', '#reseaux', reseaux.debut, reseaux)),
    ...numeros.liste.map((n) => donnee(`debut-${n.debut}`, `Numéro qui commence par ${n.debut}`, n.operateur, n.mobile ? 'une ligne mobile' : 'une ligne fixe', 'téléphone préfixe indicatif opérateur', '#numeros', numeros.debut, numeros)),
  ];
}
