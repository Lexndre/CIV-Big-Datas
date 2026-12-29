/** Votes, Assemblée, mairies et confiance : une liste à plat pour la recherche et le catalogue, et les mots expliqués. */
import { INSECABLE } from '../contenu/format';
import type { Assemblee, Parti, PreuvePrix, ViePublique, VotePresidentiel } from '../data/types';
import type { ChiffreDePage } from './catalogue';
import { derniereAnnee } from './nature';
import { enPart, nombre } from './outils';

/** Les mots difficiles de la page, avec une phrase de tous les jours. */
export const MOTS = [
  { id: 'mot-inscrit', nom: 'Inscrit', texte: 'Une personne dont le nom est sur la liste électorale. Sans ça, on ne peut pas voter.' },
  { id: 'mot-participation', nom: 'Participation', texte: 'Sur 100 inscrits, combien sont venus voter. Les autres se sont abstenus.' },
  { id: 'mot-suffrage-exprime', nom: 'Suffrage exprimé', texte: "Un vote qui compte dans le résultat. Les bulletins nuls n'en font pas partie." },
  { id: 'mot-bulletin-blanc-nul', nom: 'Bulletin blanc, bulletin nul', texte: "Blanc\u00a0: tu votes, mais pour personne. Nul\u00a0: le bulletin est mal rempli ou abîmé, il ne compte pas." },
  { id: 'mot-second-tour', nom: 'Second tour', texte: "Si personne n'a plus de la moitié des voix, les deux premiers se départagent dans un nouveau vote." },
  { id: 'mot-circonscription', nom: 'Circonscription', texte: 'Le morceau de pays qui élit son ou ses députés. Il y en a 205.' },
  { id: 'mot-depute', nom: 'Député', texte: "Une personne élue pour cinq ans à l'Assemblée nationale. Elle vote les lois." },
  { id: 'mot-senat', nom: 'Sénat', texte: "La deuxième assemblée du pays. Elle relit les lois. Ses membres sont élus par d'autres élus, ou choisis par la présidence." },
  { id: 'mot-referendum', nom: 'Référendum', texte: 'Un vote où tu réponds par oui ou par non à une question. Souvent, elle porte sur la Constitution.' },
  { id: 'mot-constitution', nom: 'Constitution', texte: 'La loi la plus haute du pays. Elle dit qui décide de quoi.' },
  { id: 'mot-conseil-constitutionnel', nom: 'Conseil constitutionnel', texte: "Des juges qui disent si les candidats ont le droit de se présenter, et qui donnent le résultat final de la présidentielle." },
  { id: 'mot-parti', nom: 'Parti et indépendant', texte: "Un parti réunit des gens qui ont les mêmes idées pour le pays. Un candidat indépendant se présente sans parti." },
] as const;

/** Toujours dans cet ordre dans l'hémicycle : deux couleurs voisines restent faciles à distinguer. */
export const PARTIS: readonly { id: Parti; nom: string; couleur: string | null }[] = [
  { id: 'RHDP', nom: 'RHDP', couleur: '#cb9120' },
  { id: 'indep', nom: 'Indépendants', couleur: '#9a7be8' },
  { id: 'PDCI', nom: 'PDCI', couleur: '#1f9d55' },
  { id: 'autres', nom: 'Autres partis', couleur: '#e0609f' },
  { id: 'FPI', nom: 'FPI', couleur: '#3d9be0' },
  { id: 'RDR', nom: 'RDR', couleur: '#b0562c' },
  { id: 'vide', nom: 'Sièges vides', couleur: null },
];

export const SIGLES = [
  { sigle: 'RHDP', nom: 'Rassemblement des houphouëtistes pour la démocratie et la paix' },
  { sigle: 'PDCI', nom: "Parti démocratique de Côte d'Ivoire" },
  { sigle: 'FPI', nom: 'Front populaire ivoirien' },
  { sigle: 'RDR', nom: 'Rassemblement des républicains' },
  { sigle: 'UDPCI', nom: "Union pour la démocratie et la paix en Côte d'Ivoire" },
  { sigle: 'PIT', nom: 'Parti ivoirien des travailleurs' },
] as const;

export const VOTES = [
  { id: 'presidentielles', nom: 'Présidence' },
  { id: 'legislatives', nom: 'Députés' },
  { id: 'locales', nom: 'Communes et régions' },
  { id: 'referendums', nom: 'Référendums' },
] as const;
export type SorteDeVote = (typeof VOTES)[number]['id'];

