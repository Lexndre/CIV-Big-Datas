"""Prépare donnees/abidjan.json à partir d'OpenStreetMap (licence ODbL).

    python3 outils/abidjan.py               refait le fichier avec l'extrait déjà téléchargé
    python3 outils/abidjan.py --telecharger  reprend d'abord un extrait à jour

L'extrait reste dans outils/brut/. Aucune position n'est inventée : tout vient d'OpenStreetMap.
"""
import json, math, re, sys, time, unicodedata, urllib.parse, urllib.request
from collections import Counter, defaultdict
from pathlib import Path

from ilots import dist, ilots, rattacher, reunir, troncons

ICI = Path(__file__).resolve().parent
BRUT = ICI / 'brut'
SORTIE = ICI.parent / 'donnees' / 'abidjan.json'
# Mis de côté : la carte ne montre pas encore ces lieux.
SORTIE_RUES = ICI.parent / 'donnees' / 'abidjan-rues'
SORTIE_POINTS = ICI.parent / 'donnees' / 'abidjan-points.json'
SORTIE_LIEUX = ICI.parent / 'donnees' / 'abidjan-lieux.json'
CADRE = (5.18, -4.42, 5.72, -3.68)  # sud, ouest, nord, est
B = ','.join(map(str, CADRE))

REQUETES = {
    'limites': f'relation[boundary=administrative][admin_level~"^(4|7|8|9|10)$"]({B});out geom;',
    'lieux': f'(nwr[amenity~"^(pharmacy|bank|hospital|clinic|marketplace|university|police|fire_station|bus_station|ferry_terminal)$"]({B});'
             f'nwr[shop~"^(supermarket|mall)$"]({B});nwr[healthcare~"^(hospital|clinic|centre)$"]({B}););out center tags;',
    'eau': f'(way[natural=coastline]({B});relation[natural=water]({B});way[natural=water][name]({B}););out geom;',
    'axes': f'(way[highway~"^(motorway|trunk|primary)$"]({B});nwr[aeroway=aerodrome]({B});nwr[leisure=nature_reserve]({B});'
            f'nwr[boundary~"protected_area|national_park"]({B});way[railway=rail]({B});'
            f'node[place~"suburb|quarter|neighbourhood|village"]({B}););out geom;',
    'quartiers': f'(wr[place~"^(suburb|quarter|neighbourhood|village|hamlet)$"]({B});wr[landuse=residential][name]({B});node[place=hamlet]({B}););out geom;',
    'rues': f'way[highway~"^(secondary|tertiary)$"]({B});out geom;',
    'reperes': f'nwr[name~"Cath.drale Saint.Paul|Pyramide|Stade|H.tel Ivoire|Tour F|Palais de la Culture|Phare|Jardin Botanique|Port Autonome"][!highway][!shop]({B});out center tags;',
}
REQUETES['mairies'] = f'(nwr[amenity=townhall]({B});nwr[name~"^(mairie|h[oô]tel (de ville|communal|du district))",i]({B}););out center tags;'

# Toutes les petites rues, en quatre morceaux pour ménager le serveur.
MILIEU = (5.37, -4.02)
for i, (s_, n_) in enumerate(((CADRE[0], MILIEU[0]), (MILIEU[0], CADRE[2]))):
    for j, (o_, e_) in enumerate(((CADRE[1], MILIEU[1]), (MILIEU[1], CADRE[3]))):
        REQUETES[f'petites-{i}{j}'] = f'way[highway~"^(residential|unclassified|living_street|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link)$"]({s_},{o_},{n_},{e_});out geom;'

COMMUNES = {
    'Abobo': 3377895, 'Adjamé': 3377835, 'Anyama': 3377941, 'Attécoubé': 3377820, 'Bingerville': 3377922, 'Cocody': 3363950,
    'Koumassi': 3377741, 'Marcory': 3308780, 'Plateau': 3308306, 'Port-Bouët': 3377873, 'Songon': 3377972, 'Treichville': 3308305,
    'Yopougon': 3377881,
}
PARC_BANCO, AEROPORT = 3377821, 22703800
TYPES = {'pharmacy': 'pharmacie', 'bank': 'banque', 'supermarket': 'magasin', 'mall': 'magasin', 'hospital': 'sante', 'clinic': 'sante',
         'centre': 'sante', 'marketplace': 'marche', 'bus_station': 'gare', 'ferry_terminal': 'gare', 'university': 'universite',
         'police': 'secours', 'fire_station': 'secours'}
TRANSFERT = re.compile(r'^(agence )?(western union|orange money|mtn|moneygram|moov|wave|ria)\b', re.I)
# Un cabinet porte souvent le nom d'une personne : on ne le reprend pas.
ECARTES = re.compile(r'\b(cabinet|dr|docteur)\b', re.I)
# Lieux fermés, ou dont le nom est illisible.
ILLISIBLES = re.compile(r'\bferm[ée]\b|^(clin|baaba)$', re.I)

M_LAT = 110_600
M_LON = 111_320 * math.cos(math.radians(5.36))


def telecharger(noms=None):
    BRUT.mkdir(exist_ok=True)
    for nom, q in REQUETES.items():
        if noms and nom not in noms: continue
        corps = urllib.parse.urlencode({'data': '[out:json][timeout:90];' + q}).encode()
        requete = urllib.request.Request('https://overpass-api.de/api/interpreter', corps, {'User-Agent': 'open-data-research/1.0'})
        for essai in range(4):
            try:
                with urllib.request.urlopen(requete, timeout=120) as r:
                    donnees = json.load(r)
                break
            except (OSError, ValueError):  # serveur saturé
                if essai == 3: raise
                time.sleep(20)
        if not donnees['elements']:
            sys.exit(f'Réponse vide pour {nom} : réessaie plus tard.')
        (BRUT / f'{nom}.json').write_text(json.dumps(donnees))
        time.sleep(3)


def simplifier(pts, metres):
    """Douglas-Peucker. Les deux bouts restent en place, donc deux communes voisines gardent la même ligne."""
    if len(pts) < 3:
        return pts
    garde, pile = {0, len(pts) - 1}, [(0, len(pts) - 1)]
    if pts[0] == pts[-1]:
        loin = max(range(len(pts)), key=lambda i: math.dist(pts[i], pts[0]))
        garde.add(loin)
        pile = [(0, loin), (loin, len(pts) - 1)]
    while pile:
        a, b = pile.pop()
        (x1, y1), (x2, y2) = pts[a], pts[b]
        dx, dy = (x2 - x1) * M_LON, (y2 - y1) * M_LAT
        long = math.hypot(dx, dy) or 1e-9
        pire, k = metres, None
        for i in range(a + 1, b):
            px, py = (pts[i][0] - x1) * M_LON, (pts[i][1] - y1) * M_LAT
            t = max(0, min(1, (px * dx + py * dy) / long**2))
            d = math.hypot(px - t * dx, py - t * dy)
            if d > pire:
                pire, k = d, i
        if k:
            garde.add(k)
            pile += [(a, k), (k, b)]
    return [pts[i] for i in sorted(garde)]


ligne = lambda g: [(p['lon'], p['lat']) for p in g]


def chainer(segs):
    segs, out = [s for s in segs if len(s) > 1], []
    while segs:
        a = segs.pop(0)
        avance = True
        while a[0] != a[-1] and avance:
            avance = False
            for i, s in enumerate(segs):
                if s[0] == a[-1]: a = a + s[1:]
                elif s[-1] == a[-1]: a = a + s[::-1][1:]
                elif s[-1] == a[0]: a = s[:-1] + a
                elif s[0] == a[0]: a = s[::-1][:-1] + a
                else: continue
                segs.pop(i)
                avance = True
                break
        out.append(a)
    return out


