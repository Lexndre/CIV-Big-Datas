#!/usr/bin/env python3
"""Écrit donnees/pays.json : les limites des départements, et le découpage du pays.

    python3 outils/pays.py chemin/vers/civ_admin_boundaries.geojson.zip

Le fichier des limites se télécharge sur https://data.humdata.org/dataset/cod-ab-civ (6 Mo, CC BY-IGO).
Chaque limite n'est écrite qu'une fois, avec les deux départements qu'elle sépare : deux voisins restent
collés, même après la simplification. Les habitants viennent de donnees/population.json.
"""
import json
import math
import re
import sys
import unicodedata
import zipfile
from collections import defaultdict
from datetime import date
from pathlib import Path

DONNEES = Path(__file__).resolve().parent.parent / 'donnees'
TOLERANCE = 0.004  # en degrés, soit environ 450 m
PRECISION = 100_000  # les points du fichier d'origine, au cent-millième de degré
RESSERRE = math.cos(math.radians(7.5))

# Trois départements créés en 2020, absents du fichier : leurs sous-préfectures.
NOUVEAUX = {
    'daoukro': ('Ouellé', {'ouelle', 'ananda', 'akpassanou'}),
    'bouafle': ('Bonon', {'bonon', 'zaguieta'}),
    'zuenoula': ('Gohitafla', {'gohitafla', 'iriefla', 'maminigui'}),
}
NOMS = {
    'Tengrela': 'Tengréla', 'Didievi': 'Didiévi', 'Djekanou': 'Djékanou', 'Koun Fao': 'Koun-Fao', 'Sandegue': 'Sandégué',
    'Niakaramandougou': 'Niakaramadougou', 'Béttié': 'Bettié', 'Gbeleban': 'Gbéléban', 'Odienne': 'Odienné', 'San Pédro': 'San-Pédro',
}
# Le recensement et la carte n'écrivent pas toujours une sous-préfecture pareil : (région, nom au recensement) -> (département, nom sur la carte).
AUTREMENT = {
    ('guemon', 'guezonduekoue'): ('duekoue', 'guezon'), ('guemon', 'guezonfacobly'): ('facobly', 'guezon'),
    ('gbeke', 'djebonouanndjebonoua'): (None, 'djebonoua'), ('goh', 'galebregalebouo'): (None, 'galebouo'),
    ('belier', 'kokumbokokoumbo'): (None, 'kokoumbo'), ('belier', 'angodaangonda'): (None, 'angoda'),
    ('poro', 'napieoledougou'): (None, 'napieleodougou'), ('poro', 'bahouakahabouakaha'): (None, 'bahouakaha'),
    ('cavally', 'bedygoazon'): (None, 'bedigaozon'), ('worodougou', 'diarabana'): (None, 'bobidiarabana'),
    ('worodougou', 'bobi'): (None, 'bobidiarabana'), ('loh-djiboua', 'gagorekadeko'): (None, 'kadeko'),
    ('gontougo', 'appimandoumappimadoum'): (None, 'appimadoum'), ('nawa', 'grandzattry'): (None, 'grandzatry'),
}
SUPPRIMES_LE = '2026-01-07'
DISTRICTS = [
    ('Abidjan', 'Abidjan', ['abidjan']),
    ('Yamoussoukro', 'Yamoussoukro', ['yamoussoukro']),
    ('Bas-Sassandra', 'San-Pédro', ['san-pedro', 'nawa', 'gbokle']),
    ('Comoé', 'Abengourou', ['indenie-djuablin', 'sud-comoe']),
    ('Denguélé', 'Odienné', ['kabadougou', 'folon']),
    ('Gôh-Djiboua', 'Gagnoa', ['goh', 'loh-djiboua']),
    ('Lacs', 'Dimbokro', ['n-zi', 'iffou', 'moronou', 'belier']),
    ('Lagunes', 'Dabou', ['agneby-tiassa', 'la-me', 'grands-ponts']),
    ('Montagnes', 'Man', ['tonkpi', 'cavally', 'guemon']),
    ('Sassandra-Marahoué', 'Daloa', ['haut-sassandra', 'marahoue']),
    ('Savanes', 'Korhogo', ['poro', 'tchologo', 'bagoue']),
    ('Vallée du Bandama', 'Bouaké', ['gbeke', 'hambol']),
    ('Woroba', 'Séguéla', ['worodougou', 'bere', 'bafing']),
    ('Zanzan', 'Bondoukou', ['gontougo', 'bounkani']),
]
SOURCES = [
    ('CNTIG et OCHA, limites administratives (HDX, licence CC BY-IGO)', 'https://data.humdata.org/dataset/cod-ab-civ', '2026-09-30'),
    ('Conseil des ministres, Bonon et Gohitafla', 'https://www.gouv.ci/uploads/publications/1601493593COMMUNIQUE-DU-CONSEIL-DES-MINISTRES-DU-MERCREDI-30-SEPTEMBRE-2020.pdf', '2020-09-30'),
    ('Wikipédia, département de Ouellé', 'https://en.wikipedia.org/wiki/Ouell%C3%A9_Department', None),
    ('Connectionivoirienne, fin des douze districts', 'https://connectionivoirienne.net/2026/03/18/reforme-administrative-suppression-discrete-des-districts-autonomes-en-cote-divoire/', '2026-03-18'),
    ('Wikipédia, régions de chaque district', 'https://en.wikipedia.org/wiki/Districts_of_Ivory_Coast', None),
]


