/** Climat, forêt, parcs et fleuves : une liste à plat pour la recherche et le catalogue, et les mots expliqués. */
import { INSECABLE } from '../contenu/format';
import type { Nature, PreuvePrix, SerieAnnuelle } from '../data/types';
import type { ChiffreDePage } from './catalogue';
import { nombre } from './outils';

/** Les mots difficiles de la page, avec une phrase de tous les jours. */
export const MOTS = [
  { id: 'mot-climat', nom: 'Climat et météo', texte: "La météo, c'est le temps d'aujourd'hui. Le climat, c'est le temps habituel, compté sur vingt ou trente ans." },
  { id: 'mot-millimetre-de-pluie', nom: 'Millimètre de pluie', texte: "La hauteur d'eau si rien ne coulait. 1 mm, c'est un litre d'eau sur chaque mètre carré." },
  { id: 'mot-harmattan', nom: 'Harmattan', texte: 'Un vent sec et poussiéreux qui vient du Sahara, surtout de décembre à février.' },
  { id: 'mot-saison-seche', nom: 'Petite saison sèche', texte: 'Au sud, la pluie fait une pause en août, entre deux saisons des pluies. Au nord, août est le mois le plus mouillé.' },
  { id: 'mot-particules', nom: 'Poussières fines (PM2,5)', texte: "Des grains trop petits pour être vus. Ils viennent des fumées, des moteurs et du désert, et entrent au fond des poumons." },
  { id: 'mot-gaz-carbonique', nom: 'Gaz carbonique (CO₂)', texte: "Le gaz que l'on rejette en brûlant de l'essence, du gaz ou du charbon. Il réchauffe la planète." },
  { id: 'mot-hectare', nom: 'Hectare', texte: 'Un carré de 100 m de côté. Il en faut 100 pour faire un kilomètre carré.' },
  { id: 'mot-foret-classee', nom: 'Forêt classée', texte: "Une forêt de l'État, où il est interdit de cultiver sans autorisation. Beaucoup sont pourtant devenues des champs." },
  { id: 'mot-parc-national', nom: 'Parc national et réserve', texte: "Des lieux gardés pour la nature. Dans un parc, on ne chasse pas, on ne cultive pas et on ne coupe pas de bois." },
  { id: 'mot-jachere', nom: 'Jachère', texte: 'Un champ laissé au repos pour que la terre reprenne des forces.' },
  { id: 'mot-mangrove', nom: 'Mangrove', texte: "Une forêt les pieds dans l'eau salée, au bord des lagunes. Les poissons y grandissent à l'abri." },
  { id: 'mot-espece-menacee', nom: 'Espèce menacée', texte: "Une sorte d'animal ou de plante si rare qu'elle pourrait disparaître." },
] as const;

export const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'] as const;

export const degres = (t: number): string => `${nombre(t, 1)}${INSECABLE}°C`;
export const millimetres = (p: number): string => `${nombre(p)}${INSECABLE}mm`;
export const km2 = (s: number): string => `${nombre(s)}${INSECABLE}km²`;
/** Les petites surfaces en hectares, les grandes en km². */
export const surface = (hectares: number): string => (hectares < 10_000 ? `${nombre(hectares)}${INSECABLE}hectares` : km2(Math.round(hectares / 100)));

/** Ce qu'on suit d'une année à l'autre. `bornes` : le bas et le haut de la courbe. */
export const MESURES = [
  { id: 'chaleur', nom: 'La chaleur', titre: "Température moyenne de l'année", ecrire: degres, ecart: (e: number) => `${e < 0 ? '−' : '+'}${INSECABLE}${degres(Math.abs(e))}`, bornes: [25, 28], reperes: [25, 26, 27, 28] },
  { id: 'pluie', nom: 'La pluie', titre: "Pluie tombée dans l'année", ecrire: millimetres, ecart: (e: number) => `${e < 0 ? '−' : '+'}${INSECABLE}${millimetres(Math.abs(e))}`, bornes: [0, 2000], reperes: [0, 1000, 2000] },
  { id: 'air', nom: "L'air", titre: 'Poussières fines par mètre cube', ecrire: (n: number) => `${nombre(n, 1)}${INSECABLE}µg`, ecart: (e: number) => `${e < 0 ? '−' : '+'}${INSECABLE}${nombre(Math.abs(e), 1)}${INSECABLE}µg`, bornes: [0, 40], reperes: [0, 20, 40] },
  { id: 'co2', nom: 'Le gaz carbonique', titre: 'Rejeté par habitant dans l\'année', ecrire: (n: number) => `${nombre(n * 1000)}${INSECABLE}kg`, ecart: (e: number) => `${e < 0 ? '−' : '+'}${INSECABLE}${nombre(Math.abs(e) * 1000)}${INSECABLE}kg`, bornes: [0, 1], reperes: [0, 0.5, 1] },
] as const;
export type Mesure = (typeof MESURES)[number];