def anneaux(rel, metres, roles=('outer', '')):
    segs = [simplifier(ligne(m['geometry']), metres) for m in rel['members'] if m['type'] == 'way' and m['role'] in roles and m.get('geometry')]
    return [a for a in chainer(segs) if a[0] == a[-1] and len(a) > 3]


def rogner(poly, cadre):
    s, o, n, e = cadre
    for axe, borne, signe in ((0, o, 1), (0, e, -1), (1, s, 1), (1, n, -1)):
        out = []
        for a, b in zip(poly, poly[1:] + poly[:1]):
            da, db = (a[axe] - borne) * signe, (b[axe] - borne) * signe
            if da >= 0: out.append(a)
            if (da >= 0) != (db >= 0):
                t = da / (da - db)
                out.append((a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])))
        poly = out
        if not poly: break
    return poly


def dedans(p, polys):
    x, y = p
    r = False
    for a in polys:
        for (x1, y1), (x2, y2) in zip(a, a[1:] + a[:1]):
            if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: r = not r
    return r


def tranches(polys, y):
    xs = sorted((x2 - x1) * (y - y1) / (y2 - y1) + x1 for a in polys for (x1, y1), (x2, y2) in zip(a, a[1:] + a[:1]) if (y1 > y) != (y2 > y))
    return list(zip(xs[::2], xs[1::2]))


def superficies(polys, eau, pas=40):
    """Surface totale et surface de terre, en km², par bandes de 40 m."""
    ys = [p[1] for a in polys for p in a]
    y, total, mouille = min(ys) + pas / 2 / M_LAT, 0, 0
    while y < max(ys):
        t = tranches(polys, y)
        total += sum(b - a for a, b in t)
        # Réunion des plans d'eau, pour ne pas compter deux fois ceux qui se touchent.
        e = []
        for a, b in sorted(x for grp in eau for x in tranches(grp, y)):
            if e and a <= e[-1][1]: e[-1][1] = max(e[-1][1], b)
            else: e.append([a, b])
        mouille += sum(max(0, min(b, d) - max(a, c)) for a, b in t for c, d in e)
        y += pas / M_LAT
    k = M_LON * pas / 1e6
    return round(total * k, 1), round((total - mouille) * k, 1)


def cle(nom):
    s = unicodedata.normalize('NFD', (nom or '').replace('’', "'")).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


# Orthographes différentes d'un même nom, entre un contour et son point.
MEMES = {'palmeraies': 'palmeraie', 'abodoume village': 'abobo doume village', 'sante 2 mossikro': 'moussikro', 'jerusalem residentiel': 'jerusalem residentiel',
         'djene ecare': 'djene', 'adjouffou': 'adjoufou', 'adjifou un': 'adjoufou', 'les palmeraies': 'palmeraie', 'riviera palmeraie': 'palmeraie', 'jerusalem': 'jerusalem'}
NOMS = {'8e et 9e tranche': '8ᵉ et 9ᵉ tranche', 'Camp Militaire': 'Camp militaire', 'Oribat Cité Don Mello': 'Cité Don Mello', 'Zone Industriele de Treichville': 'Zone industrielle de Treichville',
        'Abobo Adjame': 'Abobo Adjamé', 'Cite angré Star 9B': 'Cité Angré Star 9B', 'Cite universitaire Abobo 1': 'Cité universitaire Abobo 1'}
# Une habitation porte un nom de famille, un échangeur n'est pas un quartier.
PAS_UN_QUARTIER = re.compile(r'fadiga|administrative|financi[èe]re|[ée]changeur|immeuble|\bhome\b|\bhouse\b', re.I)
CITE = re.compile(r"^(cit[ée]|r[ée]sidences?|les r[ée]sidences|lauriers|rosiers?|sci les|star|abri 2000|sipim|vision 2000)\b", re.I)
# Les bâtiments dessinés sur la carte : dessin, nom affiché, nom dans OpenStreetMap.
REPERES = [('cathedrale', 'Cathédrale Saint-Paul', "Cathédrale Saint Paul d'Abidjan"), ('pyramide', 'La Pyramide', 'La Pyramide'), ('stade', 'Stade Félix-Houphouët-Boigny', 'Stade Félix Houphouët-Boigny'),
           ('tour', 'Tour F', 'Tour F'), ('hotel', 'Hôtel Ivoire', 'Sofitel Abidjan Hôtel Ivoire'), ('culture', 'Palais de la Culture', "Palais de la Culture d'Abidjan"),
           ('stade', 'Stade Alassane-Ouattara', 'Stade Olympique Alassane Ouattara d’Ébimpé'), ('phare', 'Phare de Port-Bouët', 'Phare de Port-Bouët'), ('jardin', 'Jardin botanique', 'Jardin Botanique de Bingerville'),
           ('port', "Port d'Abidjan", 'Port Autonome d’Abidjan')]
RAYON_ZONE = 800  # mètres : au-delà, un pâté de maisons n'est plus rattaché au quartier.
MEME_ENDROIT = 1500  # mètres : au-delà, deux noms identiques sont deux endroits différents.


def cle_quartier(nom, commune):
    k = re.sub(r'^(quartier|q) ', '', cle(nom))
    k = re.sub(rf'^{cle(commune)} (?=[a-z]{{4}})', '', k)
    return MEMES.get(k, k)


def coeur(polys):
    """Le point le plus loin des bords, pour y poser le nom."""
    ps = [p for a in polys for p in a]
    (x1, x2), (y1, y2) = ((min(p[i] for p in ps), max(p[i] for p in ps)) for i in (0, 1))
    mieux, d = None, -1
    for i in range(1, 16):
        for j in range(1, 16):
            q = (x1 + (x2 - x1) * i / 16, y1 + (y2 - y1) * j / 16)
            if not dedans(q, polys): continue
            e = 1e9
            for a in polys:
                for (ax, ay), (bx, by) in zip(a, a[1:]):
                    ux, uy, vx, vy = (bx - ax) * M_LON, (by - ay) * M_LAT, (q[0] - ax) * M_LON, (q[1] - ay) * M_LAT
                    t = max(0, min(1, (ux * vx + uy * vy) / ((ux * ux + uy * uy) or 1)))
                    e = min(e, math.hypot(vx - t * ux, vy - t * uy))
            if e > d: mieux, d = q, e
    return mieux or ps[0]


def contours_de(x, metres=2):
    if x['type'] == 'way':
        a = ligne(x.get('geometry', []))
        return [simplifier(a, metres)] if len(a) > 3 and a[0] == a[-1] else []
    return anneaux(x, metres) if x['type'] == 'relation' else []


