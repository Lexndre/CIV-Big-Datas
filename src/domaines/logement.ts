/** Maison, loyers, terrains, courant et eau : une liste à plat pour la recherche et le catalogue, et les mots expliqués. */
import { INSECABLE } from '../contenu/format';
import type { CommuneALouer, FoyersDunLieu, Logement, PreuvePrix, PrixOfficiels, TerrainsDunLieu } from '../data/types';
import type { ChiffreDePage } from './catalogue';
import { entre } from './famille';
import { derniereAnnee } from './nature';
import { enPart, francs, nombre } from './outils';
import { gros } from './telephone';

/** Les mots difficiles de la page, avec une phrase de tous les jours. */
export const MOTS = [
  { id: 'mot-caution', nom: 'Caution', texte: "L'argent que le propriétaire garde pendant la location. Il te le rend à la fin, si tu laisses la maison en bon état." },
  { id: 'mot-avance', nom: 'Avance sur loyer', texte: 'Des mois de loyer payés avant d\'entrer. Deux mois d\'avance paient tes deux premiers mois.' },
  { id: 'mot-bail', nom: 'Bail', texte: 'Le contrat écrit entre le propriétaire et le locataire. Il dit le prix, la durée et qui répare quoi.' },
  { id: 'mot-location-vente', nom: 'Location-vente', texte: "Tu paies chaque mois comme un loyer. À la fin, la maison est à toi." },
  { id: 'mot-acd', nom: 'ACD', texte: "Arrêté de concession définitive. C'est le papier de l'État qui prouve qu'un terrain est à toi." },
  { id: 'mot-attestation-villageoise', nom: 'Attestation villageoise', texte: "Un papier donné par le village pour un terrain. Seul, il ne suffit pas à te rendre propriétaire devant l'État." },
  { id: 'mot-kilowattheure', nom: 'Kilowattheure (kWh)', texte: "Il mesure le courant que tu utilises. Un appareil de 1\u00a0000 watts allumé une heure prend 1\u00a0kWh." },
  { id: 'mot-watt', nom: 'Watt et mégawatt', texte: "Le watt dit la force d'un appareil. Un mégawatt (MW) vaut un million de watts\u00a0: on s'en sert pour les barrages." },
  { id: 'mot-delestage', nom: 'Délestage', texte: "On coupe un quartier, puis un autre, quand il n'y a pas assez de courant pour tous." },
  { id: 'mot-metre-cube', nom: 'Mètre cube', texte: "1\u00a0000 litres d'eau, soit une cinquantaine de bidons de 20 litres." },
  { id: 'mot-branchement', nom: 'Branchement', texte: "Le tuyau ou le fil qui relie ta maison au réseau. On le paie une fois, avant l'abonnement." },
  { id: 'mot-source-protegee', nom: 'Source protégée', texte: "Un robinet, une pompe ou un puits couvert, où la saleté n'entre pas facilement. L'eau n'y est pas toujours potable." },
] as const;

/** Ce qu'on demande à chaque foyer. */
export const QUESTIONS = [
  { id: 'courant', nom: 'Le courant', titre: 'Ont le courant' },
  { id: 'eau', nom: "L'eau chez soi", titre: "Ont l'eau chez eux" },
  { id: 'toilettes', nom: 'Les toilettes', titre: 'Ont des toilettes sûres' },
  { id: 'gaz', nom: 'Le gaz', titre: 'Cuisinent au gaz' },
  { id: 'bois', nom: 'Le bois', titre: 'Cuisinent au bois' },
  { id: 'tele', nom: 'La télé', titre: 'Ont une télé' },
  { id: 'frigo', nom: 'Le frigo', titre: 'Ont un frigo' },
  { id: 'carrelage', nom: 'Le carrelage', titre: 'Ont un sol carrelé' },
  { id: 'terre', nom: 'Le sol en terre', titre: 'Ont un sol en terre' },
] as const satisfies readonly { id: keyof Omit<FoyersDunLieu, 'id' | 'nom'>; nom: string; titre: string }[];

export const TAILLES = [
  { id: 'studio', nom: 'Un studio', budget: 60_000 },
  { id: 'deux', nom: 'Deux pièces', budget: 100_000 },
  { id: 'trois', nom: 'Trois pièces', budget: 150_000 },
] as const;
export type Taille = (typeof TAILLES)[number];

/** Les communes, de la moins chère à la plus chère. `possible` : le budget atteint le bas de la fourchette. */
export const louer = (communes: readonly CommuneALouer[], taille: Taille['id'], budget: number) =>
  communes.map((c) => ({ id: c.id, nom: c.nom, min: c[taille][0], max: c[taille][1], possible: budget >= c[taille][0] })).toSorted((a, b) => a.min - b.min || a.max - b.max);