export const moyenne = (valeurs: readonly number[]): number => valeurs.reduce((a, b) => a + b, 0) / valeurs.length;

/** Une année d'une série : sa valeur, son écart avec les dix premières années, et le record. */
export function lireAnnee({ debut_serie, valeurs }: SerieAnnuelle, annee: number) {
  const valeur = valeurs[annee - debut_serie]!;
  const haut = Math.max(...valeurs);
  const bas = Math.min(...valeurs);
  return {
    valeur,
    ecart: valeur - moyenne(valeurs.slice(0, 10)),
    haut: { annee: debut_serie + valeurs.indexOf(haut), valeur: haut },
    bas: { annee: debut_serie + valeurs.indexOf(bas), valeur: bas },
  };
}

export const derniereAnnee = ({ debut_serie, valeurs }: SerieAnnuelle): number => debut_serie + valeurs.length - 1;

/** La part perdue depuis la première année, en %. */
export const partPerdue = ({ valeurs }: SerieAnnuelle, jusqua = valeurs.length - 1): number => (1 - valeurs[jusqua]! / valeurs[0]!) * 100;

/** Cent carrés à partager selon les surfaces. Les restes les plus grands prennent les derniers carrés. */
export function centCarres(surfaces: readonly number[]): number[] {
  const total = surfaces.reduce((a, b) => a + b, 0);
  const exacts = surfaces.map((s) => (s / total) * 100);
  const carres = exacts.map(Math.floor);
  const ordre = exacts.map((e, i) => [e - Math.floor(e), i] as const).toSorted((a, b) => b[0] - a[0]);
  for (let n = 0; n < 100 - carres.reduce((a, b) => a + b, 0); ) carres[ordre.shift()![1]]! += 1;
  return carres;
}

export const TERRES = [
  { id: 'pays', nom: 'Tout le pays' },
  { id: 'parcs', nom: 'Parcs et réserves' },
  { id: 'classees', nom: 'Forêts classées' },
  { id: 'campagne', nom: 'Le reste' },
] as const;

/** Le mois où il pleut le plus, le plus sec, et la pluie de l'année. */
export function resumer({ pluie, chaleur }: Nature['climat']['villes'][number]) {
  return {
    total: pluie.reduce((a, b) => a + b, 0),
    mouille: pluie.indexOf(Math.max(...pluie)),
    sec: pluie.indexOf(Math.min(...pluie)),
    chaud: chaleur.indexOf(Math.max(...chaleur)),
    frais: chaleur.indexOf(Math.min(...chaleur)),
    moyenne: moyenne(chaleur),
  };
}

