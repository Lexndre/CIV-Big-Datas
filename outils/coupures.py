#!/usr/bin/env python3
"""Vérifie les carnets envoyés par « Noter les coupures », puis les ajoute à donnees/nos-coupures.json.

    python3 outils/coupures.py outils/recu/coupures-*.csv            regarde seulement
    python3 outils/coupures.py outils/recu/coupures-*.csv --garder   regarde, puis ajoute

Un carnet envoyé plusieurs fois remplace le précédent. L'heure exacte n'est jamais gardée.
"""
import argparse
import csv
import datetime
import hashlib
import json
from collections import defaultdict
from pathlib import Path

from releves import DONNEES, jour, lire, nombre

COLONNES = ['carnet', 'du', 'au', 'commune', 'quartier', 'quoi', 'date', 'heure', 'minutes', 'reseau', 'mbps']
PLUS_LONGUE = 30 * 24 * 60


def verifier(ligne, reseaux, quartiers, aujourdhui):
    """La ligne propre, ou la raison du refus."""
    l = {c: ' '.join((ligne.get(c) or '').split()) for c in COLONNES}
    if not l['carnet']:
        return None, 'pas de numéro de carnet'
    if l['quartier'] not in quartiers.get(l['commune'], ()):
        return None, f"quartier inconnu : {l['quartier']}, {l['commune']}"
    du, au, date = (jour(l[c]) for c in ('du', 'au', 'date'))
    if not (du and au and date) or not du <= date <= au <= aujourdhui:
        return None, f"dates fausses : du {l['du']} au {l['au']}, le {l['date']}"
    commun = {'id': hashlib.sha256(l['carnet'].encode()).hexdigest()[:12], 'commune': l['commune'], 'quartier': l['quartier'], 'du': du, 'au': au, 'quoi': l['quoi'], 'date': date}
    if l['quoi'] == 'rien':
        return commun, None
    if l['quoi'] in ('courant', 'eau'):
        n = nombre(l['minutes'])
        if n is None or n != int(n) or not 1 <= n <= PLUS_LONGUE:
            return None, f"durée illisible : {l['minutes']}"
        return {**commun, 'minutes': int(n)}, None
    if l['quoi'] == 'vitesse':
        n = nombre(l['mbps'])
        if l['reseau'] not in reseaux:
            return None, f"réseau inconnu : {l['reseau']}"
        if n is None or not 0 <= n <= 2000:
            return None, f"vitesse illisible : {l['mbps']}"
        return {**commun, 'reseau': l['reseau'], 'mbps': n, 'heure': l['heure']}, None
    return None, f"ligne inconnue : {l['quoi']}"


def ouvrir(chemin):
    texte = Path(chemin).read_text(encoding='utf-8-sig')
    lignes = csv.DictReader(texte.splitlines(), delimiter=';' if ';' in texte.split('\n', 1)[0] else ',')
    manque = [c for c in COLONNES if c not in (lignes.fieldnames or [])]
    if manque:
        raise SystemExit(f"{chemin} : il manque les colonnes {', '.join(manque)}. Est-ce bien un carnet de coupures ?")
    return list(lignes)


def en_carnets(lignes):
    """Un carnet et ses mesures, à partir des lignes d'un même fichier."""
    carnets, vitesses = {}, []
    for l in lignes:
        c = carnets.setdefault(l['id'], {**{k: l[k] for k in ('id', 'commune', 'quartier', 'du', 'au')}, 'coupures': []})
        if 'minutes' in l:
            c['coupures'].append({'quoi': l['quoi'], 'date': l['date'], 'minutes': l['minutes']})
        elif 'mbps' in l:
            cle = hashlib.sha256(f"{l['id']}{l['date']}{l['heure']}{l['mbps']}".encode()).hexdigest()[:12]
            vitesses.append({'id': cle, 'commune': l['commune'], 'reseau': l['reseau'], 'date': l['date'], 'mbps': l['mbps']})
    return carnets, vitesses


def jours(c):
    return (datetime.date.fromisoformat(c['au']) - datetime.date.fromisoformat(c['du'])).days + 1


def bilan(nos, regles):
    par_commune = defaultdict(list)
    for c in nos['carnets']:
        par_commune[c['commune']].append(c)
    for commune in sorted({*par_commune, *(v['commune'] for v in nos['vitesses'])}):
        carnets = par_commune[commune]
        longs = [c for c in carnets if jours(c) >= regles['jours']]
        mesures = [v for v in nos['vitesses'] if v['commune'] == commune]
        print(f"\n{commune} : {len(longs)} carnets sur {regles['carnets']} tenus {regles['jours']} jours, {len(mesures)} mesures sur {regles['vitesses']}")
        for c in carnets:
            coupe = {q: sum(x['minutes'] for x in c['coupures'] if x['quoi'] == q) for q in ('courant', 'eau')}
            print(f"  - {c['quartier']}, {jours(c)} jours, {coupe['courant']} min sans courant, {coupe['eau']} min sans eau")
            if max(coupe.values()) > jours(c) * 720:
                print('    À vérifier avec la personne : plus de la moitié du temps.')


def principal():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('fichiers', nargs='+')
    a.add_argument('--garder', action='store_true', help='ajoute les carnets au site')
    a.add_argument('--dans', type=Path, default=DONNEES / 'nos-coupures.json', help='un autre fichier, pour un essai')
    o = a.parse_args()
    quartiers = defaultdict(set)
    for q in lire('a-pied')['quartiers']:
        quartiers[q['commune']].add(q['nom'])
    nos = json.loads(o.dans.read_text(encoding='utf-8'))
    carnets, vitesses = {c['id']: c for c in nos['carnets']}, {v['id']: v for v in nos['vitesses']}
    refus = 0
    for chemin in o.fichiers:
        bonnes = []
        for i, ligne in enumerate(ouvrir(chemin), 2):
            l, raison = verifier(ligne, nos['reseaux'], quartiers, datetime.date.today().isoformat())
            if raison:
                refus += 1
                print(f'{Path(chemin).name}, ligne {i} refusée : {raison}')
            else:
                bonnes.append(l)
        siens, mesures = en_carnets(bonnes)
        for c in siens.values():
            if c['id'] not in carnets or carnets[c['id']]['au'] <= c['au']:
                carnets[c['id']] = c
        vitesses.update({v['id']: v for v in mesures})
    nos['carnets'] = sorted(carnets.values(), key=lambda c: (c['commune'], c['du'], c['id']))
    nos['vitesses'] = sorted(vitesses.values(), key=lambda v: (v['commune'], v['date'], v['id']))
    print(f"{len(nos['carnets'])} carnets, {len(nos['vitesses'])} mesures, {refus} lignes refusées")
    bilan(nos, lire('releves')['regles']['coupures'])
    if o.garder:
        o.dans.write_text(json.dumps(nos, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        print(f'\nGardé dans {o.dans.name}')
    else:
        print("\nRien n'est écrit. Relance avec --garder.")


if __name__ == '__main__':
    principal()
