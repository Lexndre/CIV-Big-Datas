"""Calcule donnees/a-pied.json : les minutes de marche de chaque quartier d'Abidjan jusqu'aux lieux du quotidien.

    python3 outils/a_pied.py               refait le calcul avec l'extrait déjà téléchargé
    python3 outils/a_pied.py --telecharger  reprend d'abord les écoles et les arrêts

Le chemin suit les rues d'OpenStreetMap, sans les voies rapides, à 4,5 km à l'heure.
Un quartier part de son centre. Une commune se lit rue par rue : la moitié de ses rues est plus près, l'autre plus loin.
La carte ne connaît pas tous les lieux : le vrai chemin est parfois plus court, jamais inventé.
"""
import heapq, json, re, sys, urllib.parse, urllib.request
from collections import defaultdict

from abidjan import B, BRUT, ICI, M_LAT, M_LON

DONNEES = ICI.parent / 'donnees'
SORTIE = DONNEES / 'a-pied.json'
REQUETES = {
    'ecoles': f'nwr[amenity~"^(school|kindergarten)$"]({B});out center tags;',
    'arrets': f'node[highway=bus_stop]({B});out tags center;',
}
RUES = ['axes', 'rues', 'petites-00', 'petites-01', 'petites-10', 'petites-11']
INTERDITES = {'motorway', 'motorway_link'}
METRES_PAR_MINUTE = 75
# Au-delà, le lieu n'est pas relié au réseau de la carte : on ne dit rien.
TROP_LOIN = 400
SECONDAIRE = re.compile(r'coll[eè]ge|lyc[eé]e|secondaire|\bcours\b', re.I)
SANTE = {'hopital', 'chu', 'centre', 'clinique'}
CIBLES = ['ecole', 'college', 'pharmacie', 'marche', 'sante', 'arret']


def telecharger():
    for nom, q in REQUETES.items():
        corps = urllib.parse.urlencode({'data': '[out:json][timeout:90];' + q}).encode()
        r = urllib.request.Request('https://overpass-api.de/api/interpreter', corps, {'User-Agent': 'open-data-research/1.0'})
        (BRUT / f'{nom}.json').write_bytes(urllib.request.urlopen(r, timeout=120).read())


def lire(nom):
    return json.loads((BRUT / f'{nom}.json').read_text(encoding='utf-8'))['elements']


def reseau():
    """Les carrefours et les bouts de rue, en mètres. Seul le plus grand morceau d'un seul tenant est gardé."""
    points, voisins = {}, defaultdict(list)
    for nom in RUES:
        for w in lire(nom):
            t = w.get('tags', {})
            if w['type'] != 'way' or 'highway' not in t or t['highway'] in INTERDITES or t.get('foot') == 'no':
                continue
            ligne = [(round(p['lon'], 6), round(p['lat'], 6)) for p in w['geometry']]
            for p in ligne:
                points.setdefault(p, (p[0] * M_LON, p[1] * M_LAT))
            for a, b in zip(ligne, ligne[1:]):
                (xa, ya), (xb, yb) = points[a], points[b]
                d = ((xa - xb) ** 2 + (ya - yb) ** 2) ** .5
                voisins[a].append((b, d)); voisins[b].append((a, d))
    vus, morceaux = set(), []
    for p in points:
        if p in vus: continue
        pile, m = [p], []
        vus.add(p)
        while pile:
            q = pile.pop(); m.append(q)
            for v, _ in voisins[q]:
                if v not in vus: vus.add(v); pile.append(v)
        morceaux.append(m)
    # L'île de Petit-Bassam et le nord sont reliés par les ponts. Les petits morceaux isolés sont des rues mal raccordées.
    garde = {p for m in morceaux if len(m) >= 200 for p in m}
    print(f'{len(points)} points, {len(morceaux)} morceaux, {len(garde) / len(points):.1%} gardés')
    return points, voisins, garde