const minuscule = (texte: string) => texte[0]!.toLowerCase() + texte.slice(1);

/** Votants sur 100 inscrits. */
export const venus = ({ votants, inscrits }: Pick<VotePresidentiel, 'votants' | 'inscrits'>): number => (votants / inscrits) * 100;

/** Les présidentielles d'avant 1990 n'avaient qu'un candidat : elles ne se comparent pas. */
export const lignesDeParticipation = (v: ViePublique, sorte: SorteDeVote): { nom: string; part: number | null }[] => (sorte === 'presidentielles' ? v.presidentielles.votes.filter((x) => x.annee >= 1990).map((x) => ({ nom: x.nom, part: venus(x) })) : v.participation.votes[sorte]);

/** Les résultats publiés, puis ce qui manque pour arriver à 100. */
export function resultatsComplets({ resultats }: VotePresidentiel): { nom: string; part: number }[] {
  const reste = 100 - resultats.reduce((t, r) => t + r.part, 0);
  return reste > 0.05 ? [...resultats, { nom: 'Le reste', part: reste }] : resultats;
}

/** Il faut plus de la moitié des sièges. */
export const majorite = (total: number): number => Math.floor(total / 2) + 1;

/** Les sièges d'un parti côte à côte, sur des rangs en demi-cercle. x de 0 à 200, y de 0 à 100. */
export function hemicycle({ total, sieges }: Assemblee): { x: number; y: number; parti: Parti }[] {
  const rangs = Math.round(Math.sqrt(total / 4));
  const rayons = Array.from({ length: rangs }, (_, i) => 38 + (i / (rangs - 1)) * 58);
  const tour = rayons.reduce((t, r) => t + r, 0);
  // Chaque rang reçoit sa part de sièges, selon sa longueur ; le cumul arrondi tombe toujours juste.
  let long = 0;
  const places = rayons.flatMap((r) => {
    const avant = Math.round((long / tour) * total);
    long += r;
    const n = Math.round((long / tour) * total) - avant;
    return Array.from({ length: n }, (_, i) => ({ r, angle: (i / (n - 1)) * Math.PI }));
  });
  places.sort((a, b) => a.angle - b.angle || a.r - b.r);
  const partis = PARTIS.flatMap((p) => Array.from({ length: sieges.find((s) => s.parti === p.id)?.sieges ?? 0 }, () => p.id));
  return places.map(({ r, angle }, i) => ({ x: 100 - r * Math.cos(angle), y: 98 - r * Math.sin(angle), parti: partis[i]! }));
}

/** L'âge minimum tombe l'année du vote : tout dépend alors de l'anniversaire. */
export const peutVoter = (naissance: number, annee: number, age: number): 'oui' | 'anniversaire' | 'non' => (annee - naissance > age ? 'oui' : annee - naissance === age ? 'anniversaire' : 'non');