def rassembler_quartiers(points, limites, autres, ou):
    """Un quartier = un nom dans une commune. Contour réel s'il existe, sinon son point."""
    out, par_cle = [], {}
    def ajouter(nom, commune, p, genre, x, trace=None, grand=False):
        nom = NOMS.get(nom, nom).replace("'", '’')
        k = (cle_quartier(nom, commune), commune)
        q = next((q for q in par_cle.get(k, []) if (dedans(q['p'], trace) if trace else False) or dist(q['p'], p) < (400 if trace and not grand else MEME_ENDROIT)), None)
        if q is None and trace and not grand and any(g.get('trace') and (dedans(p, g['trace']) or dist(g['p'], p) < MEME_ENDROIT) for g in par_cle.get(k, [])):
            return  # un morceau du quartier déjà dessiné
        if q is None:
            q = {'id': x['type'][0] + str(x['id']), 'nom': nom, 'commune': commune, 'genre': 'cite' if CITE.search(nom) else genre, 'p': p, 'autres': set()}
            par_cle.setdefault(k, []).append(q)
            out.append(q)
        elif cle(nom) != cle(q['nom']) and re.sub(r'^quartier ', '', cle(nom)) != re.sub(r'^quartier ', '', cle(q['nom'])): q['autres'].add(nom)
        if trace and not q.get('trace'): q['trace'], q['grand'], q['p'] = trace, grand, coeur(trace)
    rangs = {'suburb': 0, 'quarter': 1, 'village': 2, 'neighbourhood': 3, 'hamlet': 4}
    genres = {'village': 'village', 'hamlet': 'hameau'}
    for x in sorted(points, key=lambda x: (rangs[x['tags']['place']], x['id'])):
        nom, c = re.sub(r'\s+', ' ', x['tags']['name']).strip(), ou((x['lon'], x['lat']))
        if c and cle(nom) not in (cle(c), 'le ' + cle(c)) and not PAS_UN_QUARTIER.search(nom):
            ajouter(nom, c, (x['lon'], x['lat']), genres.get(x['tags']['place'], 'quartier'), x)
    for x, grand in [(x, True) for x in limites] + [(x, False) for x in autres]:
        nom, t = x['tags'].get('name'), contours_de(x)
        if not nom or not t or PAS_UN_QUARTIER.search(nom): continue
        nom = re.sub(r'\s+', ' ', nom).strip()
        p = coeur(t)
        c = ou(p)
        if not c or cle(nom) in (cle(c), 'le ' + cle(c)): continue
        if not grand and 'place' not in x['tags'] and (cle_quartier(nom, c), c) not in par_cle and not re.match(r'cit[ée]\b', nom, re.I): continue
        ajouter(nom, c, p, 'quartier', x, t, grand)
    grands = [q for q in out if q.get('grand')]
    for q in out:
        d = next((g for g in grands if g is not q and dedans(q['p'], g['trace'])), None)
        if d and not q.get('grand'): q['dans'] = d['id']
    return out


def decouper(quartiers, voies, traces):
    """Donne à chaque quartier sans contour les pâtés de maisons qui l'entourent, commune par commune."""
    tr = troncons(voies, simplifier, 2)
    surfaces, borde, geo = ilots(tr)
    boites = {n: (min(p[0] for p in t[0]), min(p[1] for p in t[0]), max(p[0] for p in t[0]), max(p[1] for p in t[0])) for n, t in traces.items()}
    def ou(p): return next((n for n, t in traces.items() if (b := boites[n])[0] <= p[0] <= b[2] and b[1] <= p[1] <= b[3] and dedans(p, t)), None)
    # Un îlot à cheval sur une limite compte dans les deux communes : la carte le coupe à la limite.
    for x in surfaces: x['communes'] = {ou(x['centre'])} | {ou(p) for p in x['trace'][::3]}
    for c in COMMUNES:
        ici = [i for i, x in enumerate(surfaces) if c in x['communes']]
        grands = [q['trace'] for q in quartiers if q.get('grand') and q['commune'] == c]
        libres = {i for i in ici if not any(dedans(surfaces[i]['centre'], g) for g in grands)}
        concernes = [q for q in quartiers if q['commune'] == c and not q.get('trace') and 'dans' not in q]
        germes = []
        for q in concernes:
            autour = [(dist(q['p'], surfaces[i]['centre']), i) for i in libres]
            pres = sorted((0 if d < 900 and dedans(q['p'], [surfaces[i]['trace']]) else 1 + min(dist(q['p'], v) for v in surfaces[i]['trace']), i) for d, i in autour if d < 900)
            pres = [x for x in pres if x[0] < 200][:4]
            germes.append((q['p'], pres))
        a_qui = rattacher(tr, surfaces, borde, germes, libres.__contains__, RAYON_ZONE)
        membres = defaultdict(list)
        for i, g in a_qui.items(): membres[g].append(i)
        for g, l in membres.items(): concernes[g]['zone'] = reunir(l, surfaces, borde, geo)
    return tr, ou


def filer(morceaux):
    """Remet bout à bout les tronçons d'une même rue, en allant toujours au plus droit."""
    bouts, pris, out = defaultdict(list), set(), []
    for i, t in enumerate(morceaux): bouts[t[0]].append(i); bouts[t[-1]].append(i)
    def cap(a, b): return math.atan2((b[1] - a[1]) * M_LAT, (b[0] - a[0]) * M_LON)
    def suite(l):
        while True:
            d, mieux = cap(l[-2], l[-1]), None
            for i in bouts[l[-1]]:
                if i in pris: continue
                t = morceaux[i] if morceaux[i][0] == l[-1] else morceaux[i][::-1]
                e = abs((cap(t[0], t[1]) - d + math.pi) % (2 * math.pi) - math.pi)
                if e < 1 and (mieux is None or e < mieux[0]): mieux = (e, i, t)
            if not mieux: return l
            pris.add(mieux[1])
            l = l + mieux[2][1:]
    for i, t in enumerate(morceaux):
        if i in pris: continue
        pris.add(i)
        out.append(suite(suite(t)[::-1])[::-1])
    return out


def serrer(pts):
    """Une rue en entiers : premier point, puis écarts, en cent-millièmes de degré (environ 1 m)."""
    e = [(round(x * 1e5), round(y * 1e5)) for x, y in pts]
    return [*e[0], *(v for a, b in zip(e, e[1:]) if a != b for v in (b[0] - a[0], b[1] - a[1]))]


# Noms remis en forme : OpenStreetMap les écrit de dix façons.
NOMS_SERVICES = {
    'w948417997': 'Commissariat d’Anonkoua Kouté', 'n5968504306': 'Poste de police d’Anyama Rang Extension', 'n2894465851': 'Commissariat et gendarmerie d’Anyama',
    'n5174563094': 'Commissariat de Bingerville', 'n6646117758': 'Commissariat spécial du District d’Abidjan', 'n5485014959': 'Poste de police de Plateau Carena',
    'n6640698463': 'Poste de police du marché de Treichville', 'n5928726281': 'Commissariat (numéro inconnu)',
    'w1208267671': 'Gendarmerie d’Abobo Gare', 'n6646309876': 'Gendarmerie d’Abobo, camp commando', 'n4485222690': 'Gendarmerie d’Adjamé', 'n6646216980': 'Gendarmerie d’Attécoubé',
    'w1270833317': 'Gendarmerie de Bingerville', 'n6646259426': 'Gendarmerie de Cocody', 'w681510710': 'Gendarmerie de Koumassi', 'n13344386902': 'Gendarmerie de Marcory',
    'w405608111': 'Gendarmerie du Plateau, brigade de sécurité', 'n6646088377': 'Gendarmerie de Port-Bouët', 'n4666234442': 'Gendarmerie de Songon', 'n6640698465': 'Gendarmerie de Treichville Arras',
    'n3941184997': 'Gendarmerie de Yopougon', 'n5711070521': 'Gendarmerie de Yopougon, escadron 2/1', 'n5937233877': 'Gendarmerie autoroutière de Gesco',
    'n4485140203': 'Pompiers d’Adjamé Indénié, 1ʳᵉ compagnie', 'n10601512625': 'Pompiers de Bingerville, 8ᵉ compagnie', 'n4722560567': 'Pompiers de Marcory, 2ᵉ compagnie', 'w1467619370': 'Pompiers de Yopougon',
}