class Case:
    """Trouve vite le point de rue le plus proche."""
    PAS = 200

    def __init__(self, points, garde):
        self.cases = defaultdict(list)
        for p in garde:
            x, y = points[p]
            self.cases[int(x // self.PAS), int(y // self.PAS)].append((x, y, p))

    def pres(self, lon, lat):
        x, y = lon * M_LON, lat * M_LAT
        i, j = int(x // self.PAS), int(y // self.PAS)
        mieux = (TROP_LOIN, None)
        for a in range(i - 2, i + 3):
            for b in range(j - 2, j + 3):
                for px, py, p in self.cases.get((a, b), ()):
                    d = ((px - x) ** 2 + (py - y) ** 2) ** .5
                    if d < mieux[0]: mieux = (d, p)
        return mieux


def distances(voisins, departs):
    """La distance de chaque point au plus proche des départs."""
    vu, tas = {}, [(d, p) for d, p in departs]
    heapq.heapify(tas)
    while tas:
        d, p = heapq.heappop(tas)
        if p in vu: continue
        vu[p] = d
        for v, l in voisins[p]:
            if v not in vu: heapq.heappush(tas, (d + l, v))
    return vu


def place(e):
    return (e['center']['lon'], e['center']['lat']) if 'center' in e else (e['lon'], e['lat'])


def dedans(x, y, trace):
    oui = False
    for (xa, ya), (xb, yb) in zip(trace, trace[1:] + trace[:1]):
        if (ya > y) != (yb > y) and x < (xb - xa) * (y - ya) / (yb - ya) + xa: oui = not oui
    return oui


def cibles(carte):
    lieux = defaultdict(list)
    for e in lire('ecoles'):
        t = e['tags']
        if t.get('amenity') not in ('school', 'kindergarten'): continue
        second = SECONDAIRE.search(t.get('name', '')) or re.search('[23]', t.get('isced:level', ''))
        lieux['college' if second else 'ecole'].append(place(e))
    for e in lire('arrets'):
        if e['tags'].get('highway') == 'bus_stop': lieux['arret'].append(place(e))
    for s in carte['services']:
        n = 'sante' if s['type'] in SANTE else 'marche' if s['type'] in ('marche', 'grandmarche') else 'arret' if s['type'] in ('arret', 'gare') else None
        if n: lieux[n].append((s['lon'], s['lat']))
    for s in json.loads((DONNEES / 'abidjan-points.json').read_text(encoding='utf-8'))['points']:
        if s['type'] == 'pharmacie': lieux['pharmacie'].append((s['lon'], s['lat']))
    return lieux


def principal():
    if '--telecharger' in sys.argv: telecharger()
    carte = json.loads((DONNEES / 'abidjan.json').read_text(encoding='utf-8'))
    points, voisins, garde = reseau()
    case, lieux = Case(points, garde), cibles(carte)
    minutes = lambda m: max(1, round(m / METRES_PAR_MINUTE))
    # Le milieu de chaque bout de rue, rangé par commune, avec sa longueur.
    bouts = defaultdict(list)
    for c in carte['communes']:
        t = c['trace']
        xs, ys = [p[0] for p in t], [p[1] for p in t]
        c['cadre'] = (min(xs), min(ys), max(xs), max(ys))
    for a in garde:
        c = next((c for c in carte['communes'] if c['cadre'][0] <= a[0] <= c['cadre'][2] and c['cadre'][1] <= a[1] <= c['cadre'][3] and dedans(*a, c['trace'])), None)
        if c: bouts[c['nom']].append((a, sum(l for _, l in voisins[a]) / 2))
    quartiers = {q['id']: {'id': q['id'], 'nom': q['nom'], 'commune': q['commune'], 'minutes': {}} for q in carte['quartiers']}
    communes = {c['nom']: {'nom': c['nom'], 'milieu': {}, 'loin': {}} for c in carte['communes']}
    for cible in CIBLES:
        departs = [x for x in (case.pres(*p) for p in lieux[cible]) if x[1]]
        d = distances(voisins, departs)
        print(f'{cible}: {len(lieux[cible])} lieux, {len(departs)} près d\'une rue')
        for q in carte['quartiers']:
            pas, p = case.pres(q['lon'], q['lat'])
            quartiers[q['id']]['minutes'][cible] = minutes(pas + d[p]) if p in d else None
        for nom, liste in bouts.items():
            rang = sorted((d[p], l) for p, l in liste if p in d)
            total, cumul = sum(l for _, l in rang), 0
            proche = 0
            for m, l in rang:
                if m <= 15 * METRES_PAR_MINUTE: proche += l
                if cumul < total / 2 <= cumul + l: communes[nom]['milieu'][cible] = minutes(m)
                cumul += l
            # Sur 100 rues, celles qui sont à plus d'un quart d'heure.
            communes[nom]['loin'][cible] = round(100 * (1 - proche / total))
    n = {c: len(lieux[c]) for c in CIBLES}
    sortie = {'date': carte['date'], 'metres_par_minute': METRES_PAR_MINUTE, 'lieux': n, 'communes': sorted(communes.values(), key=lambda c: c['nom']), 'quartiers': sorted(quartiers.values(), key=lambda q: (q['commune'], q['nom']))}
    # Une ligne par quartier : le fichier se relit et se corrige facilement.
    def lignes(l): return '[\n    ' + ',\n    '.join(json.dumps(x, ensure_ascii=False) for x in l) + '\n  ]'
    corps = ',\n  '.join(f'"{k}": {lignes(v) if isinstance(v, list) else json.dumps(v, ensure_ascii=False)}' for k, v in sortie.items())
    SORTIE.write_text('{\n  ' + corps + '\n}\n', encoding='utf-8')
    for c in sortie['communes']: print(c['nom'], c['milieu'], c['loin'])
    print('sans chemin :', sum(q['minutes']['ecole'] is None for q in sortie['quartiers']), 'sur', len(sortie['quartiers']))


if __name__ == '__main__':
    principal()
