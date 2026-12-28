#!/usr/bin/env python3
"""Réécrit les lieux proposés par la fiche de relevé dans donnees/fiche.json.

La fiche doit s'ouvrir vite et sans réseau : elle ne charge pas les grandes cartes,
seulement ces noms. À relancer quand donnees/abidjan*.json, population.json ou
prix-marche.json changent. Un test vérifie que les noms suivent.

    python3 outils/fiche.py
"""
import json
from pathlib import Path

DONNEES = Path(__file__).resolve().parent.parent / 'donnees'


def lire(nom):
    return json.loads((DONNEES / f'{nom}.json').read_text(encoding='utf-8'))


abidjan = lire('abidjan')
lieux = abidjan['services'] + lire('abidjan-points')['points']
communes = {c['nom']: [] for c in abidjan['communes']}
for l in lieux:
    if l['type'] in ('grandmarche', 'marche') and l['nom'] and l['nom'] not in communes[l['commune']]:
        communes[l['commune']].append(l['nom'])

villes = {r['chef_lieu'] for r in lire('population')['regions']['liste']} | {v['nom'] for v in lire('prix-marche')['bulletin']['villes']}
villes.discard('Abidjan')

fiche = lire('fiche')
fiche['communes'] = [{'nom': n, 'marches': sorted(m)} for n, m in sorted(communes.items())]
fiche['villes'] = sorted(villes, key=lambda v: v.replace('É', 'E').replace('é', 'e'))
(DONNEES / 'fiche.json').write_text(json.dumps(fiche, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(len(fiche['communes']), 'communes,', sum(len(c['marches']) for c in fiche['communes']), 'marchés,', len(villes), 'villes')