def trier_services(elements, places):
    """Commissariats, gendarmeries et casernes. Les bureaux, écoles, barrages et lieux sans nom sont laissés de côté."""
    genre = {x['type'][0] + str(x['id']): x['tags'].get('amenity') for x in elements}
    out, par_numero = [], {}
    for l in places:
        if l['type'] != 'secours' or not l['nom']: continue
        n = cle(l['nom'])
        if genre[l['id']] == 'fire_station': t = 'pompiers' if re.search(r'gspm|compagnie', n) else None
        elif re.match(r'com+iss?ari|commissaire|poste de police', n): t = 'commissariat'
        else: t = 'gendarmerie' if 'gendarmerie' in n else None
        if not t: continue
        numero = re.search(r'\b(\d+)', l['nom']) if t == 'commissariat' and l['id'] not in NOMS_SERVICES else None
        s = {'id': l['id'], 'type': t, 'nom': NOMS_SERVICES.get(l['id'], l['nom']), 'commune': l['commune'], 'lon': l['lon'], 'lat': l['lat']}
        if numero:
            i = int(numero[1])
            s['nom'], s['numero'] = f"Commissariat du {i}{'ᵉʳ' if i == 1 else 'ᵉ'} arrondissement", i
            deja = par_numero.get(i)
            if deja:
                ecart = round(dist((deja['lon'], deja['lat']), (s['lon'], s['lat'])))
                # Le même commissariat saisi deux fois. Trop loin l'un de l'autre, la position est douteuse et la fiche le dit.
                if ecart > 150: deja['doute'] = ecart
                continue
            par_numero[i] = s
        out.append(s)
    return sorted(out, key=lambda s: (s['type'], s.get('numero', 99), cle(s['nom'])))


# Grands établissements, choisis à la main : identifiant -> (type, nom, cité aussi par donnees/sante.json).
HOPITAUX = {
    'w327402561': ('chu', 'CHU de Cocody', True), 'w787172786': ('chu', 'CHU d’Angré', True), 'w91274323': ('chu', 'CHU de Treichville', True), 'w91273250': ('chu', 'CHU de Yopougon', True),
    'w785843158': ('hopital', 'Hôpital général d’Abobo', True), 'w785855885': ('hopital', 'Hôpital général Félix Houphouët-Boigny d’Abobo', True), 'w786190373': ('hopital', 'Hôpital Henriette Bédié de l’Avocatier', False),
    'w787171481': ('hopital', 'Hôpital général d’Adjamé', True), 'w785813537': ('hopital', 'Hôpital militaire d’Abidjan', False), 'w1395193883': ('hopital', 'Hôpital général d’Anyama', True),
    'n7541758378': ('hopital', 'Centre de traitement des maladies infectieuses d’Anyama', False), 'w785874777': ('hopital', 'Hôpital général de Bingerville', True),
    'w533143498': ('hopital', 'Hôpital Mère-Enfant de Bingerville', False), 'w785875845': ('hopital', 'Hôpital psychiatrique de Bingerville', False), 'w787170663': ('hopital', 'Hôpital général de Koumassi', True),
    'w787165311': ('hopital', 'Hôpital général de Marcory', True), 'w205660285': ('hopital', 'Hôpital de police du Plateau', False), 'w785830346': ('hopital', 'Hôpital général de Port-Bouët', True),
    'w787166374': ('hopital', 'Hôpital municipal de Vridi', False), 'w787168126': ('hopital', 'Hôpital général de Treichville (Jean Delafosse)', True), 'w785849320': ('hopital', 'Hôpital général de Yopougon-Attié', True),
}
# Ce que la presse dit de leur état, avec son adresse.
NOTES_SANTE = {
    'w91273250': ('Fermé en novembre 2019 pour travaux, il rouvre par étapes depuis février 2024.', 'Koaci, 6 février 2024', 'https://www.koaci.com/article/2024/02/06/cote-divoire/societe/cote-divoire-le-chu-de-yopougon-rehabilite-voici-les-premiers-services-ouverts_175625.html'),
    'w785830346': ('Sa reconstruction a été annoncée en février 2026.', 'Kardham', 'https://kardham.com/en/News/IN_COTE_D_IVOIRE__KARDHAM_TO_REBUILD_A_HOSPITAL_SHOWCASE_OF_MODERNITY-00965'),
}
# Pas un lieu de soins, ou nom qui ne dit pas lequel.
PAS_UN_SOIN = {'w491070550', 'n11446004869', 'n8596311504', 'n5967146594', 'n8575695962'}
NOMS_VAGUES = {'clinique', 'clinique medicale', 'centre de sante', 'infirmerie', 'maternite', 'centre medical social', 'centre hospitalier', 'petit hopital'}
CENTRES = r'centre de (sante|soins)|centre communautaire|formation sanitaire|complexe sanitaire|^csu |dispensaire|^maternite (?!privee)|hygiene publique|^inhp|^pmi |hopital toit rouge|pole mere|radiotherapie|medecine nucleaire|anti tuberculeux'
NOMS_SANTE = {
    'n8905011458': 'Centre de santé de M’Badon', 'n8584375871': 'Centre de soins Kennedy', 'n8586466381': 'Centre communautaire de Kennedy-Clouetcha', 'n8842436412': 'Centre de santé urbain à base communautaire d’Abobo BC',
    'n10738250905': 'Centre de santé d’Akoupé-Zeudji', 'n11594216070': 'Centre de santé urbain communautaire de Niangon Lokoa', 'n7761717785': 'Institut national d’hygiène publique, antenne de Treichville',
    'n11155843832': 'Centre antituberculeux de l’Hôpital militaire', 'w1262350116': 'Pôle Mère-Enfant du CHU de Cocody', 'n10735971305': 'Formation sanitaire urbaine Edmond Basque', 'w1455019372': 'Centre de santé Masroor',
    'n5936663492': 'Hôpital Toit Rouge', 'n8234555076': 'Centre médical Riviera Ambassade (CMRA)', 'n8592127780': 'Antenne d’hygiène publique d’Abobo', 'w533386257': 'PMI de Bingerville',
    'n5195756922': 'Polyclinique Danga', 'w786183151': 'Polyclinique internationale Divine Grâce', 'n4485187391': 'Maternité d’Attécoubé', 'n3282137848': 'Formation sanitaire urbaine d’Abobo Sagbé',
}
CORRIGER = [(r'^Clinque', 'Clinique'), (r'\b[Mm]edicale?\b', lambda m: 'médicale' if m[0].endswith('e') else 'médical'), (r'\bMédicale\b', 'médicale'), (r'\bMédical\b', 'médical'), (r'Churigical|Chirugicale', 'chirurgicale'),
            (r'\bMedico\b|\bMédico\b', 'médico'), (r'\bPrivée?\b', 'privée'), (r'\bSante\b', 'Santé'), (r'^Poly Clinic\b', 'Polyclinique'), (r'\bsaint(e?)\b', r'Saint\1'), (r'\bCentre De\b', 'Centre de')]


def trier_sante(places):
    """CHU, hôpitaux, centres de santé et cliniques. Un même lieu saisi deux fois n'est gardé qu'une fois."""
    out = []
    for l in places:
        n = cle(l['nom'] or '')
        if l['type'] != 'sante' or not n or l['id'] in PAS_UN_SOIN or n in NOMS_VAGUES: continue
        s = {'id': l['id'], 'type': 'centre' if re.search(CENTRES, n) else 'clinique', 'nom': NOMS_SANTE.get(l['id']), 'commune': l['commune'], 'lon': l['lon'], 'lat': l['lat']}
        if l['id'] in HOPITAUX:
            s['type'], s['nom'], deux = HOPITAUX[l['id']]
            if deux: s['deux'] = True
        elif not s['nom']:
            s['nom'] = l['nom']
            for avant, apres in CORRIGER: s['nom'] = re.sub(avant, apres, s['nom'])
            s['nom'] = s['nom'][0].upper() + s['nom'][1:]
        if l['id'] in NOTES_SANTE: s['note'] = dict(zip(('texte', 'source', 'lien'), NOTES_SANTE[l['id']]))
        out.append(s)
    out.sort(key=lambda s: (['chu', 'hopital', 'centre', 'clinique'].index(s['type']), cle(s['nom'])))
    noyau = lambda s: re.sub(r"\b(polyclinique|clinique|hopital|medicale?|privee|la|le|les|d'abidjan|hma|dispensaire|abidjan|de|d)\b|[^a-z0-9 ]", ' ', cle(s['nom']).replace('sainte', 'st').replace('saint', 'st').replace('ste ', 'st ')).split()
    gardes = []
    for s in out:
        jumeau = next((g for g in gardes if dist((g['lon'], g['lat']), (s['lon'], s['lat'])) < 200 and (set(noyau(s)) == set(noyau(g)) or (g['id'], s['id']) == ('n11594216070', 'n11594216169'))), None)
        if jumeau: print('doublon :', s['nom'], '=', jumeau['nom'])
        else: gardes.append(s)
    return gardes


