import { memo, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import type { CarteAbidjan, CarteVille, Point } from '../data/types';
import { estRond, SERVICES, type CommuneCarte, type Quartier, type Service } from './abidjan';
import styles from './Carte.module.css';
import type { Decor } from './decor';
import { Arbre, Dessin, Palmier } from './Dessins';
import { boite, placer, type Boite, type Etiquette, SOUS } from './etiquettes';
import { cadre, chemin, cheminRues, dedans, dedansTout, ECHELLE_RUES, projeter } from './projection';
import { PointDePres, PointsDeLoin } from './Points';
import { usePetitesRues } from './usePetitesRues';
import { useGestes } from './useGestes';
import { K_MAX, useTaille, useVue, vueSur } from './useVue';

export type Cible = { sorte: 'commune'; commune: CommuneCarte } | { sorte: 'quartier'; quartier: Quartier } | { sorte: 'service'; service: Service };

export const communeDe = (c: Cible): string => (c.sorte === 'commune' ? c.commune.nom : c.sorte === 'quartier' ? c.quartier.commune : c.service.commune);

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

const K_LARGE = 2.6;

const milieu = (trace: readonly Point[]): Point => {
  const c = cadre(trace);
  return [c.x + c.l / 2, c.y + c.h / 2];
};

/** Un lieu sans contour apparaît comme un point : tôt s'il est isolé, plus tard dans un grand quartier. */
const seuilPoint = (q: Quartier) => (q.parent || q.genre === 'cite' || q.genre === 'hameau' ? K_POINTS : K_LIEUX);

const zonesDe = (q: Quartier) => q.trace ?? q.zone ?? null;

interface BaseProps {
  carte: CarteAbidjan;
  communes: readonly CommuneCarte[];
}

/** Un chiffre par commune, dit par la couleur. */
export interface Teintes {
  couleur: (commune: string) => string;
  valeur: (commune: string) => string;
}

interface CoucheProps extends BaseProps {
  clip: string;
}

/** Ce qui se trouve sous le doigt. */
interface Trouve {
  commune: CommuneCarte;
  quartier: Quartier | null;
  service?: Service;
}

/** La terre et la couleur de chaque quartier. Rien ici ne change quand on se déplace. */
const Terre = memo(function Terre({ carte, communes, clip, mesure, decor }: CoucheProps & { mesure: Teintes | null; decor: Decor }) {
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
        const teinter = (q: Quartier) => <path key={q.id} d={chemin(zonesDe(q)!)} fill={decor.teinte(q)} fillRule="evenodd" />;
        const { quartiers } = communes[i]!;
        return (
          <g key={c.nom} clipPath={`url(#${clip}${i})`}>
            <path d={chemin([c.trace])} fill={(mesure?.couleur ?? decor.fond)(c.nom)} data-terre={c.nom} />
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
const Dessus = memo(function Dessus({ carte, communes, clip }: Omit<CoucheProps, 'carte'> & { carte: CarteAbidjan & Partial<Pick<CarteVille, 'cours'>> }) {
  const voie = (classe: keyof CarteAbidjan['routes']) => <path d={cheminRues(carte.routes[classe])} transform={ECHELLE_RUES} className={styles[classe]} />;
  const limites = (liste: readonly Quartier[], classe: string | undefined) => <path d={liste.map((q) => chemin(zonesDe(q)!)).join('')} className={classe} />;
  return (
    <>
      {carte.cours && (
        <>
          <path d={cheminRues(carte.cours.stream)} transform={ECHELLE_RUES} className={styles.ruisseau} />
          <path d={cheminRues(carte.cours.river)} transform={ECHELLE_RUES} className={styles.riviere} />
        </>
      )}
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

interface CarteProps extends BaseProps {
  cible: Cible | null;
  onChoisir: (cible: Cible | null) => void;
  /** La famille de points choisie. */
  points: readonly Service[];
  /** Ce que disent les couleurs. Rien : une couleur par commune. */
  mesure: Teintes | null;
  decor: Decor;
  /** Dans une ville vue en entier, seuls ces lieux ont leur dessin : les noms des quartiers gardent la place. */
  ouverts?: readonly Service['type'][];
  /** Change à chaque demande de voyage, même vers le même endroit. */
  voyage: number;
}

export function Carte({ carte, communes, cible, points, mesure, decor, ouverts, onChoisir, voyage }: CarteProps) {
  const zone = useRef<HTMLDivElement>(null);
  const taille = useTaille(zone);
  const district = useMemo(() => {
    const c = cadre(carte.communes.flatMap((x) => x.trace));
    return { ...c, h: c.h + decor.marge };
  }, [carte, decor]);
  /** Une seule commune : la page d'une grande ville, dont les villages sont loin autour. */
  const seule = communes.length === 1;
  const { vue, kMin, poser, aller } = useVue(seule ? decor.ville : district, district, taille);
  const { x: cx, y: cy, k } = vue;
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

  /** On désigne un quartier plutôt que sa commune. */
  const parQuartier = seule || k >= K_QUARTIERS;

  const cadreDeCommune = (nom: string) => (seule ? decor.ville : cadre(carte.communes.find((c) => c.nom === nom)!.trace));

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
    if (!e && !trouve && (choisie || parQuartier)) {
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
    onChoisir(d.quartier && (parQuartier || deja) ? { sorte: 'quartier', quartier: d.quartier } : { sorte: 'commune', commune: d.commune });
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
  const montres = dessins.filter((d) => k >= (decor.attendre[d.nom] ?? 0));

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
      .filter((s) => s !== service && !estRond(s) && (!seule || k >= K_CENTRES ? k >= seuilService(s) : ouverts?.includes(s.type)))
      .concat(service ?? [])
      .sort((a, b) => Number(b === service) - Number(a === service) || IMPORTANCE.indexOf(a.type) - IMPORTANCE.indexOf(b.type))
      .forEach((s) => {
        if (s === service || (gardes.every((g) => loin(g.p, s.p, g === service ? (estRond(g) ? 24 : 44) : 31)) && montres.every((d) => loin(d.p, s.p, 30)))) gardes.push(s);
      });
    // Du nord au sud : le plus proche passe devant.
    return gardes.sort((a, b) => Number(a === service) - Number(b === service) || a.p[1] - b.p[1]);
    // `montres` et `petit` ne dépendent que de `k`.
  }, [communes, choisie, service, ouverts, k]);
  const choisis = useMemo(() => points.filter((s) => s !== service && (!choisie || s.commune === choisie)), [points, service, choisie]);
  const proches = k < K_RONDS ? [] : choisis.filter((s) => Math.abs(s.p[0] - cx) * k < taille.l / 2 + 20 && Math.abs(s.p[1] - cy) * k < taille.h / 2 + 20);
  const etiquettes = useMemo(() => {
    const ici = (p: Point) => ({ x: p[0] * k, y: p[1] * k });
    const nom = (c: CarteAbidjan['communes'][number]): Etiquette => {
      const fixe = decor.centres[c.nom];
      const vrai = ici(fixe ? projeter(...fixe) : milieu(c.trace));
      const large = k < K_LARGE ? decor.auLarge[c.nom] : undefined;
      const base = { cle: c.nom, texte: c.nom.toUpperCase(), taille: k < 2 ? 13 : k < 4 ? 15 : 19, genre: 'commune' as const, sous: mesure?.valeur(c.nom) };
      return large ? { ...base, ...ici(projeter(...large)), vers: vrai } : { ...base, ...vrai };
    };
    const important = (q: Quartier) => (q.genre !== 'cite' && (q.decret || (q.trace && !q.parent)) ? 0 : q.genre === 'quartier' ? 1 : q.genre === 'village' ? 2 : 3);
    // Une ville seule n'a pas de noms de communes à protéger : ses quartiers sont nommés d'emblée.
    const seuils = [seule ? 0 : 3.6, seule ? 0 : K_LIEUX, K_LIEUX, K_POINTS];
    const nommer = (s: Service) => ({ cle: `s-${s.id}`, texte: s.nom.replace(' arrondissement', ''), x: s.p[0] * k, y: s.p[1] * k + 10, taille: 13, genre: 'repere' as const });
    const liste: Etiquette[] = [
      ...(service ? [{ ...nommer(service), toujours: true }] : []),
      // La commune choisie d'abord, puis les plus grandes.
      ...(seule ? [] : [...carte.communes]).sort((a, b) => Number(b.nom === choisie) - Number(a.nom === choisie) || b.superficie - a.superficie).map(nom),
      ...decor.eaux.filter((e) => k >= e.k).map((e) => ({ cle: e.nom, texte: e.nom, ...ici(projeter(...e.ou)), taille: 14, genre: 'eau' as const })),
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
      ...decor.lieux.filter((l) => k >= l.k).map((l) => ({ cle: `l-${l.nom}`, texte: l.nom, ...ici(projeter(...l.ou)), taille: 14, genre: 'repere' as const })),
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
  }, [carte, communes, decor, k, choisie, services, choisis, mesure]);

  const deplacement = `translate(${(taille.l / 2 - cx * k).toFixed(2)} ${(taille.h / 2 - cy * k).toFixed(2)})`;
  const quartier = cible?.sorte === 'quartier' ? cible.quartier : null;
  const surligne = survol && (parQuartier || survol.commune.nom === choisie) ? survol.quartier : null;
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
        <svg width={taille.l} height={taille.h} role="img" aria-label={`${decor.titre}. La recherche et la liste donnent les mêmes informations.`}>
          <g transform={deplacement}>
            <g transform={`scale(${k})`} className={`${k < K_LARGE ? styles.deLoin : k >= K_RUES ? styles.dePres : ''} ${mesure ? styles.mesuree : ''}`} style={{ '--k': k } as CSSProperties}>
              <Terre carte={carte} communes={communes} clip={clip} mesure={mesure} decor={decor} />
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
          {decor.tout}
        </button>
        <button type="button" onClick={() => aller(vueSur(decor.ville, taille))}>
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