def ascii_(texte):
    return unicodedata.normalize('NFD', texte.lower()).encode('ascii', 'ignore').decode()


def lettres(texte):
    return re.sub(r'[^a-z]', '', ascii_(texte))


def adresse(texte):
    return re.sub(r'[^a-z]+', '-', ascii_(texte)).strip('-')


def sous_prefectures(couche, regions):
    par_nom = {lettres(r['nom']): r['id'] for r in regions}
    par_nom |= {'districtautonomedabidjan': 'abidjan', 'districtautonomedeyamoussoukro': 'yamoussoukro', 'me': 'la-me'}
    liste = []
    for f in couche:
        p = f['properties']
        departement = p['adm2_name']
        nouveau, siennes = NOUVEAUX.get(lettres(departement), (None, ()))
        if lettres(p['adm3_name']) in siennes:
            departement = nouveau
        liste.append({'nom': p['adm3_name'], 'departement': departement, 'region': par_nom[lettres(p['adm1_name'])], 'km2': p['area_sqkm'], 'contours': f['geometry']['coordinates']})
    return liste


def compter(sp, population):
    """Les départements, avec l'addition de leurs sous-préfectures."""
    departements = {}
    for s in sp:
        nom = NOMS.get(s['departement'], s['departement'])
        d = departements.setdefault((s['region'], s['departement']), {'id': adresse(nom), 'nom': nom, 'region': s['region'], 'habitants': 0, 'en_2014': 0, 'superficie': 0, 'sous_prefectures': []})
        d['superficie'] += s['km2']
    for v in population['villes']['liste']:
        departement, nom = AUTREMENT.get((v['region'], lettres(v['nom'])), (None, lettres(v['nom'])))
        trouvees = [s for s in sp if s['region'] == v['region'] and lettres(s['nom']) == nom and departement in (None, lettres(s['departement']))]
        assert len(trouvees) == 1, f"{v['nom']} ({v['region']}) : {len(trouvees)} sur la carte"
        d = departements[v['region'], trouvees[0]['departement']]
        d['habitants'] += v['habitants']
        d['en_2014'] += v['en_2014']
        d['sous_prefectures'].append(v['nom'])
    for d in departements.values():
        d['superficie'] = round(d['superficie'])
        d['sous_prefectures'].sort(key=lettres)
    # Un seul département dans la région : ses chiffres sont ceux, officiels, de la région.
    for r in population['regions']['liste']:
        siens = [d for d in departements.values() if d['region'] == r['id']]
        if len(siens) == 1:
            siens[0].update(habitants=r['habitants'], superficie=r['superficie'])
    return departements


def limites(sp, numero):
    """Suit chaque limite d'un carrefour à l'autre."""
    cotes = defaultdict(set)
    for i, s in enumerate(sp):
        for polygone in s['contours']:
            for anneau in polygone:
                points = [(round(x * PRECISION), round(y * PRECISION)) for x, y in anneau]
                for a, b in zip(points, points[1:]):
                    if a != b:
                        cotes[min(a, b), max(a, b)].add(i)
    voisins = defaultdict(dict)
    for (a, b), siennes in cotes.items():
        separes = sorted({numero[i] for i in siennes})
        if len(siennes) == 1:
            separes.append(-1)
        if len(separes) == 2:
            voisins[a][b] = voisins[b][a] = tuple(separes)

    def carrefour(p):
        return len(voisins[p]) != 2 or len(set(voisins[p].values())) > 1

    vus, arcs = set(), []
    # Les carrefours d'abord, puis les boucles qui n'en touchent aucun.
    for depart in sorted(voisins, key=lambda p: not carrefour(p)):
        for suivant in list(voisins[depart]):
            if frozenset((depart, suivant)) in vus:
                continue
            arc = [depart, suivant]
            vus.add(frozenset(arc))
            while not carrefour(arc[-1]) and arc[-1] != arc[0]:
                arc.append(next(p for p in voisins[arc[-1]] if p != arc[-2]))
                vus.add(frozenset(arc[-2:]))
            arcs.append((voisins[depart][suivant], arc))
    return arcs