# Les plus grands marchés de chaque commune, choisis à la main d'après leur nom (« grand marché », « site central ») ou leur renom.
GRANDS_MARCHES = {
    'n5077997899': 'Grand marché d’Aboboté', 'w1498187122': 'Grand marché d’Avocatier', 'n5088932732': 'Marché de gros d’Abobo', 'w106772278': 'Forum des marchés d’Adjamé', 'n5077881758': 'Marché Gouro d’Adjamé',
    'w336744656': 'Black Market d’Adjamé', 'n10738221097': 'Grand marché d’Akoupé-Zeudji', 'n2364395466': 'Marché central d’Attécoubé', 'w292499945': 'Marché de Bingerville', 'w329121278': 'Marché Cocovico',
    'w630374575': 'Marché de Cocody Saint-Jean', 'w240003199': 'Grand marché de Koumassi', 'n2476376362': 'Djassa de Koumassi', 'n5075828177': 'Grand marché de Marcory', 'w184618398': 'Marché de Port-Bouët',
    'w844018289': 'Marché de Songon Kilomètre 17', 'r1732512': 'Grand marché de Treichville', 'n5089205737': 'Marché aux poissons du port de pêche', 'n768587444': 'Marché de Kouté', 'n768587687': 'Marché de Siporex',
    'n5076674130': 'Marché Selmer', 'n5088395963': 'Marché de Wassakara',
}
# Gares de bus SOTRA, gares communales et gares de cars.
GRANDES_GARES = {
    'w393063688': 'Gare Nord SOTRA, Adjamé', 'w334697705': 'Gare Sud SOTRA, Plateau', 'w690076852': 'Gare SOTRA d’Abobo Sogefiha', 'w295528558': 'Gare SOTRA de la Cité administrative', 'w745686306': 'Gare SOTRA de Yopougon Kouté',
    'n13585141201': 'Gare SOTRA de Koumassi', 'n11355749871': 'Nouvelle gare routière d’Attinguié', 'n4614098915': 'Gare routière d’Attinguié', 'w1376752465': 'Gare intercommunale d’Attécoubé',
    'w397279350': 'Gare de bus et de gbaka de Bingerville', 'w1284522079': 'Gare UTB d’Adjamé', 'w585989703': 'Gare UTB de Yopougon', 'w241779924': 'Gare UTB de Koumassi', 'n1625055311': 'Gare vers Bassam, Treichville',
    'n10930230005': 'Gare du campus de Cocody', 'w325552848': 'Gare du carrefour Deux Plateaux', 'w331797730': 'Gare de Marcory', 'w1395602393': 'Gare Sogegar d’Abobo', 'n7833549605': 'Gare communale de Koumassi',
}
# « Gare de Bingerville » à Adjamé est la gare d'où l'on part vers Bingerville : le nom affiché le dit.
NOMS_LIEUX = {
    'w745505526': 'Gare vers Bingerville', 'n6863792670': 'Gare vers Bingerville', 'n11363674571': 'Gare vers Akoupé-Zeudji', 'n6978433187': 'Gare de Boudabouda vers Abobo', 'n6193726957': 'Gare vers la commune de Yopougon',
    'n4268416958': 'Gare de taxis vers Anyama', 'n5234781231': 'Gare vers Port-Bouët', 'n8209379317': 'Gare vers Dabou', 'n8345987607': 'Gare vers Dabou, Le Fonctionnaire', 'n5964487275': 'Gare routière Abidjan-Bondoukou',
    'n5927009522': 'Gare de wôrô-wôrô vers Yopougon, Plateau et Marcory', 'n7499126186': 'Gare de wôrô-wôrô du rond-point Palmeraie', 'w329511607': 'Gare de wôrô-wôrô Deux Plateaux Vallon', 'n2493732230': 'Gare de wôrô-wôrô vers Adjamé',
    'w745499674': 'Gare de wôrô-wôrô vers le Grand Carrefour de Koumassi', 'w745499162': 'Gare de wôrô-wôrô Bateau-bus vers Vridi Cité', 'n10042715020': 'MD Transport', 'n5924041483': 'Gare de gbaka',
    'n5076847221': 'Gare lagunaire SOTRA d’Abobo-Doumé', 'n7046964143': 'Gare lagunaire SOTRA d’Abobo-Doumé', 'n5213164336': 'Gare lagunaire Aqualines d’Attécoubé', 'n5390465856': 'Gare lagunaire STL d’Attécoubé',
    'n5076732535': 'Nouveau marché de Port-Bouët 2', 'n5937206521': 'Nouveau marché de Port-Bouët 2, Cité la Paix', 'n8839934141': 'Petit marché de Blockhaus', 'n3172419228': 'Marché de Blockhaus', 'n5923989868': 'Marché des Deux Plateaux',
    'n8455777418': 'Gare Sama Transport', 'n8455777218': 'Gare SBTA vers Gagnoa', 'n11090096705': 'Gare SDS de Yopougon', 'n8292602317': 'Citadine Transport', 'n5747512521': 'Rahimo', 'w767697428': 'Isca Market',
    'n2489277836': 'Bac d’Éloka', 'n5204765222': 'Gare lagunaire SOTRA de Blockhaus', 'n5143778943': 'Gare lagunaire STL de M’Pouto', 'w423618572': 'Pinasse M’Badon-Koumassi, côté M’Badon', 'n7046900012': 'Gare lagunaire STL de Koumassi',
    'n3283752974': 'Pinasse Koumassi-M’Badon, côté Koumassi', 'n3319166947': 'Pinasse Koumassi marché 32 - Sans Fil', 'n7056430421': 'Gare lagunaire STL de Marcory', 'n3438394646': 'Gare lagunaire SOTRA du Plateau',
    'n12476208701': 'Gare lagunaire des pinasses du Plateau', 'n5425049474': 'Gare lagunaire STL du Plateau', 'n2608400470': 'Gare lagunaire SOTRA de Treichville', 'n4852197024': 'Gare lagunaire STL de Treichville', 'n8665429392': 'Gare lagunaire STL d’Azito',
}
GARES_VAGUES = {'gare', 'gare routiere', 'gare de taxi', 'compagnie de transport', 'josue', 'yaya fofana', 'gare en haut'}
MARCHES_VAGUES = r"(debut |nouveau |ancien |espace |mii )?(petit )?marchee?|boutique|public market"
MORCEAUX = r'marche siporex \d+'