/** « De 1 à 5 millions », ou « jusqu'à » quand le bas n'est pas connu. */
export const fourchette = (min: number | null, max: number): string => (min === null ? `jusqu'à ${gros(max)}${INSECABLE}F` : `de ${gros(min)} à ${gros(max)}${INSECABLE}F`);
export const prixDuTerrain = (t: TerrainsDunLieu, metres: number) => ({ min: t.min === null ? null : t.min * metres, max: t.max * metres, impots: t.impots === null ? null : t.impots * metres });

/** Le tarif général de 10 ampères, au premier prix : celui de la plupart des petits foyers. */
export const prixDuKwh = (prix: PrixOfficiels): number => prix.electricite.compteurs.find((c) => c.id === 'general-10')!.premiere;
/** Trente jours d'un appareil. */
export function coutAppareil(watts: number, heures: number, kwh: number) {
  const mois = (watts * heures * 30) / 1000;
  return { kwh: mois, francs: mois * kwh };
}

/** Ce qu'on suit d'une année à l'autre, face au monde. */
export const MESURES = [
  { id: 'courant', nom: 'Le courant', unite: 'habitants sur 100 ont le courant' },
  { id: 'eau', nom: "L'eau", unite: "habitants sur 100 ont une eau protégée à moins de 30 minutes" },
  { id: 'toilettes', nom: 'Les toilettes', unite: 'habitants sur 100 ont des toilettes sûres, pour leur foyer seul' },
  { id: 'cuisine', nom: 'La cuisine sans fumée', unite: "habitants sur 100 cuisinent au gaz ou à l'électricité" },
  { id: 'barrages', nom: 'La part des barrages', unite: "% de l'électricité du pays vient des barrages" },
] as const satisfies readonly { id: keyof Logement['evolution']; nom: string; unite: string }[];
export type Mesure = (typeof MESURES)[number];

/** Ce que chaque client de l'eau utilise en un jour, en litres. */
export const litresParJour = ({ facture, clients }: Logement['robinet']['zones'][number]): number => (facture * 1000) / clients / 365;

const COUPURE = 'coupure coupé électricité courant délestage panne cie';

