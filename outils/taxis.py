#!/usr/bin/env python3
"""Ajoute des prix de taxi à donnees/taxis-cocody.json, ou dresse la liste de ceux qui manquent.

    python3 outils/taxis.py outils/recu/taxis.txt            regarde seulement
    python3 outils/taxis.py outils/recu/taxis.txt --garder   regarde, puis ajoute
    python3 outils/taxis.py --liste > liste.txt              les trajets sans prix

Une ligne par prix : « Petro Ivoire -> 22e, Dokui : 200 ». Une ligne sans prix ou avec un # devant est laissée de côté.
"""
import argparse
import datetime
import json
import re
import sys
import unicodedata
from pathlib import Path

from releves import DONNEES

LIEUX = [
    'Petro Ivoire', '22e arrondissement', 'La Vie', 'Terminus', 'Carrefour Mandela', 'Carrefour Prière', 'Carrefour Château', 'Fin goudron',
    'Pharmacie Lauréades', 'Dokui', 'Ambassade de Chine', 'Carrefour Sonatt', 'Marché Cocovico', 'Aghien', 'Pharmacie Les Arums',
    'Carrefour Las Palmas', 'Carrefour Duncan', 'Sococé', 'Deux Plateaux', 'Farandole', 'ENA', 'BMW', 'Immeuble Carbone', 'RTI', 'Saint-Jean',
    'Mairie de Cocody', 'Blockhaus', 'Rond-point de la Riviera 2', 'Plateau',
]
# D'autres quartiers de Cocody, à demander depuis les trois grands départs.
AILLEURS = ['Attoban', 'Anono', 'Bonoumin', 'Riviera 3', 'Riviera Palmeraie', "CHU d'Angré"]
GRANDS = LIEUX[:3]
# Entre ceux-là, chaque trajet est demandé une fois.
ENSUITE = ['Saint-Jean', 'Deux Plateaux', 'Dokui', 'Marché Cocovico', 'Carrefour Duncan', 'Rond-point de la Riviera 2', 'Fin goudron', 'Carrefour Prière']
AUTREMENT = {
    '22e': '22e arrondissement', 'st jean': 'Saint-Jean', 'blaukoss': 'Blockhaus', 'mairie': 'Mairie de Cocody', 'rond point de la 2': 'Rond-point de la Riviera 2',
    'riviera 2': 'Rond-point de la Riviera 2', 'pharmacie laureades': 'Pharmacie Lauréades', 'carrefour sona tt': 'Carrefour Sonatt', 'carrefour la vie': 'La Vie',
}


def simple(texte):
    sans = ''.join(c for c in unicodedata.normalize('NFD', texte.replace('’', "'")) if not unicodedata.combining(c))
    return ' '.join(re.sub(r"[^a-z0-9]+", ' ', sans.lower()).split())


NOMS = {**{simple(n): n for n in LIEUX + AILLEURS}, **AUTREMENT}


def lire(texte):
    """Les prix lus, puis les lignes refusées."""
    prix, refus = [], []
    for i, brute in enumerate(texte.splitlines(), 1):
        ligne = brute.split('#')[0].strip()
        if '->' not in ligne:
            continue
        depart, reste = ligne.split('->', 1)
        arrivees, _, montant = reste.rpartition(':')
        montant = re.sub(r'\s|F(?:CFA)?$', '', montant.strip(), flags=re.I)
        if not montant:
            continue
        if not montant.isdigit() or not 50 <= int(montant) <= 10_000:
            refus.append(f'ligne {i} : prix illisible, « {montant} »')
            continue
        for vers in arrivees.split(','):
            noms = [' '.join(n.split()) for n in (depart, vers)]
            if any(len(re.sub(r'\D', '', n)) >= 8 or len(n) < 2 for n in noms):
                refus.append(f'ligne {i} : lieu illisible')
                continue
            for n in noms:
                if simple(n) not in NOMS:
                    print(f'Nouveau lieu, à relire : {n}', file=sys.stderr)
            prix.append((*(NOMS.get(simple(n), n) for n in noms), int(montant)))
    return prix, refus