def trier_marches_gares(elements, places):
    """Grands marchés et grandes gares en dessins, les autres en points. Les lieux sans vrai nom sont laissés de côté."""
    tags = {x['type'][0] + str(x['id']): x['tags'] for x in elements}
    ordre = ['grandmarche', 'gare', 'lagunaire', 'marche', 'arret']
    out = []
    for l in places:
        n, i = cle(l['nom'] or ''), l['id']
        if l['type'] not in ('marche', 'gare') or not n: continue
        if l['type'] == 'marche':
            if i not in GRANDS_MARCHES and (re.fullmatch(MARCHES_VAGUES, n) or re.fullmatch(MORCEAUX, n)): continue
            t, nom = ('grandmarche', GRANDS_MARCHES[i]) if i in GRANDS_MARCHES else ('marche', NOMS_LIEUX.get(i, l['nom']))
        elif tags[i].get('amenity') == 'ferry_terminal' or 'lagunaire' in n: t, nom = 'lagunaire', NOMS_LIEUX.get(i, l['nom'])
        elif i in GRANDES_GARES: t, nom = 'gare', GRANDES_GARES[i]
        elif n in GARES_VAGUES: continue
        else: t, nom = 'arret', NOMS_LIEUX.get(i, l['nom'])
        nom = re.sub(r'(?i)w[oô]r[oô][- ]w[oô]r[oô]', 'wôrô-wôrô', re.sub(r'\bMarch[eé]\b', 'Marché', re.sub(r'^(GARE|Gare)\b', 'Gare', re.sub(r'^P[eé]tit [Mm]arch[eé]', 'Petit marché', nom))))
        nom = re.sub(r'^Gare wôrô-wôrô', 'Gare de wôrô-wôrô', nom).replace(' De ', ' de ')
        out.append({'id': i, 'type': t, 'nom': nom[0].upper() + nom[1:], 'commune': l['commune'], 'lon': l['lon'], 'lat': l['lat']})
    out.sort(key=lambda s: (ordre.index(s['type']), cle(s['nom'])))
    noyau = lambda s: sorted(re.sub(r"\b(nouveau|nouvelle|marche|gare|transport|voyageurs|adjame|yopougon|de|du|d|des|la|le)\b|[^a-z0-9 ]", ' ', cle(s['nom'])).split())
    gardes = []
    for s in out:
        jumeau = next((g for g in gardes if noyau(s) == noyau(g) and dist((g['lon'], g['lat']), (s['lon'], s['lat'])) < 300 and (g['type'] in ('marche', 'grandmarche')) == (s['type'] in ('marche', 'grandmarche'))), None)
        if jumeau: print('doublon :', s['nom'], '=', jumeau['nom'])
        else: gardes.append(s)
    return gardes


MAIRIES = {
    'n1140749261': ('Mairie d’Abobo', 'Abobo'), 'n8805309501': ('Mairie d’Adjamé', 'Adjamé'), 'n7888144687': ('Mairie d’Anyama', 'Anyama'), 'n12800189303': ('Mairie d’Attécoubé', 'Attécoubé'),
    'n5174497492': ('Mairie de Bingerville', 'Bingerville'), 'w401437802': ('Mairie de Cocody', 'Cocody'), 'r18260077': ('Mairie de Koumassi', 'Koumassi'), 'n4783189523': ('Mairie de Marcory', 'Marcory'),
    'n4787169222': ('Mairie du Plateau', 'Plateau'), 'w445502777': ('Mairie de Port-Bouët', 'Port-Bouët'), 'n6480233649': ('Mairie de Songon', 'Songon'), 'n4783213431': ('Mairie de Treichville', 'Treichville'),
    'n4517407179': ('Mairie de Yopougon', 'Yopougon'), 'w276428135': ('Mairie de Yopougon, annexe de Niangon', 'Yopougon'), 'w302688551': ('Mairie technique de Yopougon Toits-Rouges', 'Yopougon'),
    'n5913585145': ('Mairie technique de Yopougon', 'Yopougon'), 'n3417574370': ('Hôtel du District d’Abidjan', 'Plateau'),
}
# Établissements publics : ils ont un dessin.
UNIVERSITES = {
    'w327345646': 'Université Félix Houphouët-Boigny', 'w238216693': 'Université Nangui Abrogoua', 'w796928079': 'Université Nangui Abrogoua, annexe d’Abobo', 'w1270856189': 'Université Félix Houphouët-Boigny, pôle scientifique de Bingerville',
    'w821435735': 'Université virtuelle de Côte d’Ivoire', 'w243448897': 'École nationale d’administration (ENA)', 'w243412169': 'Académie de la mer (ARSTM)', 'n8596286198': 'INP-HB, site de Danga', 'n13188444098': 'ISTC Polytechnique',
}
# Formations courtes, bureaux et doublons.
PAS_UNE_ECOLE = {'w503846801', 'w673592424', 'w366285707', 'w309062380', 'n8839834476', 'n8839834478', 'n8836731175', 'w797364228', 'n8587325168'}
NOMS_ECOLES = {
    'w798025031': 'Université Nord-Sud, Yopougon Millionnaire', 'n6482641978': 'Université Nord-Sud, Yopougon Ananeraie', 'n11195880525': 'Université Nord-Sud', 'w797937348': 'IUGB, formation continue',
    'n8584458539': 'École française de management', 'n8596287034': 'École internationale de management et informatique', 'n8583930400': 'École supérieure Groupe Connect IEBS', 'n8846760493': 'École supérieure Yamousso Macau',
    'n8584384585': 'Eurof, école universitaire', 'n8584460928': 'Faculté universitaire privée d’Abidjan (FUPA)', 'n8846760375': 'Graduate School Offre Management', 'n8584454402': 'Institut britannique de management et de technique',
    'n8846760316': 'Institut Charles Leroy', 'n8837124440': 'Institut international de recherche en sciences fiscales et cybersécurité', 'n8584451570': 'Institut supérieur de commerce et de management',
    'n8584450149': 'Polytechnique catholique UIF', 'n12702402114': 'Sup’Élite 7ᵉ tranche', 'n8586922376': 'Université internationale Démonstration School (UIDS)', 'w315643220': 'Université Charles-Louis-de-Montesquieu',
    'n8587243306': 'Université internationale de Côte d’Ivoire', 'n8438945521': 'École de géomatique et du territoire (EGT)', 'n8846760336': 'Université des innovations culturelles et des métiers du virtuel (UIC-MEV)',
    'w798293462': 'Grand séminaire Saint-Paul d’Abadjin-Kouté', 'w328448771': 'IPMC, College of Technology',
}


def trier_mairies_ecoles(mairies, places):
    out = []
    par_id = {x['type'][0] + str(x['id']): x for x in mairies}
    for i, (nom, commune) in MAIRIES.items():
        if i not in par_id: sys.exit(f'{nom} a disparu de l’extrait : choisis un autre identifiant.')
        x = par_id[i].get('center', par_id[i])
        s = {'id': i, 'type': 'mairie', 'nom': nom, 'commune': commune, 'lon': round(x['lon'], 5), 'lat': round(x['lat'], 5)}
        if i == 'n7888144687': s['note'] = {'texte': 'Place approximative : c’est celle de l’arrêt de bus « Mairie d’Anyama ».', 'source': 'OpenStreetMap, arrêt de bus', 'lien': 'https://www.openstreetmap.org/node/7888144687'}
        out.append(s)
    for l in places:
        if l['type'] != 'universite' or not l['nom'] or l['id'] in PAS_UNE_ECOLE: continue
        public = l['id'] in UNIVERSITES
        out.append({'id': l['id'], 'type': 'universite' if public else 'ecole', 'nom': UNIVERSITES[l['id']] if public else NOMS_ECOLES.get(l['id'], l['nom']), 'commune': l['commune'], 'lon': l['lon'], 'lat': l['lat']})
    return sorted(out, key=lambda s: (['mairie', 'universite', 'ecole'].index(s['type']), cle(s['nom'])))


