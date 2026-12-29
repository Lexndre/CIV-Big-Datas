#!/usr/bin/env python3
"""Écrit donnees/lignes.json et donnees/lignes-traces.json : les lignes d'Abidjan, notées sur OpenStreetMap.

    python3 outils/lignes.py

Il lit deux extraits de https://overpass-api.de dans outils/brut/, demandés sur le cadre (5.18,-4.25,5.55,-3.65) :
- lignes.json : relation["type"="route"]["route"~"^(bus|ferry)$"], avec « out tags » ;
- traces.json : les mêmes, opérateurs SOTRA et STL seulement, avec « out geom ».
"""
import json
import math
import re
import sys
import unicodedata
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
BRUT, DONNEES = RACINE / 'outils' / 'brut', RACINE / 'donnees'
ORDRE = ['bus', 'bateau', 'gbaka', 'woro', 'banalise']
# Un écart de 45 m ne se voit pas sur une carte du district.
FINESSE = 0.0004
# Au-delà de 300 m entre deux morceaux, on ne les relie pas.
TROU = 0.003
sys.setrecursionlimit(20000)


def minutes(texte):
    m = re.fullmatch(r'(\d+):(\d+)(?::\d+)?', texte or '')
    n = int(m[1]) * 60 + int(m[2]) if m else int(texte) if (texte or '').isdigit() else None
    return n if n and 3 <= n < 240 else None


def nom(texte):
    t = re.sub(r'\s+', ' ', texte.replace('’', "'")).strip()
    for avant, apres in (('Riviéra', 'Riviera'), ("M'badon", "M'Badon"), ('Gare nord', 'Gare Nord')):
        t = t.replace(avant, apres)
    return t[:1].upper() + t[1:]


def genre(t):
    if t['route'] == 'ferry':
        return 'bateau'
    if t.get('operator') == 'SOTRA':
        return 'bus'
    texte = f"{t.get('network', '')} {t.get('name', '')}".lower()
    return 'gbaka' if 'gbaka' in texte else 'banalise' if 'banalis' in texte else 'woro'


def zone(g, reseau):
    if g == 'banalise':
        return None
    z = re.sub(r"^(Gbaka|Woro-woro) (de |d')", '', reseau or '')
    return {'monbus': 'Monbus', 'monbus / Navette': 'Navette', 'monbato': 'SOTRA', 'Bassam': 'Grand-Bassam', '': None}.get(z, z)


def cle(t):
    return genre(t), t.get('ref') or '', tuple(sorted((nom(t['from']).lower(), nom(t['to']).lower())))


def chaine(voies):
    """Met les morceaux de route bout à bout, dans le bon sens."""
    voies = [v for v in ([(p['lon'], p['lat']) for p in voie if p] for voie in voies) if v]
    faits = []
    for i, v in enumerate(voies):
        if not faits:
            if i + 1 < len(voies) and v[0] in (voies[i + 1][0], voies[i + 1][-1]):
                v = v[::-1]
            faits = [v]
            continue
        fin = faits[-1][-1]
        if math.dist(v[-1], fin) < math.dist(v[0], fin):
            v = v[::-1]
        if math.dist(v[0], fin) < TROU:
            faits[-1] = faits[-1] + v
        else:
            faits.append(v)
    return faits


def alleger(p):
    if len(p) < 3:
        return p
    (ax, ay), (bx, by) = p[0], p[-1]
    base = math.dist(p[0], p[-1])
    ecart = lambda q: abs((bx - ax) * (ay - q[1]) - (ax - q[0]) * (by - ay)) / base if base else math.dist(q, p[0])
    k = max(range(1, len(p) - 1), key=lambda i: ecart(p[i]))
    return alleger(p[:k + 1])[:-1] + alleger(p[k:]) if ecart(p[k]) > FINESSE else [p[0], p[-1]]


def valables(fichier):
    lu = json.loads((BRUT / fichier).read_text())
    return lu['osm3s']['timestamp_osm_base'][:10], [x for x in lu['elements'] if x['tags'].get('route') in ('bus', 'ferry') and x['tags'].get('from') and x['tags'].get('to')]


def main():
    date, relations = valables('lignes.json')
    lignes = {}
    for x in relations:
        t = x['tags']
        if nom(t['from']) == nom(t['to']):
            continue
        l = lignes.setdefault(cle(t), {'de': nom(t['from']), 'a': nom(t['to']), 'zone': zone(genre(t), t.get('network')), 'minutes': []})
        l['minutes'] += [m for m in [minutes(t.get('duration'))] if m]
    traces = {}
    for x in valables('traces.json')[1]:
        voies = [m['geometry'] for m in x['members'] if m['type'] == 'way' and 'geometry' in m and not (m.get('role') or '').startswith(('stop', 'platform'))]
        trace = [[[round(u, 4), round(v, 4)] for u, v in alleger(p)] for p in chaine(voies) if len(p) > 1]
        k = cle(x['tags'])
        if trace and (k not in traces or len(trace) < len(traces[k])):
            traces[k] = trace
    rang = lambda k: (ORDRE.index(k[0]), int(k[1]) if k[1].isdigit() else 9999, lignes[k]['zone'] or '', unicodedata.normalize('NFD', lignes[k]['de']), lignes[k]['a'])
    cles = sorted(lignes, key=rang)
    moyenne = lambda m: round(sum(m) / len(m)) if m else None
    source = {'nom': 'OpenStreetMap, les lignes d’Abidjan (licence ODbL)', 'adresse': 'https://www.openstreetmap.org/#map=12/5.35/-4.00', 'date': date}
    preuve = {'debut': date, 'fin': None, 'sources': [source], 'fiabilite': 'C', 'collecte_le': date, 'verifie_le': None}
    rangs = [[k[0], k[1] or None, lignes[k]['de'], lignes[k]['a'], lignes[k]['zone'], moyenne(lignes[k]['minutes'])] for k in cles]
    texte = lambda tete, nom_liste, liste: json.dumps(tete, ensure_ascii=False, indent=2)[:-2] + f',\n  "{nom_liste}": [\n' + ',\n'.join('    ' + json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in liste) + '\n  ]\n}\n'
    (DONNEES / 'lignes.json').write_text(texte(preuve, 'lignes', rangs))
    # Les tracés suivent l'ordre des lignes : les bus d'abord, puis les bateaux.
    dessinees = [k for k in cles if k[0] in ('bus', 'bateau')]
    (DONNEES / 'lignes-traces.json').write_text(texte(preuve, 'traces', [traces.get(k, []) for k in dessinees]))
    print(f'{len(rangs)} lignes, dont {sum(1 for k in dessinees if k in traces)} dessinées sur {len(dessinees)}')


if __name__ == '__main__':
    main()
