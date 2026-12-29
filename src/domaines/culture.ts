/** Fêtes, sport, patrimoine et histoire : une liste à plat pour la recherche et le catalogue, et les mots expliqués. */
import { INSECABLE } from '../contenu/format';
import type { Artiste, EditionCan, FamilleDeMusique, Musique, Parcours, PreuvePrix, VieCulturelle } from '../data/types';
import type { ChiffreDePage } from './catalogue';
import { francs, nombre } from './outils';

/** Les mots difficiles de la page, avec une phrase de tous les jours. */
export const MOTS = [
  { id: 'mot-patrimoine-mondial', nom: 'Patrimoine mondial', texte: "Des lieux si précieux que le monde entier veut les protéger. L'UNESCO, une branche des Nations unies, en tient la liste." },
  { id: 'mot-patrimoine-immateriel', nom: 'Patrimoine immatériel', texte: "Ce qu'on ne peut pas toucher mais qu'on se transmet : une danse, une musique, une recette, un geste." },
  { id: 'mot-liste-en-peril', nom: 'Liste en péril', texte: "Les lieux du patrimoine mondial menacés par une guerre, une mine ou le braconnage. Ils reçoivent plus d'aide." },
  { id: 'mot-jour-ferie', nom: 'Jour férié et chômé', texte: "Un jour de fête où l'on ne travaille pas. Le jour de repos est prévu par la loi." },
  { id: 'mot-calendrier-lunaire', nom: 'Calendrier lunaire', texte: "Un calendrier qui suit la lune. Son année a environ onze jours de moins : les fêtes musulmanes avancent donc chaque année." },
  { id: 'mot-colonie', nom: 'Colonie', texte: "Un pays gouverné par un autre, qui décide à sa place et profite de ses richesses." },
  { id: 'mot-travail-force', nom: 'Travail forcé', texte: "Obliger quelqu'un à travailler sans qu'il l'ait choisi. Dans la colonie, il servait aux routes, au rail et aux plantations." },
  { id: 'mot-can', nom: 'CAN', texte: "La Coupe d'Afrique des nations : le grand tournoi des équipes nationales du continent. Elle existe depuis 1957." },
  { id: 'mot-phase-de-groupes', nom: 'Phase de groupes', texte: "Le début d'un tournoi. Les équipes jouent entre elles par petits groupes, et les meilleures continuent." },
  { id: 'mot-seiziemes', nom: 'Seizièmes de finale', texte: "Le tour où il reste 32 équipes. On perd, on rentre. Viennent ensuite les huitièmes, les quarts, les demies et la finale." },
  { id: 'mot-tirs-au-but', nom: 'Tirs au but', texte: "Quand un match à élimination finit à égalité, chaque équipe tire à son tour face au gardien. Celle qui en marque le plus gagne." },
  { id: 'mot-supercoupe', nom: 'Supercoupe', texte: "Un match entre deux clubs qui viennent de gagner chacun une coupe d'Afrique." },
] as const;

export const PARCOURS: Record<Parcours, { long: string; court: string }> = {
  champions: { long: 'Champions', court: '1er' },
  finalistes: { long: 'Finalistes', court: '2e' },
  troisiemes: { long: 'Troisièmes', court: '3e' },
  quatriemes: { long: 'Quatrièmes', court: '4e' },
  quarts: { long: 'Quarts de finale', court: 'Quart' },
  huitiemes: { long: 'Huitièmes de finale', court: '8e' },
  seiziemes: { long: 'Seizièmes de finale', court: '16e' },
  groupes: { long: 'Phase de groupes', court: 'Groupe' },
  'non-qualifies': { long: 'Pas qualifiés', court: '–' },
  exclus: { long: 'Exclus du tournoi', court: '–' },
  'non-inscrits': { long: 'Pas inscrits', court: '–' },
};

export const BASES = [
  { id: 'manioc', nom: 'Manioc' },
  { id: 'banane', nom: 'Banane' },
  { id: 'cereales', nom: 'Riz et maïs' },
  { id: 'sauces', nom: 'Sauces' },
  { id: 'viandes', nom: 'Viandes' },
] as const;

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const UN_JOUR = 86_400_000;
const enTemps = (date: string) => Date.parse(`${date}T00:00:00Z`);
const joursEntre = (de: string, a: string) => Math.round((enTemps(a) - enTemps(de)) / UN_JOUR);