# Une enseigne s'écrit de dix façons dans OpenStreetMap. Ce qui n'est pas reconnu est laissé de côté.
BANQUES = [
    (r'societe general|sgci', 'Société Générale Côte d’Ivoire'), (r'\bsib\b|societe ivoirienne de banque', 'SIB'), (r'nsia (participations|assurance)', None), (r'nsia', 'NSIA Banque'), (r'biao', 'BIAO'),
    (r'atlantique cash|atlantic cash', 'Atlantique Cash'), (r'banque atlantique|^atlantique$', 'Banque Atlantique'), (r'ecobank', 'Ecobank'), (r'ban[ck] of africa', 'Bank of Africa'), (r'bicici', 'BICICI'),
    (r'\bbni\b', 'BNI'), (r'ora ?bank', 'Orabank'), (r'\buba\b', 'UBA'), (r'bridge ?ban', 'Bridge Bank'), (r'coris', 'Coris Bank'), (r'bhci|banque de l.habitat', 'BHCI'), (r'bsic', 'BSIC'), (r'versus', 'Versus Bank'),
    (r'afriland|africa first bank', 'Afriland First Bank'), (r'afg ban', 'AFG Bank'), (r'\bbdu\b', 'BDU-CI'), (r'bgfi', 'BGFIBank'), (r'gt bank', 'GT Bank'), (r'diamond', 'Diamond Bank'), (r'standard chartered', 'Standard Chartered'),
    (r'standard bank', 'Standard Bank'), (r'banque d.abidjan', 'Banque d’Abidjan'), (r'banque populaire|cnce|caisse d.epargne', 'Banque Populaire (ex-Caisse d’Épargne)'), (r'mansa', 'Mansa Bank'), (r'^bceao', 'BCEAO'),
    (r'banque africaine de dev', 'Banque africaine de développement'), (r'banque malienne', 'Banque Malienne de Solidarité'), (r'^bda$', 'BDA'),
    (r'co[o0]pec|^copec', 'Coopec'), (r'advans', 'Advans'), (r'baobab|microcred$|microced', 'Baobab (ex-Microcred)'), (r'credit access', 'Crédit Access'), (r'fef', 'Crédit FEF'), (r'compagnie africaine de credit|\bcac\b', 'Compagnie Africaine de Crédit'),
    (r'\bcecp\b', 'CECP'), (r'atlantic microfinance', 'Atlantic Microfinance'), (r'\bcmec\b', 'CMEC'), (r'fidra', 'Fidra'), (r'raouda', 'Raouda Finance'),
]
MAGASINS = [
    (r'king ?cash', 'King Cash'), (r'cash ivoi?re', 'Cash Ivoire'), (r'bon ?prix', 'Bonprix'), (r'hypermarche carrefour', 'Hypermarché Carrefour'), (r'carrefour market', 'Carrefour Market'), (r'carrefour', 'Carrefour'), (r'cdci', 'CDCI'),
    (r'my auchan', 'My Auchan'), (r'auchan', 'Auchan'), (r'casino mandarine', 'Casino Mandarine'), (r'casino', 'Casino'), (r'citydia', 'Citydia'), (r'sococe', 'Sococé'), (r'socofrais', 'Socofrais'), (r'supeco', 'Supeco'), (r'socoprix', 'Socoprix'),
    (r'super ?u\b', 'Super U'), (r'hyper u\b', 'Hyper U'), (r'mini ?prix', 'Mini Prix'), (r'cash express', 'Cash Express'), (r'cash center', 'Cash Center'), (r'leader price', 'Leader Price'), (r'interprix', 'Interprix'), (r'siconex', 'Siconex'),
    (r'eco ?pri(x|ce)', 'Ecoprix'), (r'abidjanaise', 'L’Abidjanaise'), (r'hyperhayat', 'HyperHayat'), (r'playce', None),
]
MAGASIN_SUR = r"super ?march|superette|supermarket|hyper|\bmall\b|centre commer|market|playce|cap nord|cap sud|\b(center|plaza)\b|galerie"
MAGASIN_VAGUE = r"(nouvelle |la )?superette|super ?marche( chinoise?)?|centre? commerc?iale?|(marche|marce) d.*|abobote marche|market de la gare|.*(etge|technodrome|akwaba).*|mini-?market|super machet"


def trier_points(places):
    """Pharmacies, banques et supermarchés, que le site charge seulement quand on les demande."""
    out, ecartes = [], Counter()
    for l in places:
        n = cle(l['nom'] or '')
        nom = l['nom']
        if l['type'] == 'pharmacie':
            if n in ('', 'pharmacie') or re.search(r'^ufr|^pdz', n): ecartes['pharmacie'] += 1; continue
            nom = re.sub(r'(?i)^(pha?r+[am]*r?mac?r?cie|paharmacie|parmacie|phamacie|pharamaci|pharmarcie|pharmacien)\b', 'Pharmacie', nom)
            if not re.search(r'(?i)pharmac', nom): nom = 'Pharmacie ' + nom
            nom = re.sub(r'\b(De|Du|Des|La|Le|Les|Et)\b', lambda m: m[0].lower(), nom).replace('Blockhauss', 'Blockhaus')
        elif l['type'] == 'banque':
            nom = next((v for r, v in BANQUES if re.search(r, n)), None)
        elif l['type'] == 'magasin':
            nom = next((v for r, v in MAGASINS if v and re.search(r, n)), None)
            if not nom and re.search(MAGASIN_SUR, n) and not re.fullmatch(MAGASIN_VAGUE, n): nom = l['nom'][0].upper() + l['nom'][1:]
        else: continue
        if not nom: ecartes[l['type']] += 1; print('écarté :', l['type'], l['nom']); continue
        if any(o['type'] == l['type'] and cle(o['nom']) == cle(nom) and dist((o['lon'], o['lat']), (l['lon'], l['lat'])) < 60 for o in out): ecartes['doublon'] += 1; continue
        out.append({'id': l['id'], 'type': l['type'], 'nom': nom[0].upper() + nom[1:], 'commune': l['commune'], 'lon': l['lon'], 'lat': l['lat']})
    print('points', Counter(o['type'] for o in out), 'écartés', ecartes)
    return sorted(out, key=lambda s: (s['type'], cle(s['nom'])))


arrondi = lambda pts: [[round(x, 5), round(y, 5)] for x, y in pts]