export function listeViePublique(v: ViePublique): ChiffreDePage[] {
  const { presidentielles, assemblee, participation, electeurs, inscription, locaux, qui, confiance, femmes, corruption, presse, naissances, departements } = v;
  const donnee = (id: string, nom: string, valeur: string, detail: string, mots: string, lien: string, date: string, preuve: PreuvePrix, sorte: ChiffreDePage['sorte'] = 'Petite donnée'): ChiffreDePage => ({ id: `vie-${id}`, nom, valeur, detail, mots, lien, sorte, date, preuve });
  const partiDe = (id: Parti) => PARTIS.find((p) => p.id === id)!.nom;
  const derniere = derniereAnnee(femmes);
  return [
    ...presidentielles.votes.flatMap((x) => [
      donnee(`presidentielle-${x.id}`, `Participation, présidentielle de ${x.nom}`, enPart(venus(x)), `${nombre(x.votants)} votants sur ${nombre(x.inscrits)} inscrits`, 'élection président vote votants abstention', `?vote=${x.id}#presidentielles`, String(x.annee), presidentielles, 'Notre calcul'),
      ...x.resultats.map((r) => donnee(`presidentielle-${x.id}-${r.nom}`, `${r.nom}, présidentielle de ${x.nom}`, `${nombre(r.part, 2)}${INSECABLE}%`, 'des suffrages exprimés', 'élection président vote résultat voix parti score', `?vote=${x.id}#presidentielles`, String(x.annee), presidentielles)),
    ]),
    ...assemblee.annees.flatMap((a) => a.sieges.filter((s) => s.parti !== 'vide').map((s) => donnee(`assemblee-${a.annee}-${s.parti}`, `${partiDe(s.parti)}, sièges à l'Assemblée en ${a.annee}`, `${s.sieges} siège${s.sieges > 1 ? 's' : ''}`, `sur ${a.total}`, 'députés législatives élection assemblée nationale parti', `?assemblee=${a.annee}#assemblee`, String(a.annee), assemblee))),
    ...VOTES.slice(1).flatMap((t) => lignesDeParticipation(v, t.id).flatMap((l) => (l.part === null ? [] : [donnee(`participation-${t.id}-${l.nom}`, `Participation, ${t.id === 'legislatives' ? 'législatives de ' : t.id === 'referendums' ? 'référendum, ' : ''}${l.nom}`, enPart(l.part), 'des inscrits ont voté', `élection vote votants abstention ${t.nom}`, `?sorte=${t.id}#participation`, /\d{4}/.exec(l.nom)![0], participation)]))),
    ...departements.liste.map((d) => donnee(`departement-${d.nom.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')}`, `Participation à ${d.nom}, présidentielle de 2025`, `${nombre(d.venus, 1)}${INSECABLE}%`, `région ${d.region}, premiers résultats annoncés`, 'élection président vote votants département région', '#departements', '2025', departements)),
    donnee('inscrits', 'Inscrits sur la liste électorale', nombre(electeurs.inscrits), `${nombre(electeurs.femmes)} femmes et ${nombre(electeurs.hommes)} hommes, en juin 2025`, 'électeurs vote élection cei', '#electeurs', electeurs.debut, electeurs, 'Chiffre clé'),
    donnee('bureaux', 'Bureaux de vote', nombre(electeurs.bureaux), `dans ${nombre(electeurs.lieux)} lieux de vote`, 'élection électeurs', '#electeurs', electeurs.debut, electeurs),
    donnee('age', "L'âge pour voter", `${inscription.age} ans`, `avec une de ces pièces\u00a0: ${inscription.pieces.map(minuscule).join(', ')}`, "s'inscrire liste électorale inscription papiers pièces", '#age', inscription.debut, inscription),
    ...locaux.niveaux.flatMap((n) => n.lignes.map((l) => donnee(`local-${n.id}-${l.nom}`, `${l.nom}, ${n.nom.toLowerCase()} en 2023`, `${l.part} sur ${n.total}`, l.avant === null ? 'après le vote de 2023' : `${l.avant} en ${n.avant}`, 'élections locales municipales régionales maire mairie sénateurs parti', `?niveau=${n.id}#locaux`, '2023', locaux))),
    ...qui.sujets.map((s) => donnee(`qui-${s.id}`, `${s.nom}, qui s'en occupe\u00a0?`, s.qui, s.detail, 'mairie région état compétence responsable à qui parler', `?sujet=${s.id}#qui`, '2003', qui)),
    ...confiance.institutions.map((i) => donnee(`confiance-${i.nom}`, `Confiance, ${minuscule(i.nom)}`, enPart(i.pays), 'des adultes font confiance, en 2024', 'sondage opinion afrobarometer démocratie', '#confiance', '2024', confiance)),
    donnee('femmes', "Femmes à l'Assemblée nationale", enPart(femmes.valeurs.at(-1)!), `en ${derniere}. Dans le monde\u00a0: ${enPart(femmes.monde.at(-1)!)}`, 'députées parité genre élues', '#femmes', String(derniere), femmes, 'Chiffre clé'),
    donnee('corruption', 'Indice de corruption', `${corruption.note} sur 100`, `${corruption.rang}e sur ${corruption.pays} pays. 100, c'est un pays sans corruption`, 'transparency international classement honnêteté', '#ailleurs', corruption.debut, corruption),
    donnee('presse', 'Liberté de la presse', `${presse.rang}e sur ${presse.pays}`, `${nombre(presse.note, 1)} sur 100, en ${presse.debut}`, 'journalistes médias classement reporters sans frontières rsf journaux', '#ailleurs', presse.debut, presse),
    donnee('naissances', 'Enfants déclarés à la naissance', enPart(naissances.annees[0]!.part), `en ${naissances.annees[0]!.annee}. ${enPart(naissances.ville)} en ville, ${enPart(naissances.village)} au village`, 'acte extrait naissance état civil papiers', '#naissances', naissances.debut, naissances),
  ];
}