export function listeNature(nature: Nature): ChiffreDePage[] {
  const { climat, foret, sol, parcs, animaux, arbres, fleuves, reliefs, orages } = nature;
  const donnee = (id: string, nom: string, valeur: string, detail: string, mots: string, lien: string, date: string, preuve: PreuvePrix, sorte: ChiffreDePage['sorte'] = 'Petite donnée'): ChiffreDePage => ({ id: `nature-${id}`, nom, valeur, detail: detail.replace(/\.$/, ''), mots, lien, sorte, date, preuve });
  const inventaire = foret.inventaire;
  const pays = sol.couvertures.reduce((t, c) => t + c.pays, 0);
  return [
    donnee('foret', 'Forêt en Côte d\'Ivoire', km2(foret.valeurs.at(-1)!), `en ${derniereAnnee(foret)}, contre ${km2(foret.valeurs[0]!)} en ${foret.debut_serie}`, 'surface déforestation bois arbres', '#foret', String(derniereAnnee(foret)), foret, 'Chiffre clé'),
    donnee('foret-inventaire', "Forêt comptée par l'inventaire de l'État", `${nombre(inventaire.part, 1)}${INSECABLE}% du pays`, `${km2(inventaire.surface)}, relevés sur le terrain de 2019 à 2021`, 'surface déforestation bois arbres iffn', '#sol', String(inventaire.annee), sol, 'Chiffre clé'),
    ...MESURES.map((m) => {
      const annee = derniereAnnee(nature[m.id]);
      return donnee(`mesure-${m.id}`, `${m.titre}, ${annee}`, m.ecrire(nature[m.id].valeurs.at(-1)!), 'moyenne du pays', { chaleur: 'température climat réchauffement', pluie: 'précipitations climat pluviométrie', air: 'pollution pm2,5 qualité', co2: 'co2 carbone pollution émissions' }[m.id], `?mesure=${m.id}#annees`, String(annee), nature[m.id], 'Chiffre clé');
    }),
    ...climat.villes.flatMap((v) => {
      const r = resumer(v);
      const lien = (mois: number) => `?ville=${v.id}&mois=${mois + 1}#mois`;
      return [
        donnee(`pluie-${v.id}`, `Pluie en un an à ${v.nom}`, millimetres(r.total), `le mois le plus mouillé est ${MOIS[r.mouille]!.toLowerCase()}, le plus sec ${MOIS[r.sec]!.toLowerCase()}`, 'climat météo saison précipitations', lien(r.mouille), String(climat.annees[1]), climat),
        donnee(`chaleur-${v.id}`, `Température moyenne à ${v.nom}`, degres(r.moyenne), `le mois le plus chaud est ${MOIS[r.chaud]!.toLowerCase()}, le plus frais ${MOIS[r.frais]!.toLowerCase()}`, 'climat météo chaleur degrés', lien(r.chaud), String(climat.annees[1]), climat),
      ];
    }),
    ...parcs.liste.map((p) => donnee(p.id, `${p.genre === 'parc' ? 'Parc national' : 'Réserve'}, ${p.nom}`, surface(p.hectares), `${p.ou}. Depuis ${p.annee}`, `nature animaux forêt visite ${p.mots} ${p.ou}`, `?parc=${p.id}#parcs`, String(p.annee), parcs)),
    ...animaux.vus.map((a) => donnee(`animal-${a.id}`, `${a.nom}, traces et rencontres`, nombre(a.nombre), `relevées pendant l'inventaire de 2019 à 2021, sur ${nombre(animaux.observations)}`, `animal faune ${a.mots}`, '#animaux', animaux.debut, animaux)),
    ...animaux.especes.map((e) => donnee(`especes-${e.id}`, `Espèces connues, ${e.nom.toLowerCase()}`, nombre(e.nombre), 'relevées dans le pays en 2016', 'animal faune biodiversité', '#animaux', '2016', animaux)),
    donnee('especes-arbres', "Espèces d'arbres reconnues", nombre(arbres.especes), `sur ${nombre(arbres.mesures)} arbres mesurés`, 'arbre bois biodiversité', '#arbres', arbres.debut, arbres),
    ...arbres.liste.map((a) => donnee(`arbre-${a.id}`, a.nom.replace(/^(Le |L')/, '').replace(/^./, (l) => l.toUpperCase()), `${nombre(a.part)} parcelles sur 100`, a.texte, `arbre bois plante ${a.mots}`, '#arbres', arbres.debut, arbres)),
    ...fleuves.liste.map((f) => donnee(`fleuve-${f.id}`, `Fleuve ${f.nom}`, `environ ${nombre(f.km)}${INSECABLE}km`, f.texte, 'longueur rivière eau', '#fleuves', fleuves.debut, fleuves)),
    ...reliefs.liste.map((r) => donnee(`relief-${r.id}`, r.nom, r.valeur, r.detail, `géographie ${r.mots}`, '#fleuves', reliefs.debut, reliefs)),
    ...orages.liste.map((o) => donnee(`orage-${o.id}`, `Pluie en un jour, ${o.nom}`, millimetres(o.mm), `la météo parle de fortes pluies au-delà de ${millimetres(orages.seuil)}`, 'inondation orage abidjan record', '#orages', o.id, orages)),
    ...sol.couvertures.map((c) => donnee(`sol-${c.id}`, c.nom, km2(c.pays), `soit ${nombre((c.pays / pays) * 100, 1)}${INSECABLE}% du pays`, 'sol terres usage surface couverture', '#sol', sol.debut, sol)),
    ...foret.valeurs.slice(0, -1).map((v, i) => donnee(`foret-${foret.debut_serie + i}`, `Forêt en ${foret.debut_serie + i}`, km2(v), "estimation de la FAO", 'surface déforestation', `?foret=${foret.debut_serie + i}#foret`, String(foret.debut_serie + i), foret)),
  ];
}