export function listeLogement(l: Logement): ChiffreDePage[] {
  const { foyers, statut, manque, loyers, bail, terrains, courant, barrages, appareils, robinet, branchement, corvee, evolution, ailleurs, ciment, compteurs } = l;
  const donnee = (id: string, nom: string, valeur: string, detail: string, mots: string, lien: string, date: string, preuve: PreuvePrix, sorte: ChiffreDePage['sorte'] = 'Petite donnée'): ChiffreDePage => ({ id: `logement-${id}`, nom, valeur, detail, mots, lien, sorte, date, preuve });
  const elec = (id: string, nom: string, valeur: string, detail: string, date = courant.debut) => donnee(id, nom, valeur, detail, 'électricité courant énergie cie', '#courant', date, courant, 'Chiffre clé');
  return [
    ...foyers.lieux.flatMap((x) => QUESTIONS.map((q) => donnee(`foyers-${x.id}-${q.id}`, `${q.titre}, ${x.nom}`, `${nombre(x[q.id])} foyers sur 100`, 'enquête de 2021', 'maison équipement électricité eau potable cuisine district région', `?lieu=${x.id}&question=${q.id}#foyers`, foyers.debut, foyers))),
    donnee('proprietaires', 'Foyers propriétaires de leur logement', enPart(statut.proprietaires), 'au recensement de 2021', 'maison locataire', '#statut', statut.debut, statut, 'Chiffre clé'),
    ...statut.liste.map((s) => donnee(`statut-${s.nom}`, `${s.nom}, foyers`, `${s.ville} sur 100 en ville, ${s.village} au village`, 'au recensement de 2021', 'maison propriété location', '#statut', statut.debut, statut)),
    donnee('manque', 'Logements qui manquent dans le pays', `plus de ${nombre(manque.deficit)}`, "estimation de l'État", 'maison déficit crise', '#manque', manque.debut, manque, 'Estimation'),
    donnee('realises', 'Logements du programme présidentiel', `environ ${nombre(manque.realises)}`, `construits fin 2024, sur ${nombre(manque.objectif)} prévus pour ${manque.horizon}`, 'sociaux économiques maison', '#manque', manque.debut, manque),
    ...loyers.communes.flatMap((c) => TAILLES.map((t) => donnee(`loyer-${c.id}-${t.id}`, `Loyer à ${c.nom}, ${t.nom.toLowerCase()}`, `de ${nombre(c[t.id][0])} à ${francs(c[t.id][1])}`, 'par mois, prix demandés dans les annonces', 'louer location maison appartement prix chambre', `?taille=${t.id}#loyers`, loyers.debut, loyers, 'Estimation'))),
    donnee('bail-avance', "Avance et caution pour louer, au plus", `${bail.avance + bail.caution} mois de loyer`, `${bail.avance} mois d'avance et ${bail.caution} mois de caution`, 'location bail loi maison propriétaire locataire', '#bail', bail.debut, bail),
    ...terrains.lieux.map((t) => donnee(`terrain-${t.id}`, `Terrain à ${t.nom}, le mètre carré`, fourchette(t.min, t.max), t.impots === null ? "estimation d'une agence" : `estimation d'une agence. Pour les impôts\u00a0: ${francs(t.impots)}`, 'acheter lot parcelle prix foncier m2 maison', `?terrain=${t.id}#terrains`, terrains.debut, terrains, 'Estimation')),
    elec('production', 'Électricité produite en un an', `${nombre(courant.total)}${INSECABLE}GWh`, `dont ${nombre(courant.exporte)}${INSECABLE}GWh vendus aux voisins`),
    ...courant.production.map((p) => elec(`source-${p.nom}`, `Électricité, ${p.nom.toLowerCase()}`, enPart((p.gwh / courant.total) * 100), `${nombre(p.gwh)}${INSECABLE}GWh en 2025`)),
    elec('abonnes', "Abonnés à l'électricité", gros(courant.abonnes), 'en septembre 2026', '2026-09'),
    elec('localites', 'Localités où passe le réseau', enPart(courant.part_localites), `${nombre(courant.localites)} localités. Tous les foyers n'y sont pas branchés`, '2026-12'),
    elec('puissance', 'Puissance des centrales', `${nombre(courant.puissance)}${INSECABLE}MW`, 'en novembre 2026', '2026-11'),
    { ...elec('coupures-but', `Coupures de courant, prévu pour ${courant.coupures_but.annee}`, `${courant.coupures_but.heures} heures`, "par an, c'est l'objectif de l'État"), mots: COUPURE },
    { ...elec('coupures', 'Coupures de courant en un an', `${nombre(courant.coupures, 1)} heures`, `en moyenne, en 2025. C'était ${courant.coupures_2010} heures en 2010`), mots: COUPURE },
    elec('habitant', 'Électricité par habitant en un an', `${nombre(courant.par_habitant)}${INSECABLE}kWh`, `en 2024. Dans le monde\u00a0: ${nombre(courant.par_habitant_monde)}`, '2024'),
    ...barrages.liste.map((b) => donnee(`barrage-${b.nom}`, `Barrage de ${b.nom}`, `${b.mw}${INSECABLE}MW`, `sur le ${b.fleuve}, depuis ${b.annee}`, 'électricité hydraulique fleuve énergie', '#barrages', String(b.annee), barrages)),
    ...appareils.liste.map((a) => donnee(`appareil-${a.id}`, `${a.nom}, puissance`, `${nombre(a.watts)}${INSECABLE}watts`, 'ordre de grandeur', 'électricité consommation facture', `?appareil=${a.id}#appareils`, appareils.debut, appareils, 'Estimation')),
    ...robinet.zones.map((z) => donnee(`robinet-${z.id}`, `Clients de la SODECI, ${z.nom}`, nombre(z.clients), `fin 2025. L'eau vendue\u00a0: ${gros(z.facture)}${INSECABLE}m³ dans l'année`, 'eau potable robinet abonnés', `?zone=${z.id}#robinet`, robinet.debut, robinet, z.id === 'pays' ? 'Chiffre clé' : 'Petite donnée')),
    donnee('branchement', "Branchement à l'eau, avec compteur", francs(branchement.normal), `branchement aidé\u00a0: ${francs(branchement.social)}, sous conditions`, 'sodeci compteur robinet prix', '#corvee', branchement.debut, branchement, 'Prix relevé'),
    ...corvee.qui.map((q) => donnee(`corvee-${q.nom}`, `${q.nom} va chercher l'eau`, enPart(q.part), "des habitants qui n'ont pas l'eau chez eux", 'corvée puits pompe', '#corvee', corvee.debut, corvee)),
    ...ailleurs.villes.flatMap((v) => (v.loyer ? [donnee(`loyer-${v.id}`, `Loyer à ${v.nom}, deux pièces`, entre(v.loyer), "par mois, estimation d'un guide", 'louer location maison appartement', '#ailleurs', ailleurs.debut, ailleurs, 'Estimation')] : [])),
    ...ciment.villes.map((v) => donnee(`ciment-${v.id}`, `Sac de ciment, ${v.nom}`, francs(v.sac), `${ciment.kilos} kg, le plus haut prix permis`, 'construire matériaux chantier maçon cpj', `?ville=${v.id}#ciment`, ciment.debut, ciment, 'Tarif officiel')),
    donnee('compteurs', "Clients qui peuvent payer leur courant d'avance", `plus de ${compteurs.prepayes} sur 100`, 'en 2022, avec un compteur intelligent', 'électricité cie prépayé compteur recharge', '#courant', compteurs.debut, compteurs),
    ...MESURES.map((m) => {
      const annee = derniereAnnee(evolution[m.id]);
      return donnee(`mesure-${m.id}`, `${m.nom}, ${annee}`, enPart(evolution[m.id].valeurs.at(-1)!), m.unite.replace('% de', 'de'), 'électricité eau potable assainissement gaz accès taux', `?mesure=${m.id}#evolution`, String(annee), evolution[m.id], 'Chiffre clé');
    }),
  ];
}
