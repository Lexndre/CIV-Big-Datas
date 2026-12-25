"""Écrit geometrie.python.json : des résultats calculés par generateur/gbaka.py, pour tester geometrie.ts.

Usage : python3 tests/unitaires/valeurs_python.py
"""
import json, os

ICI = os.path.dirname(os.path.abspath(__file__))
source = open(os.path.join(ICI, '..', '..', 'generateur', 'gbaka.py'), encoding='utf-8').read()
# Seulement les fonctions : le reste du fichier réécrit la page de référence.
debut = source.index('import math'); milieu = source.index('# --- habillage')
extr_ = source[source.index('KX,KY='):source.index('BW=240')]
g = {'__file__': os.path.join(ICI, 'gbaka.py')}
exec(source[debut:milieu] + extr_, g)

angles = (-32, 24, -18, 30, 0)
points = ((0, 0, 0), (107.05, 214.1, -107.05), (-28, 480.5, 20))
couleurs = ('#f4f1ea', '#17a067', '#f5b32a', '#e4572e', '#0f7a4c')
profil = [(-12, 0), (20, -44), (130, -44), (162, 0)]
json.dump({
    'projeter': [[*p, a, g['pr'](*p, a)] for p in points for a in angles],
    'melanger': [[c, k, g['mix'](c, k)] for c in couleurs for k in (.6, .72, .8, 1, 1.12, 1.25, 1.3)],
    'nb': [[v, g['n'](v)] for v in (0, 1, -3, 2.25, 2.75, -0.25, -0.75, 34.6, 98.7654, 1.05, 0.349999, 120.0)],
    'eclairage': [[a, g['shade'](a)] for a in range(-120, 121, 30)],
    'matrice': [[o, u, v, 280, 662, g['aff'](o, u, v, 280, 662)] for o, u, v in (((-10, -20), (90, 5), (-12, 80)), ((0, 0), (42, -36), (0, 170)))],
    'extruder': [[profil, 90, x, y, g['extr'](profil, 90, lambda k: str(k), x, y)] for x, y in ((0, 0), (70, 666))],
    'arete': [[v, v ** (1 / 3) * 15] for v in (2907, 1212, 688, 269)],
}, open(os.path.join(ICI, 'geometrie.python.json'), 'w'), indent=1)
