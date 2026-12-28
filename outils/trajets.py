#!/usr/bin/env python3
"""Vérifie les fichiers envoyés par « Chronométrer un trajet », puis les ajoute à donnees/nos-trajets.json.

    python3 outils/trajets.py outils/recu/trajets-*.csv            regarde seulement
    python3 outils/trajets.py outils/recu/trajets-*.csv --garder   regarde, puis ajoute

L'heure exacte n'est jamais gardée : seulement le matin, la journée, le soir, la nuit ou le week-end.
Les arrêts sont écrits à la main : relis-les avant de garder, aucune adresse ni aucun nom ne doit y être.
"""
import argparse
import csv
import datetime
import hashlib
import json
import re
import statistics
from collections import defaultdict
from pathlib import Path

from releves import DONNEES, jour, lire, nombre

COLONNES = ['id', 'de', 'depart', 'vers', 'arrivee', 'moyen', 'vehicules', 'attente', 'route', 'prix', 'date', 'heure']
LIMITES = {'vehicules': (1, 9), 'attente': (0, 480), 'route': (1, 480), 'prix': (0, 50_000)}


def moment(date, heure, heures):
    if datetime.date.fromisoformat(date).weekday() >= 5:
        return 'weekend'
    return next((h['id'] for h in heures if h['debut'] <= heure < h['fin']), 'nuit')


def verifier(ligne, nos, communes, aujourdhui):
    """Le trajet, ou la raison du refus."""
    l = {c: ' '.join((ligne.get(c) or '').split()) for c in COLONNES}
    if not l['id']:
        return None, 'pas de numéro de trajet'
    for c in ('de', 'vers'):
        if l[c] not in communes:
            return None, f'commune inconnue : {l[c]}'
    if l['de'] == l['vers']:
        return None, 'départ et arrivée dans la même commune'
    for c in ('depart', 'arrivee'):
        if len(l[c]) < 3:
            return None, "pas d'arrêt"
        if len(re.sub(r'\D', '', l[c])) >= 8:
            return None, "un numéro de téléphone est écrit dans l'arrêt"
    if l['moyen'] not in nos['moyens']:
        return None, f"moyen inconnu : {l['moyen']}"
    nombres = {}
    for c, (mini, maxi) in LIMITES.items():
        n = nombre(l[c])
        if n is None or n != int(n) or not mini <= n <= maxi:
            return None, f'{c} illisible : {l[c]}'
        nombres[c] = int(n)
    date, heure = jour(l['date']), re.fullmatch(r'(\d{1,2}):\d{2}(:\d{2})?', l['heure'])
    if not date or date > aujourdhui:
        return None, f"date fausse : {l['date']}"
    if not heure or int(heure[1]) > 23:
        return None, f"heure fausse : {l['heure']}"
    empreinte = hashlib.sha256(l['id'].encode()).hexdigest()[:12]
    return {'id': empreinte, **{c: l[c] for c in ('de', 'depart', 'vers', 'arrivee', 'moyen')}, **nombres, 'date': date, 'moment': moment(date, int(heure[1]), nos['heures'])}, None


def ouvrir(chemin):
    texte = Path(chemin).read_text(encoding='utf-8-sig')
    lignes = csv.DictReader(texte.splitlines(), delimiter=';' if ';' in texte.split('\n', 1)[0] else ',')
    manque = [c for c in COLONNES if c not in (lignes.fieldnames or [])]
    if manque:
        raise SystemExit(f"{chemin} : il manque les colonnes {', '.join(manque)}. Est-ce bien un fichier de trajets ?")
    return list(lignes)


def bilan(trajets, regles):
    groupes = defaultdict(list)
    for t in trajets:
        groupes[t['de'], t['vers'], t['moment'], t['moyen']].append(t)
    for (de, vers, quand, moyen), liste in sorted(groupes.items()):
        totaux = [t['attente'] + t['route'] for t in liste]
        jours = {t['date'] for t in liste}
        centre = statistics.median(totaux)
        print(f'\n{de} > {vers}, {quand}, {moyen} : {len(liste)} trajets, {len(jours)} jours, {round(centre)} min au milieu, de {min(totaux)} à {max(totaux)} min')
        for a in sorted({f"{t['depart']} > {t['arrivee']}" for t in liste}):
            print(f'  - {a}')
        if len(liste) < regles['nombre']:
            print(f"  Il manque {regles['nombre'] - len(liste)} trajets.")
        if len(jours) < regles['jours']:
            print('  Il manque un autre jour.')
        loin = sorted(t for t in totaux if t > centre * 2 or t < centre / 2)
        if loin and len(totaux) >= 3:
            print(f"  À vérifier avec la personne : {', '.join(map(str, loin))} min.")


def principal():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('fichiers', nargs='+')
    a.add_argument('--garder', action='store_true', help='ajoute les trajets au site')
    a.add_argument('--dans', type=Path, default=DONNEES / 'nos-trajets.json', help='un autre fichier, pour un essai')
    o = a.parse_args()
    communes = {c['nom'] for c in lire('fiche')['communes']}
    regles = lire('releves')['regles']['trajets']
    nos = json.loads(o.dans.read_text(encoding='utf-8'))
    connus = {t['id'] for t in nos['trajets']}
    neufs, deja, refus = [], 0, 0
    for chemin in o.fichiers:
        for i, ligne in enumerate(ouvrir(chemin), 2):
            t, raison = verifier(ligne, nos, communes, datetime.date.today().isoformat())
            if raison:
                refus += 1
                print(f'{Path(chemin).name}, ligne {i} refusée : {raison}')
            elif t['id'] in connus:
                deja += 1
            else:
                connus.add(t['id'])
                neufs.append(t)
    tous = sorted(nos['trajets'] + neufs, key=lambda t: (t['de'], t['vers'], t['date'], t['id']))
    print(f'{len(neufs)} nouveaux, {deja} déjà là, {refus} refusés')
    bilan(tous, regles)
    if o.garder:
        nos['trajets'] = tous
        o.dans.write_text(json.dumps(nos, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        print(f'\nGardé dans {o.dans.name}')
    else:
        print("\nRien n'est écrit. Relis les arrêts, puis relance avec --garder.")


if __name__ == '__main__':
    principal()