def a_plat(taxis):
    return {(d['nom'], v): p['montant'] for d in taxis['departs'] for p in d['prix'] for v in p['vers']}


def ranger(trajets):
    """Départ, puis prix, puis arrivées, toujours dans l'ordre de la liste des lieux."""
    rang = lambda n: ((LIEUX + AILLEURS).index(n), '') if n in LIEUX + AILLEURS else (99, n)
    return [
        {'nom': d, 'prix': [{'montant': m, 'vers': sorted((v for (de, v), p in trajets.items() if de == d and p == m), key=rang)} for m in sorted({p for (de, _), p in trajets.items() if de == d})]}
        for d in sorted({de for de, _ in trajets}, key=rang)
    ]


def liste(trajets):
    connu = lambda a, b: (a, b) in trajets or (b, a) in trajets
    print('# Écris le prix après les deux points. Laisse vide si tu ne sais pas.')
    print("# Le prix est le même au retour, sauf si tu ajoutes une ligne pour l'autre sens.")
    print("# Un lieu qui manque ? Ajoute une ligne : Départ -> Arrivée : prix")
    for (a, b), prix in trajets.items():
        if a < b and trajets.get((b, a), prix) != prix:
            print(f'\n# À confirmer : aujourd’hui {prix} F dans un sens, {trajets[b, a]} F dans l’autre\n{a} -> {b} : \n{b} -> {a} : ')
    for i, depart in enumerate(GRANDS):
        print(f'\n# Au départ de {depart}')
        for vers in LIEUX + AILLEURS:
            if vers not in GRANDS[: i + 1] and not connu(depart, vers):
                print(f'{depart} -> {vers} : ')
    for i, depart in enumerate(ENSUITE[:-1]):
        print(f'\n# Au départ de {depart}')
        for vers in ENSUITE[i + 1 :]:
            if not connu(depart, vers):
                print(f'{depart} -> {vers} : ')
    print('\n# Les bus : écris les numéros que tu connais, à côté du prix du ticket')
    print('# Vus dans la presse, sans leur prix : 62, 67, 712, 725, 726')
    print('Bus à 200 F : \nBus à 300 F : \nBus à 500 F : ')


def principal():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('fichiers', nargs='*', type=Path)
    a.add_argument('--garder', action='store_true', help='ajoute les prix au site')
    a.add_argument('--liste', action='store_true', help='écrit les trajets qui manquent')
    a.add_argument('--dans', type=Path, default=DONNEES / 'taxis-cocody.json', help='un autre fichier, pour un essai')
    o = a.parse_args()
    taxis = json.loads(o.dans.read_text(encoding='utf-8'))
    trajets = a_plat(taxis)
    if o.liste:
        return liste(trajets)
    avant = dict(trajets)
    for fichier in o.fichiers:
        prix, refus = lire(fichier.read_text(encoding='utf-8'))
        print(*refus, sep='\n', end='\n' if refus else '')
        lus = {}
        for de, vers, montant in prix:
            if lus.setdefault((de, vers), montant) != montant:
                print(f'Deux prix pour {de} -> {vers} : {lus[de, vers]} et {montant}. Le premier est gardé.')
        trajets.update(lus)
    for cle in sorted(trajets):
        if cle in avant and avant[cle] != trajets[cle]:
            print(f'{cle[0]} -> {cle[1]} : {avant[cle]} devient {trajets[cle]}')
        if cle[0] < cle[1] and trajets.get(cle[::-1], trajets[cle]) != trajets[cle]:
            print(f'À vérifier, {cle[0]} et {cle[1]} : {trajets[cle]} dans un sens, {trajets[cle[::-1]]} dans l’autre')
    print(f'{len(trajets.keys() - avant.keys())} nouveaux, {len(trajets)} en tout')
    if o.garder:
        taxis['departs'] = ranger(trajets)
        taxis['collecte_le'] = datetime.date.today().isoformat()
        o.dans.write_text(json.dumps(taxis, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        print(f'Gardé dans {o.dans.name}')
    else:
        print("Rien n'est écrit. Relance avec --garder.")


if __name__ == '__main__':
    principal()
