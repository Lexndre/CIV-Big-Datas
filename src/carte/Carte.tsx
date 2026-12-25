import { memo, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import type { CarteAbidjan, Point } from '../data/types';
import { estRond, SERVICES, type Commune, type Quartier, type Service } from './abidjan';
import styles from './Carte.module.css';
import { couleurFond, couleurQuartier } from './couleurs';
import { teinte, valeurCourte, type Mesure } from './teintes';
import { Arbre, Dessin, Palmier } from './Dessins';
import { boite, placer, type Boite, type Etiquette, SOUS } from './etiquettes';
import { cadre, chemin, cheminRues, dedans, dedansTout, ECHELLE_RUES, projeter, type Cadre } from './projection';
import { PointDePres, PointsDeLoin } from './Points';
import { usePetitesRues } from './usePetitesRues';
import { useGestes } from './useGestes';
import { K_MAX, useTaille, useVue, vueSur } from './useVue';

export type Cible = { sorte: 'commune'; commune: Commune } | { sorte: 'quartier'; quartier: Quartier } | { sorte: 'service'; service: Service };

export const communeDe = (c: Cible): string => (c.sorte === 'commune' ? c.commune.nom : c.sorte === 'quartier' ? c.quartier.commune : c.service.commune);

/** Les dix communes de la ville. */
const VILLE = cadreDe([-4.125, 5.462], [-3.885, 5.232]);
/** En dessous de ce zoom, un clic choisit la commune ; au-dessus, le quartier. */
const K_QUARTIERS = 3;
/** À partir de ce zoom, les petits quartiers sans contour ont leur point. */
const K_POINTS = 9;
const K_LIEUX = 4;
/** Police, secours et hôpitaux : dès qu'on approche, ou qu'une commune est choisie. Les petits lieux de soins attendent. */
const K_SERVICES = 5;
const K_CENTRES = 10;
/** Les points choisis deviennent des ronds avec leur signe. */
const K_RONDS = 9;
/** Les noms des ronds, trop nombreux, arrivent plus tard. */
const K_NOMS_RONDS = 30;
const IMPORTANCE: readonly Service['type'][] = ['mairie', 'chu', 'hopital', 'universite', 'grandmarche', 'gare', 'commissariat', 'lagunaire', 'gendarmerie', 'pompiers', 'centre'];
const seuilService = (s: Service) => (s.type === 'centre' ? K_CENTRES : 0);
const K_NOMS_SERVICES = 13;

/** À partir de ce zoom, toutes les rues sont dessinées. */
const K_RUES = 6;

/** Les noms qui tombent mal au centre de la commune. */
const CENTRES: Record<string, Point> = {
  Adjamé: [-4.024, 5.366],
  Attécoubé: [-4.0415, 5.3435],
  Bingerville: [-3.85, 5.37],
  'Port-Bouët': [-3.9, 5.262],
  Yopougon: [-4.095, 5.345],
  Songon: [-4.21, 5.37],
  Anyama: [-4.05, 5.53],
  Cocody: [-3.955, 5.385],
  Abobo: [-4.03, 5.435],
};
/** De loin, les petites communes sont nommées en mer, avec un trait. */
const AU_LARGE: Record<string, Point> = {
  Attécoubé: [-4.105, 5.19],
  Treichville: [-4.055, 5.212], Marcory: [-3.985, 5.196], Koumassi: [-3.92, 5.212],
};
const K_LARGE = 2.6;

/** Les bâtiments serrés autour du Plateau attendent ce zoom. */
const AU_PLATEAU: Record<string, number> = {
  'Cathédrale Saint-Paul': 3.6,
  'Hôtel Ivoire': 3.6,
  'Palais de la Culture': 6,
  'Tour F': 9,
  'La Pyramide': 9,
  'Stade Félix-Houphouët-Boigny': 9,
};

const EAUX: readonly { nom: string; ou: Point; k: number }[] = [
  { nom: 'Lagune Ébrié', ou: [-4.095, 5.297], k: 1.2 },
  { nom: 'Océan Atlantique', ou: [-4.17, 5.215], k: 1 },
  { nom: 'Baie de Cocody', ou: [-4.0115, 5.3275], k: 9 },
  { nom: 'Baie du Banco', ou: [-4.0325, 5.334], k: 9 },
];

function cadreDe(no: Point, se: Point): Cadre {
  const [x, y] = projeter(...no);
  const [x2, y2] = projeter(...se);
  return { x, y, l: x2 - x, h: y2 - y };
}

const milieu = (trace: readonly Point[]): Point => {
  const c = cadre(trace);
  return [c.x + c.l / 2, c.y + c.h / 2];
};

/** Un lieu sans contour apparaît comme un point : tôt s'il est isolé, plus tard dans un grand quartier. */
const seuilPoint = (q: Quartier) => (q.parent || q.genre === 'cite' || q.genre === 'hameau' ? K_POINTS : K_LIEUX);

const zonesDe = (q: Quartier) => q.trace ?? q.zone ?? null;

interface BaseProps {
  carte: CarteAbidjan;
  communes: readonly Commune[];
}

interface CoucheProps extends BaseProps {
  clip: string;
}

/** Ce qui se trouve sous le doigt. */
interface Trouve {
  commune: Commune;
  quartier: Quartier | null;
  service?: Service;
}

/** La terre et la couleur de chaque quartier. Rien ici ne change quand on se déplace. */
const Terre = memo(function Terre({ carte, communes, clip, mesure }: CoucheProps & { mesure: Mesure | null }) {
  return (
    <>
      <defs>
        {carte.communes.map((c, i) => (
          <clipPath key={c.nom} id={`${clip}${i}`}>
            <path d={chemin([c.trace])} />
          </clipPath>
        ))}
      </defs>
      {carte.communes.map((c, i) => {
        const teinter = (q: Quartier) => <path key={q.id} d={chemin(zonesDe(q)!)} fill={couleurQuartier(q.commune, q.nuance)} fillRule="evenodd" />;
        const { quartiers } = communes[i]!;
        return (
          <g key={c.nom} clipPath={`url(#${clip}${i})`}>
            <path d={chemin([c.trace])} fill={mesure ? teinte(mesure, communes[i]!) : couleurFond(c.nom)} data-terre={c.nom} />
            {/* Le chiffre vaut pour toute la commune : une seule teinte, sans nuance entre quartiers. */}
            {!mesure && (
              <>
                {quartiers.filter((q) => q.zone).map(teinter)}
                {quartiers.filter((q) => q.trace && !q.parent).map(teinter)}
                {quartiers.filter((q) => q.trace && q.parent).map(teinter)}
              </>
            )}
          </g>
        );
      })}
    </>
  );
});

const PetitesRues = memo(function PetitesRues({ nom, d }: { nom: string; d: string }) {
  return <path d={d} className={styles.petite} data-rues={nom} />;
});

/** Limites des quartiers, eau, grands axes et limites des communes. */
const Dessus = memo(function Dessus({ carte, communes, clip }: CoucheProps) {
  const voie = (classe: keyof CarteAbidjan['routes']) => <path d={cheminRues(carte.routes[classe])} transform={ECHELLE_RUES} className={styles[classe]} />;
  const limites = (liste: readonly Quartier[], classe: string | undefined) => <path d={liste.map((q) => chemin(zonesDe(q)!)).join('')} className={classe} />;
  return (
    <>
      {voie('rue')}
      {communes.map((c, i) => (
        <g key={c.nom} clipPath={`url(#${clip}${i})`}>
          {limites(c.quartiers.filter((q) => q.zone), styles.zoneProche)}
          {limites(c.quartiers.filter((q) => q.trace && q.parent), styles.petitContour)}
          {limites(c.quartiers.filter((q) => q.trace && !q.parent), styles.contour)}
        </g>
      ))}
      <path d={chemin(carte.parc)} className={styles.parc} />
      {carte.eau.map((g, i) => (
        <path key={i} d={chemin(g)} className={styles.eau} fillRule="evenodd" />
      ))}
      <path d={chemin([carte.aeroport])} className={styles.aeroport} />
      {voie('rail')}
      {voie('principale')}
      {voie('rapide')}
      <path d={chemin(carte.communes.map((c) => c.trace))} className={styles.bordure} />
      <path d={chemin(carte.communes.map((c) => c.trace))} className={styles.limite} />
    </>
  );
});

/** Arbres du Banco et palmiers de la plage : un décor, posé toujours au même endroit. */
function semer(carte: CarteAbidjan): { arbres: Point[]; palmiers: Point[] } {
  const parc = carte.parc.map((a) => a.map(([lon, lat]) => projeter(lon, lat)));
  const c = cadre(carte.parc.flat());
  const arbres: Point[] = [];
  for (let y = c.y + 3, rang = 0; y < c.y + c.h; y += 6, rang++)
    for (let x = c.x + (rang % 2 ? 2 : 5); x < c.x + c.l; x += 6.5) {
      const p: Point = [x, y];
      if (parc.some((a) => dedans(p, a) && dedans([x, y - 2], a))) arbres.push(p);
    }
  // La plage est le bord nord de l'océan, le dernier plan d'eau.
  const ocean = carte.eau.at(-1)![0]!;
  const palmiers = Array.from({ length: 15 }, (_, i): Point | null => {
    const lon = -4.235 + i * 0.026;
    let nord = -90;
    ocean.forEach(([x1, y1], j) => {
      const [x2, y2] = ocean[(j + 1) % ocean.length]!;
      if (x1 > lon !== x2 > lon) nord = Math.max(nord, y1 + ((lon - x1) * (y2 - y1)) / (x2 - x1));
    });
    return nord > 0 ? projeter(lon, nord + 0.0012) : null;
  }).filter((p) => p !== null);
  return { arbres, palmiers };
}

interface CarteProps extends BaseProps {
  cible: Cible | null;
  onChoisir: (cible: Cible | null) => void;
  /** La famille de points choisie. */
  points: readonly Service[];
  /** Ce que disent les couleurs. Rien : une couleur par commune. */
  mesure: Mesure | null;
  /** Change à chaque demande de voyage, même vers le même endroit. */
  voyage: number;
}

export function Carte({ carte, communes, cible, points, mesure, onChoisir, voyage }: CarteProps) {
  const zone = useRef<HTMLDivElement>(null);
  const taille = useTaille(zone);
  const district = useMemo(() => {
    const c = cadre(carte.communes.flatMap((x) => x.trace));
    // Un peu de mer en bas, pour les noms.
    return { ...c, h: c.h + 34 };
  }, [carte]);
  const { vue, kMin, poser, aller } = useVue(district, district, taille);
  const { x: cx, y: cy, k } = vue;
  const decor = useMemo(() => semer(carte), [carte]);
  const contours = useMemo(() => carte.communes.map((c) => c.trace.map(([lon, lat]) => projeter(lon, lat))), [carte]);
  /** Du plus précis au moins précis : une cité avant le quartier qui la contient. */
  const zones = useMemo(() => {
    const rang = (q: Quartier) => (q.trace ? (q.parent ? 0 : 1) : 2);
    return communes
      .flatMap((c) => c.quartiers)
      .filter(zonesDe)
      .sort((a, b) => rang(a) - rang(b))
      .map((q) => ({ q, traces: zonesDe(q)!.map((t) => t.map(([lon, lat]) => projeter(lon, lat))) }));
  }, [communes]);
  const clip = useId();
  const petites = usePetitesRues(carte.communes, k >= K_RUES ? { x: cx - taille.l / 2 / k, y: cy - taille.h / 2 / k, l: taille.l / k, h: taille.h / k } : null);
  const [survol, setSurvol] = useState<(Trouve & { x: number; y: number }) | null>(null);

  const cadreDeCommune = (nom: string) => cadre(carte.communes.find((c) => c.nom === nom)!.trace);

  useEffect(() => {
    if (!voyage) return;
    if (!cible) return aller(vueSur(district, taille));
    if (cible.sorte === 'commune') return aller(vueSur(cadreDeCommune(cible.commune.nom), taille));
    if (cible.sorte === 'service') return aller({ x: cible.service.p[0], y: cible.service.p[1], k: 20 });
    const traces = zonesDe(cible.quartier);
    const [x, y] = cible.quartier.p;
    if (!traces) return aller({ x, y, k: 24 });
    const v = vueSur(cadre(traces.flat()), taille, 0.45);
    aller({ ...v, k: Math.min(26, v.k) });
    // Seule une nouvelle demande déclenche le voyage, pas un changement de taille.
  }, [voyage]);

  /** Ce dont le nom, le point ou le dessin est sous le doigt. */
  function nomme(px: number, py: number): Trouve | null {
    const [x, y] = [px - taille.l / 2 + cx * k, py - taille.h / 2 + cy * k];
    const e = etiquettes.find((v) => {
      const b = boite(v);
      return (v.genre === 'commune' || v.genre === 'quartier') && x > b.x1 && x < b.x2 && y > b.y1 && y < b.y2;
    });
    const service = !e && services.findLast((s) => Math.abs(s.p[0] * k - x) < 15 * petit && y > s.p[1] * k - (estRond(s) ? 20 : 34) * petit && y < s.p[1] * k + 4);
    let trouve = service || undefined;
    if (!e && !trouve && (choisie || k >= K_QUARTIERS)) {
      let pres = 13;
      for (const s of choisis) {
        const d = Math.hypot(s.p[0] * k - x, s.p[1] * k - (k >= K_RONDS ? 8 * petit : 0) - y);
        if (d < pres) [pres, trouve] = [d, s];
      }
    }
    if (trouve) return { commune: communes.find((c) => c.nom === trouve.commune)!, quartier: null, service: trouve };
    for (const commune of communes) {
      if (e?.cle === commune.nom) return { commune, quartier: null };
      const quartier = commune.quartiers.find((q) => (e ? q.id === e.cle : k >= seuilPoint(q) && !zonesDe(q) && Math.hypot(q.p[0] * k - x, q.p[1] * k - y) < 12));
      if (quartier) return { commune, quartier };
    }
    return null;
  }

  /** La commune et le quartier sous un point de l'écran. */
  function dessous(px: number, py: number): Trouve | null {
    const n = nomme(px, py);
    if (n) return n;
    const p: Point = [cx + (px - taille.l / 2) / k, cy + (py - taille.h / 2) / k];
    const i = contours.findIndex((c) => dedans(p, c));
    if (i < 0) return null;
    const commune = communes[i]!;
    return { commune, quartier: zones.find(({ q, traces }) => q.commune === commune.nom && dedansTout(p, traces))?.q ?? null };
  }

  const { gestes, attrape } = useGestes(zone, taille, poser, (px, py) => {
    const d = dessous(px, py);
    if (!d) return onChoisir(null);
    if (d.service) return onChoisir({ sorte: 'service', service: d.service });
    const deja = choisie === d.commune.nom;
    onChoisir(d.quartier && (k >= K_QUARTIERS || deja) ? { sorte: 'quartier', quartier: d.quartier } : { sorte: 'commune', commune: d.commune });
  });

  const survoler = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.buttons) return setSurvol(null);
    const r = e.currentTarget.getBoundingClientRect();
    const [x, y] = [e.clientX - r.left, e.clientY - r.top];
    const d = dessous(x, y);
    setSurvol(d && { ...d, x, y });
  };

  // Les dessins grandissent un peu avec le zoom, mais moins vite que la carte.
  const echelle = Math.min(1.5, 0.5 + k * 0.09);
  const dessins = useMemo(() => {
    const avion = milieu(carte.aeroport);
    return [
      ...carte.reperes.map((r) => ({ dessin: r.dessin, nom: r.nom, p: projeter(r.lon, r.lat) })),
      { dessin: 'avion', nom: 'Aéroport', p: avion },
    ];
  }, [carte]);
  // De loin, le Plateau est trop petit pour porter tous ses bâtiments.
  const montres = dessins.filter((d) => k >= (AU_PLATEAU[d.nom] ?? 0));

  const choisie = cible && communeDe(cible);
  const petit = echelle * 0.72;
  const service = cible?.sorte === 'service' ? cible.service : null;
  // Deux dessins l'un sur l'autre : seul le plus important reste, l'autre revient en s'approchant.
  const services = useMemo(() => {
    const gardes: Service[] = [];
    const loin = (a: Point, b: Point, d: number) => Math.hypot(a[0] - b[0], a[1] - b[1]) * k > d * petit;
    communes
      .filter((c) => (choisie ? c.nom === choisie : k >= K_SERVICES))
      .flatMap((c) => c.services)
      .filter((s) => s !== service && !estRond(s) && k >= seuilService(s))
      .concat(service ?? [])
      .sort((a, b) => Number(b === service) - Number(a === service) || IMPORTANCE.indexOf(a.type) - IMPORTANCE.indexOf(b.type))
      .forEach((s) => {
        if (s === service || (gardes.every((g) => loin(g.p, s.p, g === service ? (estRond(g) ? 24 : 44) : 31)) && montres.every((d) => loin(d.p, s.p, 30)))) gardes.push(s);
      });
    // Du nord au sud : le plus proche passe devant.
    return gardes.sort((a, b) => Number(a === service) - Number(b === service) || a.p[1] - b.p[1]);
    // `montres` et `petit` ne dépendent que de `k`.
  }, [communes, choisie, service, k]);
  const choisis = useMemo(() => points.filter((s) => s !== service && (!choisie || s.commune === choisie)), [points, service, choisie]);
  const proches = k < K_RONDS ? [] : choisis.filter((s) => Math.abs(s.p[0] - cx) * k < taille.l / 2 + 20 && Math.abs(s.p[1] - cy) * k < taille.h / 2 + 20);
  const etiquettes = useMemo(() => {
    const ici = (p: Point) => ({ x: p[0] * k, y: p[1] * k });
    const nom = (c: CarteAbidjan['communes'][number]): Etiquette => {
      const fixe = CENTRES[c.nom];
      const vrai = ici(fixe ? projeter(...fixe) : milieu(c.trace));
      const large = k < K_LARGE ? AU_LARGE[c.nom] : undefined;
      const base = { cle: c.nom, texte: c.nom.toUpperCase(), taille: k < 2 ? 13 : k < 4 ? 15 : 19, genre: 'commune' as const, sous: mesure ? valeurCourte(mesure, communes.find((x) => x.nom === c.nom)!) : undefined };
      return large ? { ...base, ...ici(projeter(...large)), vers: vrai } : { ...base, ...vrai };
    };
    const important = (q: Quartier) => (q.genre !== 'cite' && (q.decret || (q.trace && !q.parent)) ? 0 : q.genre === 'quartier' ? 1 : q.genre === 'village' ? 2 : 3);
    const seuils = [3.6, K_LIEUX, K_LIEUX, K_POINTS];
    const nommer = (s: Service) => ({ cle: `s-${s.id}`, texte: s.nom.replace(' arrondissement', ''), x: s.p[0] * k, y: s.p[1] * k + 10, taille: 13, genre: 'repere' as const });
    const liste: Etiquette[] = [
      ...(service ? [{ ...nommer(service), toujours: true }] : []),
      // La commune choisie d'abord, puis les plus grandes.
      ...[...carte.communes].sort((a, b) => Number(b.nom === choisie) - Number(a.nom === choisie) || b.superficie - a.superficie).map(nom),
      ...EAUX.filter((e) => k >= e.k).map((e) => ({ cle: e.nom, texte: e.nom, ...ici(projeter(...e.ou)), taille: 14, genre: 'eau' as const })),
      // Une commune choisie : seuls ses quartiers sont nommés, pour ne pas les confondre avec les voisins.
      ...communes
        .filter((c) => !choisie || c.nom === choisie)
        .flatMap((c) => c.quartiers)
        .map((q) => ({ q, rang: important(q) }))
        .filter(({ q, rang }) => k >= (q.parent ? K_POINTS : seuils[rang]!))
        .sort((a, b) => a.rang - b.rang)
        .map(({ q }) => ({ cle: q.id, texte: q.nom, x: q.p[0] * k, y: q.p[1] * k + (zonesDe(q) ? 0 : 14), taille: k > 12 && !q.parent ? 16 : 14, genre: 'quartier' as const, sinon: zonesDe(q) ? [16, -30] : undefined })),
      ...(k >= 6 ? montres.map((d) => ({ cle: `d-${d.nom}`, texte: d.nom, x: d.p[0] * k, y: d.p[1] * k + 11, taille: 13, genre: 'repere' as const })) : []),
      ...(k >= K_NOMS_SERVICES ? services.filter((s) => s !== service).map(nommer) : []),
      ...(k >= K_NOMS_RONDS ? choisis.map(nommer) : []),
      ...(k >= 8 ? carte.ponts.map((p) => ({ cle: p.nom, texte: p.nom, ...ici(projeter(p.lon, p.lat)), taille: 13, genre: 'repere' as const })) : []),
      ...(k >= 1.8 ? [{ cle: 'banco', texte: 'Parc du Banco', ...ici(projeter(-4.052, 5.392)), taille: 14, genre: 'repere' as const }] : []),
    ];
    const obstacles: Boite[] = montres.map((d) => {
      const [x, y] = [d.p[0] * k, d.p[1] * k];
      return { x1: x - 13 * echelle, x2: x + 13 * echelle, y1: y - 34 * echelle, y2: y };
    });
    for (const s of services) {
      const { p, type } = s;
      const [x, y] = [p[0] * k, p[1] * k];
      const [l, h] = estRond(s) ? [8, 16] : type === 'chu' ? [17, 36] : [11, 28];
      obstacles.push({ x1: x - l * petit, x2: x + l * petit, y1: y - h * petit, y2: y });
    }
    return placer(liste, obstacles);
    // `montres` et `echelle` ne dépendent que de `k`.
  }, [carte, communes, k, choisie, services, choisis, mesure]);

  const deplacement = `translate(${(taille.l / 2 - cx * k).toFixed(2)} ${(taille.h / 2 - cy * k).toFixed(2)})`;
  const quartier = cible?.sorte === 'quartier' ? cible.quartier : null;
  const surligne = survol && (k >= K_QUARTIERS || survol.commune.nom === choisie) ? survol.quartier : null;
  /** Un îlot à cheval sur deux communes s'arrête à la limite. */
  const decoupe = (q: Quartier) => `url(#${clip}${communes.findIndex((c) => c.nom === q.commune)})`;
  const zoomer = (facteur: number) => aller({ ...vue, k: k * facteur });

  return (
    <div className={styles.cadre}>
      <div
        ref={zone}
        className={`${styles.zone} ${attrape ? styles.attrape : ''} ${survol ? styles.surLieu : ''}`}
        {...gestes}
        onPointerMove={(e) => {
          gestes.onPointerMove(e);
          survoler(e);
        }}
        onPointerLeave={() => setSurvol(null)}
      >
        <svg width={taille.l} height={taille.h} role="img" aria-label="Carte des quartiers d'Abidjan. La recherche et la liste donnent les mêmes informations.">
          <g transform={deplacement}>
            <g transform={`scale(${k})`} className={`${k < K_LARGE ? styles.deLoin : k >= K_RUES ? styles.dePres : ''} ${mesure ? styles.mesuree : ''}`} style={{ '--k': k } as CSSProperties}>
              <Terre carte={carte} communes={communes} clip={clip} mesure={mesure} />
              {k >= K_RUES && <g transform={ECHELLE_RUES}>{petites.map(({ cle, nom, d }) => (
                    <PetitesRues key={cle} nom={nom} d={d} />
                  ))}</g>}
              <Dessus carte={carte} communes={communes} clip={clip} />
              {/* Le voile fausserait la comparaison des teintes. */}
              {choisie && !mesure && <path d={chemin(carte.communes.filter((c) => c.nom !== choisie).map((c) => c.trace))} className={styles.voile} />}
              {surligne && zonesDe(surligne) && <path d={chemin(zonesDe(surligne)!)} clipPath={decoupe(surligne)} fillRule="evenodd" className={styles.survol} />}
              {choisie && <path d={chemin([carte.communes.find((c) => c.nom === choisie)!.trace])} className={styles.choisie} data-choisie={choisie} />}
              {quartier && zonesDe(quartier) && <path d={chemin(zonesDe(quartier)!)} clipPath={decoupe(quartier)} fillRule="evenodd" className={styles.quartierChoisi} />}
            </g>
            <g aria-hidden="true">
              {decor.arbres.map(([x, y], i) => (
                <g key={i} transform={`translate(${x * k} ${y * k}) scale(${Math.min(1.7, 0.18 + k * 0.17)})`}>
                  <Arbre />
                </g>
              ))}
              {k >= 1.8 &&
                decor.palmiers.map(([x, y], i) => (
                  <g key={i} transform={`translate(${x * k} ${y * k}) scale(${Math.min(1.5, 0.4 + k * 0.1)})`}>
                    <Palmier />
                  </g>
                ))}
              {montres.map((d) => (
                <g key={d.nom} transform={`translate(${d.p[0] * k} ${d.p[1] * k}) scale(${echelle})`}>
                  <Dessin nom={d.dessin} />
                </g>
              ))}
              {k < K_RONDS ? <PointsDeLoin points={choisis} k={k} /> : proches.map((s) => <PointDePres key={s.id} s={s} x={s.p[0] * k} y={s.p[1] * k} echelle={petit} />)}
              {service && <circle cx={service.p[0] * k} cy={service.p[1] * k - (estRond(service) ? 8 : service.type === 'chu' ? 18 : 12) * petit} r={(estRond(service) ? 16 : service.type === 'chu' ? 34 : 27) * petit} className={styles.marque} />}
              {services.map((s) => (
                <g key={s.id} transform={`translate(${s.p[0] * k} ${s.p[1] * k}) scale(${petit})`} data-service={s.type}>
                  <Dessin nom={s.type} />
                </g>
              ))}
            </g>
            {k >= K_LIEUX &&
              communes.flatMap((c) =>
                c.quartiers.filter((q) => !zonesDe(q) && k >= seuilPoint(q) && (!choisie || c.nom === choisie)).map((q) => <circle key={q.id} cx={q.p[0] * k} cy={q.p[1] * k} r="4" className={styles.point} />),
              )}
            {etiquettes.map((e) => (
              <g key={e.cle}>
                {e.vers && <path d={`M${e.x} ${e.y - 9}L${e.vers.x} ${e.vers.y}`} className={styles.trait} />}
                <text x={e.x} y={e.y} fontSize={e.taille} className={styles[e.genre]}>
                  {e.texte}
                </text>
                {e.sous && (
                  <text x={e.x} y={e.y + SOUS} fontSize={14} className={styles.quartier}>
                    {e.sous}
                  </text>
                )}
              </g>
            ))}
            {quartier && !zonesDe(quartier) && <circle cx={quartier.p[0] * k} cy={quartier.p[1] * k} r="22" className={styles.marque} />}
          </g>
        </svg>
        {survol && <Bulle {...survol} l={taille.l} />}
      </div>
      <div className={styles.boutons}>
        <button type="button" onClick={() => zoomer(1.8)} aria-label="Agrandis la carte" disabled={k >= K_MAX * 0.99}>
          +
        </button>
        <button type="button" onClick={() => zoomer(1 / 1.8)} aria-label="Réduis la carte" disabled={k <= kMin * 1.02}>
          −
        </button>
      </div>
      <div className={styles.vues}>
        <button type="button" onClick={() => aller(vueSur(district, taille))}>
          Tout le district
        </button>
        <button type="button" onClick={() => aller(vueSur(VILLE, taille))}>
          La ville
        </button>
      </div>
      <a className={styles.credit} href="https://www.openstreetmap.org/copyright">
        © contributeurs OpenStreetMap
      </a>
    </div>
  );
}

const Bulle = ({ commune, quartier, service, x, y, l }: Trouve & { x: number; y: number; l: number }) => {
  // Près d'un bord, la bulle passe de l'autre côté.
  const tx = x < 130 ? '-12px' : x > l - 130 ? 'calc(-100% + 12px)' : '-50%';
  const ty = y < 90 ? '24px' : 'calc(-100% - 14px)';
  return (
    <div className={styles.bulle} style={{ transform: `translate(${x}px, ${y}px) translate(${tx}, ${ty})` }}>
      <strong>{(service ?? quartier ?? commune).nom}</strong>
      {service ? `${SERVICES[service.type]}, commune : ${commune.nom}` : quartier ? `Commune : ${commune.nom}` : 'Commune'}
    </div>
  );
};