/** 2027-01-01 → « vendredi 1er janvier 2027 ». */
export function jourEnClair(date: string, annee = true): string {
  const d = new Date(enTemps(date));
  const quantieme = d.getUTCDate();
  return `${JOURS[d.getUTCDay()]} ${quantieme === 1 ? '1er' : quantieme}${INSECABLE}${MOIS[d.getUTCMonth()]}${annee ? ` ${d.getUTCFullYear()}` : ''}`;
}

/** La date d'aujourd'hui chez le visiteur : 2026-12-26. */
export const aujourdhui = (d = new Date()): string => [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');

export interface DateFeriee {
  id: string;
  nom: string;
  date: string;
  lune: boolean;
  /** Le lundi qui suit, quand la fête tombe un dimanche. */
  lundi: boolean;
}

/** Tous les jours fériés connus, du plus proche au plus lointain. */
export const joursFeries = ({ feries }: VieCulturelle): DateFeriee[] =>
  feries.jours
    .flatMap((j) => j.dates.map((date) => ({ id: j.id, nom: j.nom, date, lune: j.lune && date > feries.collecte_le, lundi: j.lendemain && new Date(enTemps(date)).getUTCDay() === 0 })))
    .toSorted((a, b) => a.date.localeCompare(b.date));

/** Le prochain jour férié, aujourd'hui compris. null : le calendrier est fini. */
export function prochain(jours: readonly DateFeriee[], ce_jour: string) {
  const premier = jours.find((j) => j.date >= ce_jour);
  if (!premier) return null;
  return { dans: joursEntre(ce_jour, premier.date), date: premier.date, fetes: jours.filter((j) => j.date === premier.date) };
}

export const dansJours = (n: number): string => (n === 0 ? "Aujourd'hui" : n === 1 ? 'Demain' : `Dans ${n}${INSECABLE}jours`);

export const joue = (e: EditionCan): boolean => e.bilan !== null;

/** « 5 matchs : 2 gagnés, 3 nuls, 0 perdu ». */
export function direBilan({ gagnes, nuls, perdus }: NonNullable<EditionCan['bilan']>): string {
  const s = (n: number) => (n > 1 ? 's' : '');
  return `${gagnes} gagné${s(gagnes)}, ${nuls} nul${s(nuls)}, ${perdus} perdu${s(perdus)}`;
}

/** « 0-0 contre le Ghana, puis 11-10 aux tirs au but ». */
export const direFinale = ({ contre, score, tirs }: NonNullable<EditionCan['finale']>): string => `${score} contre ${contre}${tirs ? `, puis ${tirs} aux tirs au but` : ''}`;

export const nomDuClub = ({ championnat }: VieCulturelle, id: string): string => championnat.clubs.find((c) => c.id === id)!.nom;

/** Les années où ce club a été champion. */
export const titresDe = ({ championnat }: VieCulturelle, id: string): number[] => championnat.champions.flatMap((c, i) => (c === id ? [championnat.debut_serie + i] : []));

/** Sans date dans l'histoire, une victoire à la CAN ou une médaille raconte l'année. */
function exploit({ can, medailles }: VieCulturelle, annee: number) {
  const e = can.editions.find((x) => x.finie === annee && x.resultat === 'champions');
  if (e) return { annee, quand: String(annee), nom: "Les Éléphants champions d'Afrique", texte: `La CAN ${e.annee} se joue ${e.ou}. Finale${INSECABLE}: ${direFinale(e.finale!)}.` };
  const m = medailles.liste.find((x) => x.annee === annee);
  return m ? { annee, quand: String(annee), nom: `Médaille aux Jeux de ${m.ville}`, texte: `${m.sport}, ${m.epreuve}${INSECABLE}: ${nomDuMetal(m.metal).toLowerCase()}.` } : null;
}

/** Tout ce qu'on sait d'une année. `date` : ce qui s'est passé cette année-là, ou juste avant. */
export function raconter(culture: VieCulturelle, annee: number) {
  const { histoire, championnat, can, mondial, coupes, medailles } = culture;
  const i = annee - championnat.debut_serie;
  return {
    capitale: histoire.capitales.findLast((c) => c.depuis <= annee)!.nom,
    date: histoire.dates.find((d) => d.annee === annee) ?? exploit(culture, annee) ?? histoire.dates.findLast((d) => d.annee <= annee)!,
    champion: championnat.champions[i] ? nomDuClub(culture, championnat.champions[i]) : null,
    can: can.editions.find((e) => e.finie === annee) ?? null,
    mondial: mondial.editions.find((e) => e.annee === annee) ?? null,
    coupes: coupes.liste.filter((c) => c.annee === annee),
    medailles: medailles.liste.filter((m) => m.annee === annee),
  };
}

const METAUX = { or: "Médaille d'or", argent: "Médaille d'argent", bronze: 'Médaille de bronze' } as const;
export const nomDuMetal = (m: keyof typeof METAUX): string => METAUX[m];

export const FAMILLES_DE_MUSIQUE: readonly { id: FamilleDeMusique; nom: string }[] = [
  { id: 'pionniers', nom: 'Les pionniers' },
  { id: 'reggae', nom: 'Reggae' },
  { id: 'zouglou', nom: 'Zouglou' },
  { id: 'coupe-decale', nom: 'Coupé-décalé' },
  { id: 'rap', nom: 'Rap ivoire' },
  { id: 'varietes', nom: 'Variétés et gospel' },
];

export const SORTES_DE_MAISON = { monde: 'Maison mondiale', pays: "Maison d'ici", avant: "Fait partie de l'histoire" } as const;

/** « Groupe, depuis 1996 ». */
export const direArtiste = (a: Artiste): string => `${a.sorte === 'groupe' ? 'Groupe' : 'Artiste'}${a.depuis ? `, depuis ${a.depuis}` : ''}`;

/** Ce que touche un créateur, en moyenne, à la répartition de décembre. */
export const droitsParCreateur = ({ decembre: d }: Musique['droits']): number => Math.round(d.montant / d.createurs);

export function listeMusique(m: Musique): ChiffreDePage[] {
  const ligne = (id: string, nom: string, valeur: string, detail: string, mots: string, lien: string, date: string, preuve: PreuvePrix, sorte: ChiffreDePage['sorte'] = 'Petite donnée'): ChiffreDePage => ({ id: `culture-${id}`, nom, valeur, detail: detail.replace(/\.$/, ''), mots: `musique ${mots}`, lien, sorte, date, preuve });
  const famille = (id: FamilleDeMusique) => FAMILLES_DE_MUSIQUE.find((f) => f.id === id)!.nom;
  const { droits, ecoutes, primud } = m;
  const derniere = droits.debut_serie + droits.valeurs.length - 1;
  return [
    ...m.musiques.liste.map((g) => ligne(`musique-${g.id}`, g.nom, g.quand, `${g.ou}. ${g.texte}`, 'danse chanson genre', `?musique=${g.famille}#musiques`, m.musiques.debut, m.musiques)),
    ...m.artistes.liste.map((a) => ligne(`artiste-${a.id}`, a.nom, famille(a.famille), `${direArtiste(a)}. ${a.texte}`, 'artiste chanteur chanteuse groupe', `?musique=${a.famille}#musiques`, m.artistes.debut, { ...m.artistes, sources: m.artistes.sources.filter((s) => s.adresse === a.source) })),
    ...m.frise.dates.map((d) => ligne(`musique-date-${d.annee}`, d.nom, String(d.annee), d.texte, 'histoire date', '#frise', String(d.annee), m.frise)),
    ...m.concerts.liste.map((c) => ligne(`concert-${c.id}`, `Public de ${c.nom}, ${c.ou}`, `environ ${nombre(c.personnes)}`, `${c.quand}, ${c.note}`, 'concert spectateurs affluence stade', '#concerts', c.quand.slice(-4), m.concerts, 'Estimation')),
    ...m.festivals.liste.map((f) => ligne(`festival-${f.id}`, f.nom, f.quand, `${f.ou}. ${f.texte}`, `festival concert ${f.mots}`, `#${f.id}`, m.festivals.debut, m.festivals)),
    ...primud.ors.map((o) => ligne(`primud-${o.annee}`, `PRIMUD d'or ${o.annee}`, o.nom, o.annee <= primud.ancien ? 'du temps des Awards du coupé-décalé' : 'le grand prix des musiques urbaines', 'prix trophée récompense award', '#primud', String(o.annee), primud)),
    ...primud.palmares.map((p, i) => ligne(`primud-palmares-${i}`, `PRIMUD 2026, ${p.prix.toLowerCase()}`, p.nom, 'prix remis fin novembre 2026', 'prix trophée récompense award', '#primud', primud.debut, primud)),
    ...m.maisons.liste.map((x) => ligne(`maison-${x.id}`, x.nom, x.depuis ? `depuis ${x.depuis}` : SORTES_DE_MAISON[x.sorte], x.texte, 'label maison de disques production producteur', '#maisons', m.maisons.debut, m.maisons)),
    ...m.promoteurs.liste.map((x) => ligne(`promoteur-${x.id}`, x.nom, x.role === 'organise' ? 'organise' : 'vend des billets', x.texte, 'promoteur organisateur concert billet ticket billetterie', '#promoteurs', m.promoteurs.debut, m.promoteurs)),
    ...droits.valeurs.map((v, i) => ligne(`droits-${droits.debut_serie + i}`, `Droits d'auteur versés en ${droits.debut_serie + i}`, `${nombre(v, 2)} milliards F`, 'par le BURIDA, pour tous les arts', 'burida artiste revenu', '#droits', String(droits.debut_serie + i), droits, droits.debut_serie + i === derniere ? 'Chiffre clé' : 'Point de graphique')),
    ligne('droits-createurs', "Créateurs payés par le BURIDA d'un coup", nombre(droits.decembre.createurs), `en décembre ${derniere}, dont ${nombre(droits.decembre.femmes)} femmes`, 'burida artiste droits auteur', '#droits', droits.debut, droits),
    ligne('droits-moyenne', "Droits d'auteur par créateur", francs(droitsParCreateur(droits)), `en moyenne, en décembre ${derniere}`, 'burida artiste revenu', '#droits', droits.debut, droits, 'Notre calcul'),
    ...ecoutes.liste.map((e, i) => ligne(`ecoutes-${i}`, `${e.nom} sur Spotify`, `${nombre(e.auditeurs)} auditeurs`, 'par mois', 'écoute streaming spotify', '#ecoutes', ecoutes.debut, ecoutes)),
    ligne('ecoutes-smig', 'Écoutes Spotify pour gagner un SMIG', `environ ${nombre(ecoutes.smig)}`, 'par mois', 'streaming spotify revenu artiste', '#ecoutes', ecoutes.debut, ecoutes, 'Estimation'),
  ];
}

export function listeCulture(culture: VieCulturelle): ChiffreDePage[] {
  const { feries, histoire, can, mondial, championnat, coupes, medailles, autres, stades, patrimoine, fetes, plats, cinema, nouchi, noms } = culture;
  const donnee = (id: string, nom: string, valeur: string, detail: string, mots: string, lien: string, date: string, preuve: PreuvePrix, sorte: ChiffreDePage['sorte'] = 'Petite donnée'): ChiffreDePage => ({ id, nom, valeur, detail: detail.replace(/\.$/, ''), mots, lien, sorte, date, preuve });
  const joues = can.editions.filter(joue);
  const titres = joues.filter((e) => e.resultat === 'champions');
  return [
    donnee('culture-can', "Coupes d'Afrique gagnées par les Éléphants", String(titres.length), `en ${titres.map((e) => e.annee).join(', ')}, sur ${joues.length} participations`, 'can football foot palmarès titres champions', '#can', String(can.editions.at(-1)!.finie), can, 'Chiffre clé'),
    donnee('culture-medailles', 'Médailles olympiques du pays', String(medailles.liste.filter((m) => m.jeux === 'olympiques').length), 'depuis 1964, sans compter les Jeux paralympiques', 'jo jeux olympiques', '#medailles', medailles.debut, medailles, 'Chiffre clé'),
    ...championnat.clubs.map((c) => {
      const n = titresDe(culture, c.id);
      return donnee(`culture-club-${c.id}`, `Titres de champion, ${c.nom}`, String(n.length), `club de ${c.ville}, dernier titre en ${n.at(-1)}`, "football foot championnat ligue 1 palmarès club côte d'ivoire", `?club=${c.id}#clubs`, String(n.at(-1)), championnat, 'Chiffre clé');
    }),
    ...joursFeries(culture).map((j) => donnee(`culture-ferie-${j.id}-${j.date.slice(0, 4)}`, `${j.nom} en ${j.date.slice(0, 4)}`, jourEnClair(j.date), j.lune ? 'jour férié, à trois jours près selon la lune' : 'jour férié', `jour férié chômé fête vacances congé ${feries.jours.find((x) => x.id === j.id)!.mots}`, `?jours=${j.date.slice(0, 4)}#feries`, feries.debut, feries)),
    ...patrimoine.biens.map((b) => donnee(`culture-patrimoine-${b.id}`, b.nom, `UNESCO, ${b.annee}`, b.texte, `patrimoine mondial immatériel ${b.mots} ${b.ou}`, `#${b.id}`, String(b.annee), patrimoine)),
    ...fetes.liste.map((f) => donnee(`culture-fete-${f.id}`, f.nom, f.quand, `${f.ou}. ${f.texte}`, `fête festival culture ${f.mots} ${f.ou}`, `#${f.id}`, fetes.debut, fetes)),
    ...plats.liste.map((p) => donnee(`culture-plat-${p.id}`, p.nom, BASES.find((b) => b.id === p.base)!.nom, p.texte, 'plat cuisine recette manger nourriture', `?base=${p.base}#plats`, plats.debut, plats)),
    ...listeMusique(culture),
    donnee('culture-cinema', 'Places de cinéma vendues', nombre(cinema.entrees), `en ${cinema.debut}, dans ${cinema.salles} salles`, 'cinéma film salle entrées spectateurs', '#cinema', cinema.debut, cinema, 'Chiffre clé'),
    donnee('culture-billet', 'Prix moyen d’un billet de cinéma', francs(cinema.billet), `en ${cinema.debut}. L'année d'avant, ${francs(cinema.billet_avant)}`, 'cinéma film ticket', '#cinema', cinema.debut, cinema),
    ...nouchi.mots.map((m, i) => donnee(`culture-nouchi-${i}`, `En nouchi, « ${m.nom} »`.replace('« ', `«${INSECABLE}`).replace(' »', `${INSECABLE}»`), m.sens, 'le parler des jeunes du pays', 'nouchi argot mot expression langue', '#nouchi', nouchi.debut, nouchi)),
    ...noms.lieux.map((l) => donnee(`culture-nom-${l.id}`, `D'où vient le nom ${l.nom}`, l.texte, 'une origine racontée', 'nom origine étymologie signifie quartier commune ébrié', '#noms', noms.debut, noms)),
    ...histoire.dates.map((d) => donnee(`culture-date-${d.id}`, d.nom, d.quand, d.texte, 'histoire date', `?annee=${d.annee}#annee`, String(d.annee), histoire)),
    ...histoire.capitales.map((c, i) => donnee(`culture-capitale-${c.depuis}`, `Capitale, ${c.nom}`, `depuis ${c.depuis}`, histoire.capitales[i + 1] ? `jusqu'en ${histoire.capitales[i + 1]!.depuis}` : "la capitale d'aujourd'hui", 'histoire ancienne capitale', `?annee=${c.depuis}#annee`, String(c.depuis), histoire)),
    ...can.editions.map((e) => donnee(`culture-can-${e.annee}`, `Les Éléphants à la CAN ${e.annee}`, PARCOURS[e.resultat].long, e.finale ? `${e.ou}, finale ${direFinale(e.finale)}` : e.ou, "football foot coupe d'afrique des nations", `?can=${e.annee}#can`, String(e.finie), can)),
    ...mondial.editions.map((e) => donnee(`culture-mondial-${e.annee}`, `Les Éléphants à la Coupe du monde ${e.annee}`, PARCOURS[e.resultat].long, `${e.ou}, ${e.matchs.length} matchs`, 'football foot mondial', `?mondial=${e.annee}#mondial`, String(e.annee), mondial)),
    ...championnat.champions.map((c, i) => donnee(`culture-champion-${championnat.debut_serie + i}`, `Champion de Côte d'Ivoire de football en ${championnat.debut_serie + i}`, nomDuClub(culture, c), 'première division', 'foot championnat ligue 1 club', `?annee=${championnat.debut_serie + i}#annee`, String(championnat.debut_serie + i), championnat)),
    ...coupes.liste.map((c) => donnee(`culture-coupe-${c.club}-${c.annee}`, `${c.coupe} en ${c.annee}`, nomDuClub(culture, c.club), "coupe d'Afrique des clubs", 'football foot club caf', `?club=${c.club}#clubs`, String(c.annee), coupes)),
    ...medailles.liste.map((m) => donnee(`culture-medaille-${m.id}`, `${m.sport}, ${m.epreuve}`, nomDuMetal(m.metal), `Jeux ${m.jeux} de ${m.ville}, ${m.annee}`, 'jo sport athlète', m.jeux === 'olympiques' ? '#medailles' : '?jeux=paralympiques#medailles', String(m.annee), medailles)),
    ...autres.liste.map((a) => donnee(`culture-sport-${a.id}`, a.nom, a.titre, a.quand, 'sport équipe nationale palmarès', '#sports', autres.debut, autres)),
    ...stades.liste.map((s) => donnee(`culture-stade-${s.id}`, s.nom, `${nombre(s.places)} places`, s.ville, `capacité football foot can 2023 ${s.mots} ${s.ville}`, '#stades', stades.debut, stades)),
  ];
}
