"""Pâtés de maisons : les surfaces fermées par les rues, et leur rattachement au quartier le plus proche."""
import heapq, math
from collections import defaultdict

M_LAT = 110_600
M_LON = 111_320 * math.cos(math.radians(5.36))
# Traverser un grand axe coûte cher : un quartier s'arrête plus volontiers au boulevard qu'à la ruelle.
PASSAGE = {'rail': 5, 'rapide': 5, 'principale': 4, 'rue': 1.8, 'petite': 1}
AIRE_MAX = 400_000  # m² : au-delà, ce n'est plus un pâté de maisons.


def dist(a, b):
    return math.hypot((a[0] - b[0]) * M_LON, (a[1] - b[1]) * M_LAT)


def troncons(voies, simplifier, metres):
    """Coupe les voies à chaque carrefour, puis les allège sans déplacer les carrefours."""
    degre = defaultdict(int)
    for _, pts in voies:
        for i, p in enumerate(pts): degre[p] += 1 if i in (0, len(pts) - 1) else 2
    out, vus = [], set()
    for classe, pts in voies:
        debut = 0
        for i in range(1, len(pts)):
            if i == len(pts) - 1 or degre[pts[i]] != 2:
                t = pts[debut:i + 1]
                debut = i
                k = (min(t[0], t[-1]), max(t[0], t[-1]), len(t), min(t[1], t[-2]))
                if k in vus or (t[0] == t[-1] and len(t) < 4): continue
                vus.add(k)
                out.append((classe, simplifier(t, metres)))
    return out


def aire_centre(a):
    x0, y0 = a[0]
    s = cx = cy = 0
    for (x1, y1), (x2, y2) in zip(a, a[1:] + a[:1]):
        x1, y1, x2, y2 = (x1 - x0) * M_LON, (y1 - y0) * M_LAT, (x2 - x0) * M_LON, (y2 - y0) * M_LAT
        c = x1 * y2 - x2 * y1
        s += c; cx += (x1 + x2) * c; cy += (y1 + y2) * c
    if abs(s) < 1: return 0, a[0]
    return s / 2, (x0 + cx / (3 * s) / M_LON, y0 + cy / (3 * s) / M_LAT)


def ilots(tr):
    """Fait le tour de chaque surface fermée. Rend les îlots et, pour chaque côté de tronçon, l'îlot qu'il borde."""
    bouts = defaultdict(set)
    for i, (_, t) in enumerate(tr): bouts[t[0]].add(i); bouts[t[-1]].add(i)
    # Les impasses ne ferment rien.
    morts, file = set(), [n for n, v in bouts.items() if len(v) == 1 and tr[next(iter(v))][1][0] != tr[next(iter(v))][1][-1]]
    while file:
        n = file.pop()
        vifs = [i for i in bouts[n] if i not in morts]
        if len(vifs) != 1 or tr[vifs[0]][1][0] == tr[vifs[0]][1][-1]: continue
        i = vifs[0]
        morts.add(i)
        t = tr[i][1]
        file.append(t[-1] if t[0] == n else t[0])
    geo = lambda h: tr[h[0]][1] if h[1] == 0 else tr[h[0]][1][::-1]
    depart = defaultdict(list)
    for i, (_, t) in enumerate(tr):
        if i in morts: continue
        for sens in (0, 1):
            g = geo((i, sens))
            depart[g[0]].append((math.atan2((g[1][1] - g[0][1]) * M_LAT, (g[1][0] - g[0][0]) * M_LON), (i, sens)))
    suivant = {}
    for n, l in depart.items():
        l.sort()
        for j, (_, h) in enumerate(l): suivant[(h[0], 1 - h[1])] = l[j - 1][1]
    surfaces, borde = [], {}
    for h0 in suivant:
        if h0 in borde: continue
        tour, h = [], h0
        while h not in borde:
            borde[h] = -1
            tour.append(h)
            h = suivant[h]
        a = [p for x in tour for p in geo(x)[:-1]]
        aire, c = aire_centre(a)
        if 0 < aire < AIRE_MAX:
            for x in tour: borde[x] = len(surfaces)
            surfaces.append({'trace': a + a[:1], 'centre': c, 'aire': aire, 'tour': tour})
    return surfaces, borde, geo


def rattacher(tr, surfaces, borde, germes, permis, rayon):
    """Chaque îlot va au quartier le plus proche, de proche en proche à travers les rues."""
    voisins = defaultdict(list)
    for (i, sens), a in borde.items():
        b = borde.get((i, 1 - sens), -1)
        if a >= 0 and b >= 0 and a != b: voisins[a].append((b, PASSAGE[tr[i][0]]))
    a_qui, file = {}, []
    for g, (p, base) in enumerate(germes):
        for d, s in base: heapq.heappush(file, (d, g, s))
    while file:
        d, g, s = heapq.heappop(file)
        if s in a_qui: continue
        a_qui[s] = g
        for v, prix in voisins[s]:
            if v in a_qui or not permis(v) or dist(surfaces[v]['centre'], germes[g][0]) > rayon: continue
            heapq.heappush(file, (d + dist(surfaces[s]['centre'], surfaces[v]['centre']) * prix, g, v))
    return a_qui


def reunir(membres, surfaces, borde, geo):
    """Le contour d'un groupe d'îlots : les côtés dont l'autre bord est ailleurs."""
    dedans = set(membres)
    cotes = [h for s in membres for h in surfaces[s]['tour'] if borde.get((h[0], 1 - h[1]), -1) not in dedans]
    par_debut = defaultdict(list)
    for h in cotes: par_debut[geo(h)[0]].append(h)
    out = []
    while par_debut:
        n = next(iter(par_debut))
        a = [n]
        while True:
            l = par_debut.get(a[-1])
            if not l: break
            h = l.pop()
            if not l: del par_debut[a[-1]]
            a += geo(h)[1:]
            if a[-1] == n: break
        if len(a) > 3 and a[0] == a[-1]: out.append(a)
    return out
