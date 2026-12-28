#!/usr/bin/env python3
"""Vérifie les fichiers envoyés par la fiche de relevé, puis les ajoute à donnees/nos-releves.json.

    python3 outils/releves.py outils/recu/*.csv            regarde seulement
    python3 outils/releves.py outils/recu/*.csv --garder   regarde, puis ajoute

Une ligne fausse est refusée et le reste passe. Un fichier envoyé deux fois ne compte qu'une fois.
Les endroits sont écrits à la main : relis-les avant de garder, aucun nom de personne ne doit y être.
Le site applique ensuite lui-même les règles de donnees/releves.json.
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

DONNEES = Path(__file__).resolve().parent.parent / 'donnees'
COLONNES = ['id', 'produit', 'prix', 'quantite', 'commune', 'endroit', 'vendeur', 'date']


def lire(nom):
    return json.loads((DONNEES / f'{nom}.json').read_text(encoding='utf-8'))


def nombre(texte):
    """« 1 500 », « 0,5 ». None si ce n'est pas un nombre."""
    propre = re.sub(r'\s', '', texte).replace(',', '.')
    return float(propre) if re.fullmatch(r'\d+(\.\d+)?', propre) else None


def jour(texte):
    """Un tableur réécrit parfois 2027-01-03 en 03/01/2027."""
    for forme in ('%Y-%m-%d', '%d/%m/%Y'):
        try:
            return datetime.datetime.strptime(texte.strip(), forme).date().isoformat()
        except ValueError:
            pass
    return None


def verifier(ligne, fiche, aujourdhui):
    """Le relevé, ou la raison du refus."""
    l = {c: (ligne.get(c) or '').strip() for c in COLONNES}
    prix, quantite, date = nombre(l['prix']), nombre(l['quantite']), jour(l['date'])
    endroit = ' '.join(l['endroit'].split())
    if not l['id']:
        return None, 'pas de numéro de relevé'
    if l['produit'] not in {p['id'] for p in fiche['produits']}:
        return None, f"produit inconnu : {l['produit']}"
    if not prix or prix != int(prix) or prix > 9_999_999:
        return None, f"prix illisible : {l['prix']}"
    if not quantite or quantite > 1000:
        return None, f"quantité illisible : {l['quantite']}"
    if l['commune'] not in {c['nom'] for c in fiche['communes']} | set(fiche['villes']):
        return None, f"commune inconnue : {l['commune']}"
    if len(endroit) < 3:
        return None, "pas d'endroit"
    if len(re.sub(r'\D', '', endroit)) >= 8:
        return None, "un numéro de téléphone est écrit dans l'endroit"
    if l['vendeur'] not in fiche['vendeurs']:
        return None, f"sorte de vendeur inconnue : {l['vendeur']}"
    if not date or date > aujourdhui:
        return None, f"date fausse : {l['date']}"
    # L'heure du relevé est dans son numéro : on n'en publie qu'une empreinte.
    empreinte = hashlib.sha256(l['id'].encode()).hexdigest()[:12]
    return {'id': empreinte, 'produit': l['produit'], 'prix': int(prix), 'quantite': int(quantite) if quantite == int(quantite) else quantite, 'commune': l['commune'], 'endroit': endroit, 'vendeur': l['vendeur'], 'date': date}, None


def ouvrir(chemin):
    texte = Path(chemin).read_text(encoding='utf-8-sig')
    entete = texte.split('\n', 1)[0]
    lignes = csv.DictReader(texte.splitlines(), delimiter=';' if ';' in entete else ',')
    manque = [c for c in COLONNES if c not in (lignes.fieldnames or [])]
    if manque:
        raise SystemExit(f"{chemin} : il manque les colonnes {', '.join(manque)}. Est-ce bien un fichier de la fiche de relevé ?")
    return list(lignes)


def bilan(releves, fiche, regles):
    """Un bilan par mois : l'indice compare des mois entiers."""
    noms = {p['id']: p['nom'] for p in fiche['produits']}
    groupes = defaultdict(list)
    for r in releves:
        groupes[r['produit'], r['commune'], r['date'][:7]].append(r)
    for (produit, commune, mois), liste in sorted(groupes.items()):
        prix = [r['prix'] / r['quantite'] for r in liste]
        endroits = {r['endroit'].lower() for r in liste}
        milieu = statistics.median(prix)
        loin = sorted({round(p) for p in prix if p > milieu * regles['ecart'] or p < milieu / regles['ecart']}) if len(prix) >= 3 else []
        print(f'\n{noms[produit]}, {commune}, {mois[5:]}/{mois[:4]} : {len(liste)} vendeurs, {len(endroits)} endroits, {round(milieu)} F au milieu, de {round(min(prix))} à {round(max(prix))} F')
        for e in sorted({r['endroit'] for r in liste}):
            print(f'  - {e}')
        if len(liste) < regles['vendeurs']:
            print(f"  Il manque {regles['vendeurs'] - len(liste)} vendeurs.")
        if len(endroits) < regles['endroits']:
            print('  Il manque un autre endroit.')
        if loin:
            print(f"  À redemander sur place : {', '.join(map(str, loin))} F. Si c'est juste, ajoute « {produit}/{commune} » dans confirmes.")


def principal():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('fichiers', nargs='+')
    a.add_argument('--garder', action='store_true', help='ajoute les relevés au site')
    a.add_argument('--dans', type=Path, default=DONNEES / 'nos-releves.json', help='un autre fichier, pour un essai')
    o = a.parse_args()
    fiche, regles = lire('fiche'), lire('releves')['regles']['prix']
    nos = json.loads(o.dans.read_text(encoding='utf-8'))
    connus = {r['id'] for r in nos['releves']}
    neufs, deja, refus = [], 0, 0
    for chemin in o.fichiers:
        for i, ligne in enumerate(ouvrir(chemin), 2):
            r, raison = verifier(ligne, fiche, datetime.date.today().isoformat())
            if raison:
                refus += 1
                print(f'{Path(chemin).name}, ligne {i} refusée : {raison}')
            elif r['id'] in connus:
                deja += 1
            else:
                connus.add(r['id'])
                neufs.append(r)
    tous = sorted(nos['releves'] + neufs, key=lambda r: (r['produit'], r['commune'], r['date'], r['id']))
    print(f'{len(neufs)} nouveaux, {deja} déjà là, {refus} refusés')
    bilan(tous, fiche, regles)
    if o.garder:
        nos['releves'] = tous
        o.dans.write_text(json.dumps(nos, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
        print(f'\nGardé dans {o.dans.name}')
    else:
        print('\nRien n\'est écrit. Relis les endroits, puis relance avec --garder.')


if __name__ == '__main__':
    principal()