def simplifier(points, tolerance):
    """Douglas-Peucker. Les deux bouts ne bougent jamais."""
    if len(points) < 3:
        return points
    if points[0] == points[-1]:
        loin = max(range(len(points)), key=lambda i: math.dist(points[i], points[0]))
        return simplifier(points[:loin + 1], tolerance)[:-1] + simplifier(points[loin:], tolerance)
    gardes, pile = {0, len(points) - 1}, [(0, len(points) - 1)]
    while pile:
        a, b = pile.pop()
        x1, y1 = points[a][0] * RESSERRE, points[a][1]
        dx, dy = points[b][0] * RESSERRE - x1, points[b][1] - y1
        carre = dx * dx + dy * dy or 1
        pire, ou = 0, None
        for i in range(a + 1, b):
            x, y = points[i][0] * RESSERRE - x1, points[i][1] - y1
            t = max(0, min(1, (x * dx + y * dy) / carre))
            ecart = math.hypot(x - t * dx, y - t * dy)
            if ecart > pire:
                pire, ou = ecart, i
        if pire > tolerance:
            gardes.add(ou)
            pile += [(a, ou), (ou, b)]
    return [points[i] for i in sorted(gardes)]


def en_ecarts(cotes, points):
    """Deux numéros, un premier point, puis des écarts, en millièmes de degré."""
    ronds = [(round(x * 1000 / PRECISION), round(y * 1000 / PRECISION)) for x, y in points]
    suite = [*cotes, *ronds[0]]
    for a, b in zip(ronds, ronds[1:]):
        if a != b:
            suite += [b[0] - a[0], b[1] - a[1]]
    return suite


def main(chemin):
    population = json.loads((DONNEES / 'population.json').read_text())
    regions = population['regions']['liste']
    with zipfile.ZipFile(chemin) as z:
        couche = {n: json.loads(z.read(f'civ_{n}.geojson'))['features'] for n in ('admin3', 'admincapitals')}
    sp = sous_prefectures(couche['admin3'], regions)
    comptes = compter(sp, population)
    ordre = sorted(comptes, key=lambda c: (c[0], lettres(comptes[c]['nom'])))
    departements = [comptes[c] for c in ordre]
    assert len({d['id'] for d in departements}) == len(departements)
    arcs = limites(sp, [ordre.index((s['region'], s['departement'])) for s in sp])

    chefs_lieux = {}
    for r in regions:
        # Deux noms sont mal écrits dans le fichier (« Dalao », « Korogho ») : la sous-préfecture les rattrape.
        point = next(f for f in couche['admincapitals'] if lettres(r['chef_lieu']) in (lettres(f['properties']['name']), lettres(f['properties']['adm3_name'] or '')))
        chefs_lieux[r['id']] = [round(v, 3) for v in point['geometry']['coordinates'][:2]]
    assert sorted(r for *_, siennes in DISTRICTS for r in siennes) == sorted(r['id'] for r in regions)

    contenu = {
        'debut': '2020-09-30',
        'fin': None,
        'sources': [{'nom': n, 'adresse': a, 'date': d} for n, a, d in SOURCES],
        'fiabilite': 'B',
        'collecte_le': date.today().isoformat(),
        'verifie_le': None,
        'districts': [{'id': adresse(n), 'nom': n, 'chef_lieu': c, 'supprime_le': None if n in ('Abidjan', 'Yamoussoukro') else SUPPRIMES_LE, 'regions': r} for n, c, r in DISTRICTS],
        'chefs_lieux': chefs_lieux,
        'departements': departements,
        'limites': [en_ecarts(cotes, simplifier(points, TOLERANCE * PRECISION)) for cotes, points in arcs],
    }
    texte = json.dumps(contenu, ensure_ascii=False, separators=(',', ':'))
    texte = texte.replace('{"id"', '\n{"id"').replace('"limites":[', '"limites":[\n').replace('],[', '],\n[')
    (DONNEES / 'pays.json').write_text(texte + '\n')
    print(f"{len(departements)} départements, {len(arcs)} limites, {len(texte) // 1000} ko")


if __name__ == '__main__':
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