def main():
    if '--telecharger' in sys.argv: telecharger()
    lire = lambda n: json.loads((BRUT / f'{n}.json').read_text())
    limites, lieux, eaux, axes = (lire(n) for n in ('limites', 'lieux', 'eau', 'axes'))
    rel = {x['id']: x for x in limites['elements']}
    traces = {n: anneaux(rel[i], 4) for n, i in COMMUNES.items()}
    assert all(len(t) == 1 for t in traces.values()), 'tracé de commune ouvert'
    ou = lambda p: next((n for n, t in traces.items() if dedans(p, t)), None)

    # Eau : lagunes avec leurs îles, puis l'océan au sud du trait de côte.
    s, o, n, e = CADRE
    eau, cotes = [], []
    for x in eaux['elements']:
        if x['tags'].get('natural') == 'coastline': cotes.append(ligne(x['geometry']))
        elif x['type'] == 'way':
            a = ligne(x['geometry'])
            if a[0] == a[-1]: eau.append([rogner(simplifier(a, 5), CADRE)])
        else:
            eau.append([p for a in anneaux(x, 5) + anneaux(x, 5, ('inner',)) if len(p := rogner(a, CADRE)) > 3])
    cote = max(chainer(cotes), key=lambda c: abs(c[0][0] - c[-1][0]))
    if cote[0][0] > cote[-1][0]: cote = cote[::-1]
    ocean = simplifier(cote, 5)
    ocean = rogner([(ocean[0][0], s - 1)] + ocean + [(ocean[-1][0], s - 1)], (4.9, o, n, e))  # la mer continue sous la carte
    eau.append([ocean])
    eau = [g for g in eau if any(len(a) > 3 for a in g)]

    # Quartiers et villages.
    plus = lire('quartiers')['elements']
    points = [x for x in axes['elements'] + plus if x['type'] == 'node' and x['tags'].get('place') in ('suburb', 'quarter', 'village', 'neighbourhood', 'hamlet') and x['tags'].get('name')]
    points = list({x['id']: x for x in points}.values())
    admin = [x for x in limites['elements'] if x['tags']['admin_level'] in ('9', '10')]
    vus = {x['id'] for x in admin} | set(COMMUNES.values())
    quartiers = rassembler_quartiers(points, admin, [x for x in plus if x['type'] != 'node' and x['id'] not in vus], ou)

    places, compte = [], Counter()
    for x in lieux['elements']:
        t = x['tags']
        p = (x['lon'], x['lat']) if 'lon' in x else (x['center']['lon'], x['center']['lat'])
        genre = TYPES.get(t.get('amenity')) or TYPES.get(t.get('shop')) or TYPES.get(t.get('healthcare'))
        nom = re.sub(r'\s+', ' ', (t.get('name') or t.get('brand') or t.get('operator') or '').split(';')[0])
        nom = re.sub(r'\s*\+?\d{8,}', '', nom).strip() or None  # numéros de téléphone
        c = ou(p)
        if not genre or not c: compte['hors du district'] += 1; continue
        if nom and ECARTES.search(nom): compte['cabinet'] += 1; continue
        if nom and ILLISIBLES.search(nom): compte['fermé ou illisible'] += 1; continue
        if genre == 'banque' and nom and TRANSFERT.search(nom): compte["transfert d'argent"] += 1; continue
        if genre == 'sante' and cle(nom).startswith('pharmacie'): genre = 'pharmacie'
        double = any(l['type'] == genre and nom and cle(l['nom']) == cle(nom) and math.hypot((l['lon'] - p[0]) * M_LON, (l['lat'] - p[1]) * M_LAT) < 80 for l in places)
        if double: compte['doublon'] += 1; continue
        places.append({'id': x['type'][0] + str(x['id']), 'type': genre, 'nom': nom, 'commune': c, 'lon': round(p[0], 5), 'lat': round(p[1], 5)})
    places.sort(key=lambda l: (l['type'], l['commune'], cle(l['nom']) or '~', l['id']))

    voies, vues, ponts = [], set(), defaultdict(list)
    for x in axes['elements'] + lire('rues')['elements'] + [x for n in REQUETES if n.startswith('petites') for x in lire(n)['elements']]:
        t = x['tags']
        h = t.get('highway')
        classe = 'rail' if t.get('railway') else 'rapide' if h in ('motorway', 'trunk') else 'principale' if h == 'primary' else 'rue' if h in ('secondary', 'tertiary') else 'petite' if h else None
        if x['type'] != 'way' or x['id'] in vues or not classe or 'geometry' not in x: continue
        vues.add(x['id'])
        voies.append((classe, ligne(x['geometry'])))
        nom = t.get('bridge:name') or t.get('name', '')
        if t.get('bridge') and re.search(r'\bpont\b', nom, re.I): ponts[cle(re.sub(r'\(.*', '', nom))].append((nom, voies[-1][1][len(voies[-1][1]) // 2]))
    tr, ou_vite = decouper(quartiers, voies, traces)
    routes, petites = {}, defaultdict(list)
    for classe in ('rapide', 'principale', 'rue', 'rail', 'petite'):
        for l in filer([t for c, t in tr if c == classe]):
            ici = {ou_vite(p) for p in l[::4] + l[-1:]} - {None}
            if classe == 'petite':
                for c in ici: petites[c].append(serrer(l))
            elif ici: routes.setdefault(classe, []).append(serrer(l))
    noms_ponts = {}
    for g in ponts.values():
        nom = re.sub(r'\s*\(.*', '', g[0][0]).replace('-', ' ')
        x, y = (sum(p[i] for _, p in g) / len(g) for i in (0, 1))
        nom = re.sub('Houphouét', 'Houphouët', nom)
        if ou((x, y)): noms_ponts[cle(nom)] = {'nom': nom, 'lon': round(x, 5), 'lat': round(y, 5)}

    tous = lire('reperes')['elements']
    reperes = []
    for dessin, nom, cherche in REPERES:
        x = next(x for x in tous if x['type'] != 'node' and x['tags']['name'] == cherche)
        reperes.append({'dessin': dessin, 'nom': nom, 'lon': round(x['center']['lon'], 5), 'lat': round(x['center']['lat'], 5)})

    banco = next(x for x in axes['elements'] if x['type'] == 'relation' and x['id'] == PARC_BANCO)
    aeroport = next(x for x in axes['elements'] if x['type'] == 'way' and x['id'] == AEROPORT)
    resultat = {
        'source': 'OpenStreetMap et ses contributeurs',
        'licence': 'ODbL 1.0',
        'date': lieux['osm3s']['timestamp_osm_base'][:10],
        'communes': [{'nom': n, 'superficie': (sf := superficies(t, eau))[0], 'terre': sf[1], 'trace': arrondi(t[0])} for n, t in traces.items()],
        'eau': [[arrondi(a) for a in g if len(a) > 3] for g in eau],
        'parc': [arrondi(a) for a in anneaux(banco, 4)],
        'aeroport': arrondi(simplifier(ligne(aeroport['geometry']), 10)),
        'routes': routes,
        'ponts': list(noms_ponts.values()),
        'quartiers': [{
            'id': q['id'], 'nom': q['nom'], 'commune': q['commune'], 'genre': q['genre'], 'lon': round(q['p'][0], 5), 'lat': round(q['p'][1], 5),
            **({'autres': sorted(q['autres'])} if q['autres'] else {}), **({'dans': q['dans']} if 'dans' in q else {}),
            **({'trace': [arrondi(a) for a in q['trace']]} if q.get('trace') else {}), **({'zone': [arrondi(a) for a in q['zone']]} if q.get('zone') else {}),
        } for q in sorted(quartiers, key=lambda q: (q['commune'], cle(q['nom'])))],
        'reperes': reperes,
        'services': trier_services(lieux['elements'], places) + trier_sante(places) + trier_marches_gares(lieux['elements'], places) + trier_mairies_ecoles(json.loads((BRUT / 'mairies.json').read_text())['elements'], places),
    }
    commun = {k: resultat[k] for k in ('source', 'licence', 'date')}
    SORTIE_POINTS.write_text(json.dumps({**commun, 'points': trier_points(places)}, ensure_ascii=False, separators=(',', ':')) + '\n')
    SORTIE_LIEUX.write_text(json.dumps({**commun, 'lieux': places}, ensure_ascii=False, separators=(',', ':')) + '\n')
    SORTIE.write_text(json.dumps(resultat, ensure_ascii=False, separators=(',', ':')) + '\n')
    SORTIE_RUES.mkdir(exist_ok=True)
    for c in COMMUNES:
        nom = cle(c).replace(' ', '-')
        (SORTIE_RUES / f'{nom}.json').write_text(json.dumps({**commun, 'rues': petites[c]}, ensure_ascii=False, separators=(',', ':')) + '\n')
    print('date', resultat['date'], '| octets', SORTIE.stat().st_size, '| écartés', dict(compte))
    print([(c['nom'], c['superficie'], c['terre'], len(c['trace'])) for c in resultat['communes']])
    print(Counter(l['type'] for l in places), 'quartiers', len(quartiers), 'avec contour', sum('trace' in q for q in quartiers), 'dans un autre', sum('dans' in q for q in quartiers), 'zones', sum('zone' in q for q in quartiers), 'ponts', resultat['ponts'])
    print({k: sum(map(len, v)) for k, v in routes.items()}, 'eau', sum(len(a) for g in eau for a in g))


if __name__ == '__main__':
    main()
