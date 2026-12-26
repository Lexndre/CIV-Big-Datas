"""Prépare donnees/villes/<ville>.json à partir d'OpenStreetMap (licence ODbL).

    python3 outils/ville.py bouake               refait les fichiers avec l'extrait déjà téléchargé
    python3 outils/ville.py bouake --telecharger  reprend d'abord un extrait à jour (environ 8 Mo)

L'extrait reste dans outils/brut/<ville>/. Aucune position n'est inventée : tout vient d'OpenStreetMap.
Pour une ville de plus : une entrée dans VILLES, puis --telecharger.
"""
import json, math, re, sys, time, urllib.parse, urllib.request
from collections import Counter, defaultdict
from pathlib import Path

import abidjan as base
from abidjan import anneaux, arrondi, cle, coeur, dedans, dist, filer, ligne, rogner, serrer, simplifier, superficies

ICI = Path(__file__).resolve().parent
SORTIE = ICI.parent / 'donnees' / 'villes'

VILLES = {
    'bouake': {
        'nom': 'Bouaké', 'region': 'gbeke', 'departement': 'bouake', 'commune': 19449293,
        'cadre': (7.55, -5.20, 7.82, -4.84),  # sud, ouest, nord, est
        'aeroport': 200164087,
        # Noms remis en forme : nom dans OpenStreetMap -> nom affiché.
        'noms': {'Ngattakro': "N'Gattakro", 'Dar-Es-Salam': 'Dar-es-Salam', 'Cité résidentielle Sicogi': 'Cité Sicogi', 'Zone Industrielle': 'Zone industrielle', 'Kotia-Koffikro': 'Kotia-Koffikro (village)'},
        # Des quartiers sans point à eux : on les place au milieu des lieux publics qui portent leur nom, deux au moins.
        'deduits': {
            'Commerce': ['BNI - Agence Commerce', 'n5588289961', 'La Grande Mosquée du Commerce', 'n5568801023'],
            'Kamounoukro': ['Eglise Protestante Évangélique CMA. CI de Kamonoukro', 'Groupe Scolaire Kamonoukro', 'n5533782671'],
            'Tolla Kouadiokro': ['w440774356', 'EPV Le Pinson de Tollakouadiokro', 'Église Évangélique de Tollakouadiokro'],
            'Beaufort': ['Église Catholique Sainte-Élisabeth de Beaufort', 'Église des Assemblées de Dieu de Beaufort'],
            'Kotiakoffikro': ['n5559392675', 'n5559392682', 'EPP Kotiakoffikro'],
            "N'Dakro": ['w1448527966', "École Primaire N'Dakro 1", "École Publique Primaire N'Dakro"],
            'Air France III': ['n5575655583', 'n5247233573', 'Mosquée de Air France 3', 'Mosquée Air France 3'],
            'Dar-es-Salam 3': ['w1122676789', 'Groupe Scolaire Dar-es-Salam 3'],
            'Olienou': ['n5566413834', 'Groupe Scolaire Olienou', "Église Catholique d'Olienou"],
            'Maroc': ['n5559669041', 'n5559669042', 'Groupe Scolaire Maroc 1'],
            'Diezoukouamekro': ['n5549928178', 'n5549928180'],
            'La Zone': ['w577497768', 'n5176106775', 'École Protestante 1 Zone', 'Grande Mosquée de la Zone'],
        },
        # Les quartiers que cite Wikipédia, et leur nom sur la carte. None : personne ne l'a encore placé.
        'cites': {
            'source': {'nom': 'Wikipédia, Bouaké (licence CC BY-SA)', 'adresse': 'https://fr.wikipedia.org/wiki/Bouak%C3%A9', 'date': '2026-12-26'},
            'noms': {
                'Dougouba': 'Dougouba', 'Liberté': 'Liberté', 'Kodiakoffikro': 'Kotiakoffikro', 'Attienkro': 'Attienkro', 'Dar-es-Salam 1': None, 'Dar-es-Salam 2': None, 'Dar-es-Salam 3': 'Dar-es-Salam 3',
                'Camp militaire': 'Camp militaire', 'Belleville 1': 'Belleville 1', 'Belleville 2': 'Belleville 2', 'Sokoura': 'Sokoura', 'Idessa': None, 'Kanakro': 'Kannankro', 'Koko': 'Koko',
                'Lycée municipal': 'Municipal', 'Zone industrielle': 'Zone industrielle', 'Tièrèkro': 'Tiérékro', 'Gonfreville': 'Gonfreville', 'Niankoukro': 'Gnankoukro', 'Konankankro': None, 'Allokokro': 'Allokokro',
                'Mamianou': 'Mamianou', 'Kamounoukro': 'Kamounoukro', 'Tolla Kouadiokro': 'Tolla Kouadiokro', 'Beaufort': 'Beaufort', 'Nimbo': 'Nimbo', 'Air France 1': 'Air France I', 'Air France 2': 'Air France II',
                'Air France 3': 'Air France III', "N'Gouatanoukro": None, 'Kennedy': 'Kennedy', "N'Gattakro": "N'Gattakro", 'Ahougnanssou': 'Ahougnansou', 'Broukro 1': 'Broukro', 'Broukro 2': None, 'Houphouët-Ville': None,
                "N'Dakro": "N'Dakro", 'Commerce': 'Commerce',
            },
        },
        'militaires': {'Camp militaire': 'Camp Militaire de Bouaké'},
        'reperes': [('stade', 'Stade de la Paix', 'w1135391539'), ('stade', 'Stade Djibo Youssouf Nicolas', 'w1315961262')],
        # Lieux choisis à la main : identifiant -> (type, nom, cité aussi par une autre source du site).
        'services': {
            'w244817167': ('mairie', 'Hôtel de ville', False), 'n5596163875': ('mairie', 'Délégation de Koko, état civil principal', False), 'w456811954': ('mairie', 'Mairie annexe de Gonfreville', False),
            'n5568698975': ('mairie', 'Délégation de Bouaké 4', False), 'n5557193132': ('mairie', "État civil d'Ahougnansou", False),
            'w315450061': ('chu', 'CHU de Bouaké', True), 'w1085847205': ('hopital', 'CHR de Bouaké', True), 'w1122672061': ('hopital', 'Hôpital Saint-Camille', True), 'w786208273': ('hopital', 'Hôpital psychiatrique', False),
            'w802880170': ('hopital', 'Hôpital Mère-Enfant Akwaba-Catalunya', False), 'w1085873083': ('hopital', 'Institut de cardiologie de Bouaké', False),
            'w786210496': ('centre', 'Centre antituberculeux', False), 'w802864994': ('centre', 'Formation sanitaire urbaine de Dar-es-Salam', False), 'n2164262680': ('centre', "Centre de santé urbain d'Ahougnansou", False),
            'n5247233573': ('centre', "Centre de santé urbain d'Air France III", False), 'n5247312251': ('centre', 'Centre de santé urbain de Broukro', False), 'n5549928180': ('centre', 'Centre de santé urbain de Diézou', False),
            'n5569100873': ('centre', 'Centre de santé urbain de Nimbo', False), 'n5550031967': ('centre', 'Centre de santé urbain de Sokoura', False), 'n5559392682': ('centre', 'Centre de santé de Kotiakoffikro', False),
            'n5546106181': ('centre', 'Maternité de Koko', False), 'n5250615822': ('centre', 'Maternité de Sokoura', False), 'n5559669042': ('centre', 'Centre de santé Le Recours du Maroc', False), 'n5562250401': ('centre', 'Centre de secours médical du Banco', False),
            'n5566413834': ('centre', "Case de santé d'Olienou", False), 'n5557329269': ('centre', 'Centre de santé Akwaba de Gonfreville', False), 'w573228866': ('centre', 'Dispensaire et maternité Saint-Camille, Belleville 2', False),
            'n5665070121': ('centre', 'Centre de santé du campus 1', False), 'n5568733140': ('centre', 'Centre de santé du campus 2', False), 'n5596160883': ('centre', "Institut national d'hygiène publique", False),
            'n5565403592': ('centre', 'Centre de santé Dominique Ouattara de Kahankro', False), 'n5176106775': ('centre', 'Centre de santé chrétien de la Zone', False),
            'n5546618619': ('centre', 'Service de santé scolaire et universitaire 3', False), 'n5568547889': ('centre', 'Service de santé scolaire et universitaire 2, Nimbo', False),
            'n5564412218': ('clinique', 'Centre Jean-Baptiste Vatelot', True), 'n5556226410': ('clinique', 'Centre médical Berthel', False), 'n5548273238': ('clinique', 'Clinique Cem Chic', False), 'n5546120853': ('clinique', 'Clinique La Sentinelle Santé', False),
            'n5568817604': ('clinique', 'Clinique médicale Bouaké', False), 'n5552326645': ('clinique', 'Clinique médicale Reine Pokou', False), 'n5568761848': ('clinique', 'Clinique médicale Sainte-Madeleine', False),
            'n5568801023': ('clinique', 'Clinique médicale Étoile du Commerce', False), 'n5247312253': ('clinique', 'Clinique médico-chirurgicale Nanan', False), 'n5564047385': ('clinique', 'Clinique médico-chirurgicale Saint-Martin', False),
            'n5558977435': ('clinique', 'Clinique Santé pour tous', False), 'n5265741630': ('clinique', 'Nouvelle Polyclinique du Centre', False), 'n5564047384': ('clinique', 'Polyclinique Kennedy', False),
            'n5558977459': ('clinique', 'Polyclinique nouvelle de Belleville', False), 'n5250615826': ('clinique', 'Polyclinique Sainte-Fraternité', False), 'n9956254912': ('clinique', 'Maternité Bethesda', True),
            'n7114432085': ('commissariat', 'Commissariat du 1ᵉʳ arrondissement', False), 'w440948384': ('commissariat', 'Commissariat du 2ᵉ arrondissement', False), 'n5568831251': ('commissariat', 'Commissariat du 4ᵉ arrondissement', False),
            'n3768753834': ('commissariat', 'Commissariat du 5ᵉ arrondissement', False), 'n6723702290': ('commissariat', 'Commissariat du 6ᵉ arrondissement', False), 'w251002458': ('commissariat', 'Préfecture de police', False),
            'n5569893455': ('commissariat', 'Police municipale', False), 'n5556817205': ('gendarmerie', "Gendarmerie, près d'Ahougnansou", False), 'n5568675116': ('gendarmerie', 'Gendarmerie du centre-ville', False),
            'n5569112165': ('pompiers', 'Sapeurs-pompiers militaires, 3ᵉ compagnie', False),
            'w446130479': ('grandmarche', 'Marché de gros', False), 'w244817449': ('grandmarche', 'Marché de Koko', False), 'w244396962': ('grandmarche', 'Marché de Dar-es-Salam', False), 'w373237273': ('grandmarche', "Marché d'Ahougnansou", False),
            'w244685333': ('grandmarche', 'Marché de Broukro', False), 'w440774356': ('grandmarche', 'Marché de Tolla Kouadiokro', False),
            'n5568831245': ('marche', "Marché d'Air France", False), 'w1300106924': ('marche', 'Marché Bromakoté', False), 'w483066806': ('marche', "Marché d'attiéké", False), 'n5533395958': ('marche', 'Marché de Djambourou', False),
            'n5556560240': ('marche', 'Marché de Gonfreville', False), 'n5548509396': ('marche', 'Marché de Konaté', False), 'n5559392675': ('marche', 'Marché de Kotiakoffikro', False), 'n5559669041': ('marche', 'Marché de Maroc', False),
            'n5575655583': ('marche', "Petit marché d'Air France III", False), 'w377440716': ('marche', "Petit marché d'Air France", False), 'n5557336516': ('marche', 'Petit marché de Belleville 1', False),
            'n5558977445': ('marche', 'Petit marché de Belleville 2', False), 'w1448527966': ('marche', "Petit marché de N'Dakro", False), 'w577497768': ('marche', 'Petit marché de la Zone', False), 'n5562265877': ('marche', 'Petit marché du Banco', False),
            'n5562031037': ('marche', 'Petit marché du Banco, côté sud', False), 'n3763576774': ('marche', 'Petit marché du CHU', False), 'n5550997140': ('marche', "Petit marché de N'Gattakro", False),
            'n4053875665': ('gare', 'Gare ferroviaire', False), 'n2354702071': ('gare', 'Gare routière du grand marché', False), 'w484678225': ('gare', 'Gare UTB', False),
            'n13713476503': ('arret', 'ART Luxury Bus', False), 'n10314787286': ('arret', 'AVS Transport, Nimbo', False), 'n3127447005': ('arret', 'B-Trans', False), 'n5209368558': ('arret', 'CTE', False), 'n8103786319': ('arret', 'CITR', False),
            'n6632852620': ('arret', 'Gare CK', False), 'n8103472422': ('arret', 'Gare JTB', False), 'w483066820': ('arret', 'Gare Malex', False), 'n3018325477': ('arret', 'Gare vers le Moronou', False), 'w299257023': ('arret', 'Gare SBTA', False),
            'n5669142323': ('arret', 'Gare TCV', False), 'n8103472421': ('arret', 'Gare UTS', False), 'n4942549624': ('arret', 'Gare vers Abengourou', False), 'n5806847614': ('arret', 'Gare vers Diabo, centre-ville', False),
            'w428012391': ('arret', 'Gare vers Diabo', False), 'n5209368557': ('arret', 'Gare vers Sakassou', False), 'n4754502128': ('arret', 'Gare vers Yorobodi', False), 'n6445075791': ('arret', 'Labelle Gare', False),
            'n8103793017': ('arret', 'Léopard Transport', False), 'n5999002896': ('arret', 'Noor Transport Voyageurs', False), 'n7060358985': ('arret', 'Rimbo Transport Voyageurs', False), 'n6720381562': ('arret', 'Sonef Transport Voyageurs', False),
            'w183164961': ('universite', 'Université Alassane Ouattara, campus 1', False), 'w341270317': ('universite', 'Université Alassane Ouattara, campus 2', False),
            'n5533782660': ('universite', 'Institut national de formation des agents de santé (INFAS)', False), 'n5536550822': ('universite', "Centre d'animation et de formation pédagogique (CAFOP)", False),
            'w376533420': ('ecole', "Université de l'Atlantique", False), 'w430029704': ('ecole', 'Académie internationale des sciences et techniques', False), 'n9724423717': ('ecole', 'EDHEG', False), 'n8569438800': ('ecole', 'ESSECT Poincaré', False),
            'n5552256567': ('ecole', 'Groupe École supérieure de commerce', False), 'n5588191576': ('ecole', 'Groupe École des hautes études commerciales', False), 'n2573445777': ('ecole', "Institut des technologies d'Abidjan, Bouaké", False),
            'n5552256564': ('ecole', 'École supérieure de commerce et de technologie', False), 'n5497510495': ('ecole', 'École supérieure des hautes études technologiques et commerciales', False),
            'w574523106': ('ecole', "École supérieure d'information, de communication et de commerce Afrique", False),
        },
        # « Commissariat du 1ᵉʳ » est saisi à deux endroits.
        'jumeaux': {'n7114432085': 'n5549956204'},
        # Médecine traditionnelle, bureaux et dépôts : pas une officine.
        'ecartes': {'n5540781394', 'n5568640017', 'n5545575716'},
    },
    'yamoussoukro': {
        'nom': 'Yamoussoukro', 'region': 'yamoussoukro', 'departement': 'yamoussoukro', 'commune': 19465793,
        'cadre': (6.68, -5.43, 6.95, -5.12),
        'aeroport': 401016930,
        # Les logements dessinés sans point à eux sont des cités, sauf ceux-ci.
        'genres': {'Sanhourikro': 'village'},
        'noms': {'Energie': 'Énergie', "N'zuéssy": "N'Zuessy", 'Boigny Résidendiel': 'Boigny Résidentiel', 'Citée INP-HB Sud': 'Cité INP-HB Sud'},
        'deduits': {
            'Sinzibo': ['Collège Sinzibo', 'Groupe Scolaire Sinzibo', 'Paroisse de Saint Félix de Sinzibo'],
            'Fondation': ['Marché Fondation', 'Groupe Scolaire Fondation', 'Pharmacie de la fondation'],
        },
        'cites': {
            'source': {'nom': 'Wikipédia, Yamoussoukro (licence CC BY-SA)', 'adresse': 'https://fr.wikipedia.org/wiki/Yamoussoukro', 'date': '2026-12-26'},
            'noms': {
                'Assabou': 'Assabou', 'Habitat': 'Habitat', 'Dioulakro': 'Dioulabougou', 'Kokrenou': 'Kokrenou', 'Morofé': 'Morofé', "N'Zuessy": "N'Zuessy", '220 Logements': '220 Logements', 'Énergie': 'Énergie',
                'Sopim': 'Sopim', 'Belleville': 'Belleville', 'Millionnaire': 'Millionnaire', 'Nanan': 'Nanan', 'Quartier Thérèse': 'Thérèse', 'Sinzibo': 'Sinzibo', 'Cabinebo': None,
                'Kpagbassou 1 et 2': 'Kpangbassou', 'Makora': None, 'Riviera': 'Riviera', 'Mofaitai': None, '80 Logements': '80 Logements',
            },
        },
        'militaires': {},
        'reperes': [('basilique', 'Basilique Notre-Dame de la Paix', 'w89584501'), ('stade', 'Stade Charles Konan Banny', 'w674212463')],
        'services': {
            'w90358424': ('mairie', 'Hôtel de ville', False), 'w1144432818': ('mairie', 'État civil', False),
            'w94224466': ('hopital', 'CHR de Yamoussoukro', True), 'w399788313': ('hopital', 'Hôpital catholique Saint-Joseph Moscati', False), 'w1217640219': ('hopital', 'Hôpital psychiatrique Saint-Vincent-de-Paul', True),
            'w1226037127': ('centre', 'Protection maternelle et infantile', False), 'w1310828346': ('centre', 'Centre de santé intégré Olivia Yacé', False), 'w1389830645': ('centre', 'Centre de santé urbain de Morofé', False),
            'w1287825617': ('centre', "Centre de santé urbain de N'Zuessy", False), 'w1212098144': ('centre', 'Centre de transfusion sanguine', False), 'w807905435': ('centre', 'Dispensaire urbain Sainte-Famille', False),
            'n6618545143': ('centre', "Centre de santé d'Akpessékro", False), 'w858890296': ('centre', 'Centre ophtalmologique de Kami', False), 'n11768630764': ('centre', 'Centre de santé de Bonzi', False),
            'n14179638879': ('centre', "Centre de santé rural de N'Gattakro", False), 'w399649193': ('centre', "Institut national d'hygiène publique", False), 'w282802432': ('centre', "Infirmerie de l'INP-HB Centre", False), 'w651845498': ('centre', "Infirmerie de l'INP-HB Sud", False),
            'n4745947711': ('clinique', 'Clinique AIBEF', False), 'n4551159691': ('clinique', 'Clinique Emmanuel', False), 'w359369882': ('clinique', 'Clinique Saint-Augustin', False), 'w454253521': ('clinique', 'Clinique La Grâce des Lacs', False), 'w1230145222': ('clinique', 'Groupe médical Saint-Sauveur', False),
            'n3640923469': ('commissariat', 'Commissariat du 1ᵉʳ arrondissement', False), 'w1208341827': ('commissariat', 'Commissariat du 2ᵉ arrondissement', False), 'w1315204920': ('commissariat', 'Commissariat du 3ᵉ arrondissement', False),
            'n9562398242': ('commissariat', 'Préfecture de police', False), 'w1209565183': ('gendarmerie', 'Gendarmerie', False), 'w93380376': ('pompiers', 'Sapeurs-pompiers militaires, 5ᵉ compagnie', False),
            'w72065966': ('grandmarche', "Marché de l'Habitat", False), 'w1145219536': ('grandmarche', 'Nouveau marché', False),
            'w1146111722': ('marche', 'Marché des 220 Logements', False), 'w1245073154': ('marche', 'Marché artisanal', False), 'w1343588393': ('marche', 'Marché Canari', False), 'w1144532753': ('marche', 'Marché Fondation', False),
            'w399614113': ('marche', 'Marché de Kossou', False), 'w808470398': ('marche', 'Marché de volaille', False), 'w1180095024': ('marche', 'Petit marché Sopim', False), 'w1257537392': ('marche', 'Marché de fruits et légumes', False),
            'w454376618': ('gare', 'Gare UTB', False),
            'n4977863620': ('arret', 'AVS Transport', False), 'n4744660221': ('arret', 'Abass Transport', False), 'n11865540469': ('arret', 'ART Luxury Bus', False), 'n7950486987': ('arret', 'Gare CTE', False), 'n11906703009': ('arret', 'Gare Léopard', False),
            'n9326883299': ('arret', 'Gare STAFF', False), 'w1217436199': ('arret', 'Gare TSR', False), 'w399601193': ('arret', 'Gare vers Zatta', False), 'n7061189085': ('arret', 'Labelle Transport', False), 'w1222214453': ('arret', 'SBTA', False),
            'w183319586': ('universite', 'INP-HB, site Centre', False), 'w93493956': ('universite', 'INP-HB, site Nord', False), 'w689976180': ('universite', 'INP-HB, site Sud', False),
            'w1172625430': ('universite', "Centre d'animation et de formation pédagogique (CAFOP)", False), 'w1209563185': ('universite', 'Institut national de formation judiciaire', False),
            'w1217442513': ('ecole', "Institut supérieur de commerce et d'administration des entreprises (ISCAE)", False), 'n11337789569': ('ecole', 'Institut universitaire Saint-Jean-Paul II', False), 'w1222520529': ('ecole', 'International High Business Institute', False),
            'w1226038596': ('ecole', 'Seeka University', False), 'n12871934122': ('ecole', "École supérieure pluridisciplinaire d'Abidjan, Yamoussoukro", False), 'w797937345': ('ecole', 'HECAD', False), 'w1261787139': ('ecole', 'ESETEC', False),
            'w1263336084': ('ecole', 'Université internationale de Yamoussoukro', False), 'w1286936956': ('ecole', 'ESBTP', False), 'n6968420931': ('ecole', 'Pigier', False), 'n12158126801': ('ecole', 'Afrique Supagro', False), 'w1259406285': ('ecole', 'Digital Farming School', False),
        },
        'jumeaux': {},
        'ecartes': set(),
    },
}


def requetes(v):
    b = ','.join(map(str, v['cadre']))
    return {
        'limites': f'relation[boundary=administrative][admin_level~"^(7|8)$"]({b});out geom;',
        'quartiers': f'(nwr[place~"^(city|town|suburb|quarter|neighbourhood|village|hamlet)$"]({b});wr[landuse=residential][name]({b});wr[landuse=military][name]({b}););out geom;',
        'rues': f'way[highway~"^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|living_street|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link)$"]({b});out geom;',
        'axes': f'(way[railway=rail]({b});nwr[aeroway=aerodrome]({b});nwr[natural=water]({b});way[waterway~"^(river|stream)$"]({b}););out geom;',
        'lieux': f'(nwr[amenity~"^(pharmacy|bank|hospital|clinic|marketplace|university|college|police|fire_station|bus_station|townhall|courthouse|post_office)$"]({b});'
                 f'nwr[shop~"^(supermarket|mall)$"]({b});nwr[healthcare]({b});nwr[leisure=stadium]({b});nwr[railway=station]({b});nwr[office=government]({b}););out center tags;',
        'ecoles': f'(nwr[amenity~"^(school|place_of_worship)$"][name]({b});nwr[highway=bus_stop][name]({b}););out center tags;',
    }


def telecharger(v, brut):
    brut.mkdir(parents=True, exist_ok=True)
    for nom, q in requetes(v).items():
        corps = urllib.parse.urlencode({'data': '[out:json][timeout:90];' + q}).encode()
        requete = urllib.request.Request('https://overpass-api.de/api/interpreter', corps, {'User-Agent': 'open-data-research/1.0'})
        for essai in range(4):
            try:
                with urllib.request.urlopen(requete, timeout=120) as r: donnees = json.load(r)
                break
            except (OSError, ValueError):  # serveur saturé
                if essai == 3: raise
                time.sleep(20)
        if not donnees['elements']: sys.exit(f'Réponse vide pour {nom} : réessaie plus tard.')
        (brut / f'{nom}.json').write_text(json.dumps(donnees))
        time.sleep(3)


idt = lambda x: x['type'][0] + str(x['id'])
place = lambda x: (x['lon'], x['lat']) if 'lon' in x else (x['center']['lon'], x['center']['lat'])


def trouver_quartiers(v, elements, lieux, ou):
    """Les noms d'OpenStreetMap, puis les quartiers déduits des lieux qui portent leur nom."""
    nom = v['nom']
    base.NOMS.update(v['noms'])
    nommes = [x for x in elements if x['tags'].get('name')]
    points = [x for x in nommes if x['type'] == 'node' and x['tags'].get('place') in ('suburb', 'quarter', 'neighbourhood', 'village', 'hamlet')]
    contours = [x for x in nommes if x['type'] != 'node' and x['tags'].get('landuse') != 'military']
    # Un ensemble de logements dessiné sous son nom compte aussi, même sans point à lui.
    nus = {idt(x) for x in contours if 'place' not in x['tags']}
    if 'genres' in v:
        for x in contours: x['tags'].setdefault('place', 'neighbourhood')
    quartiers = base.rassembler_quartiers(points, [], contours, ou)
    for q in quartiers:
        if 'genres' in v and q['id'] in nus: q['genre'] = v['genres'].get(q['nom'].replace('’', "'"), 'cite')
    for q in quartiers: q['nom'] = q['nom'].replace('’', "'")
    for affiche, cherche in v['militaires'].items():
        x = next(x for x in nommes if x['tags'].get('landuse') == 'military' and x['tags']['name'] == cherche)
        t = base.contours_de(x)
        quartiers.append({'id': idt(x), 'nom': affiche, 'commune': nom, 'genre': 'quartier', 'p': coeur(t), 'autres': set(), 'trace': t})
    par_cle = {idt(x): x for x in lieux} | {x['tags']['name']: x for x in lieux if x['tags'].get('name')}
    for affiche, appuis in v['deduits'].items():
        if perdus := [a for a in appuis if a not in par_cle]: sys.exit(f'{affiche} : {perdus} a disparu de l’extrait.')
        trouves = [par_cle[a] for a in appuis]
        ps = [place(x) for x in trouves]
        p = tuple(sum(q[i] for q in ps) / len(ps) for i in (0, 1))
        loin = max(dist(p, q) for q in ps)
        if loin > 900: sys.exit(f'{affiche} : ses lieux sont trop éloignés ({loin:.0f} m).')
        quartiers.append({'id': f"q-{cle(affiche).replace(' ', '-')}", 'nom': affiche, 'commune': nom, 'genre': 'quartier', 'p': p, 'autres': set(), 'appuis': [x['tags']['name'] for x in trouves]})
    return quartiers


def main():
    id_ville = next((a for a in sys.argv[1:] if a in VILLES), None)
    if not id_ville: sys.exit(f"Quelle ville ? {', '.join(VILLES)}")
    v, brut = VILLES[id_ville], ICI / 'brut' / id_ville
    if '--telecharger' in sys.argv: telecharger(v, brut)
    lire = lambda n: json.loads((brut / f'{n}.json').read_text())
    lieux = lire('lieux')
    # Les distances et les surfaces se comptent à la latitude de la ville.
    base.M_LON = 111_320 * math.cos(math.radians((v['cadre'][0] + v['cadre'][2]) / 2))
    limites = {x['id']: x for x in lire('limites')['elements']}
    # Des bouts de limite repassés plusieurs fois dessinent de faux anneaux, presque vides.
    trace = [a for a in anneaux(limites[v['commune']], 4) if superficies([a], [])[0] > 0.1]
    assert len(trace) == 1, 'tracé de commune ouvert'
    nom = v['nom']
    ou = lambda p: nom if dedans(p, trace) else None

    quartiers = trouver_quartiers(v, lire('quartiers')['elements'], lieux['elements'] + lire('ecoles')['elements'], ou)

    eau, noms_eau, cours, voies = [], [], [], []
    s, o, n, e = v['cadre']
    for x in lire('axes')['elements']:
        t = x['tags']
        if t.get('natural') == 'water':
            groupe = [simplifier(ligne(x['geometry']), 5)] if x['type'] == 'way' else anneaux(x, 5) + anneaux(x, 5, ('inner',))
            groupe = [p for a in groupe if len(p := rogner(a, (s, o, n, e))) > 3]
            if groupe and ou(groupe[0][0]):
                eau.append(groupe)
                if t.get('name') and not re.search('piscine|station|bassin', t['name'], re.I): noms_eau.append({'nom': t['name'], 'lon': round(coeur(groupe)[0], 5), 'lat': round(coeur(groupe)[1], 5)})
        elif t.get('waterway'):
            l = [p for p in ligne(x['geometry']) if ou(p)]
            if len(l) > 1: cours.append((t['waterway'], t.get('name'), simplifier(l, 12)))
        elif t.get('railway') and x['type'] == 'way': voies.append(('rail', ligne(x['geometry'])))
    for x in lire('rues')['elements']:
        h = x['tags']['highway']
        voies.append(('rapide' if h in ('motorway', 'trunk') else 'principale' if h == 'primary' else 'rue' if h in ('secondary', 'tertiary') else 'petite', ligne(x['geometry'])))
    base.COMMUNES = {nom: v['commune']}
    tr, ou_vite = base.decouper(quartiers, voies, {nom: trace})
    routes, petites = defaultdict(list), []
    for classe in ('rapide', 'principale', 'rue', 'rail', 'petite'):
        for l in filer([t for c, t in tr if c == classe]):
            if any(ou_vite(p) for p in l[::4] + l[-1:]): (petites if classe == 'petite' else routes[classe]).append(serrer(l))

    par_id = {idt(x): x for x in lire('ecoles')['elements'] + lieux['elements']}
    services = []
    for i, (genre, affiche, deux) in v['services'].items():
        if i not in par_id: sys.exit(f'{affiche} a disparu de l’extrait : choisis un autre identifiant.')
        p = place(par_id[i])
        if not ou(p): sys.exit(f'{affiche} est hors de la commune.')
        s_ = {'id': i, 'type': genre, 'nom': affiche, 'commune': nom, 'lon': round(p[0], 5), 'lat': round(p[1], 5), **({'deux': True} if deux else {})}
        numero = re.search(r'du (\d)', affiche) if genre == 'commissariat' else None
        if numero: s_['numero'] = int(numero[1])
        if i in v['jumeaux']: s_['doute'] = round(dist(p, place(par_id[v['jumeaux'][i]])))
        services.append(s_)
    places = []
    for x in lieux['elements']:
        t, p = x['tags'], place(x)
        genre = {'pharmacy': 'pharmacie', 'bank': 'banque', 'supermarket': 'magasin', 'mall': 'magasin'}.get(t.get('amenity') or t.get('shop'))
        affiche = re.sub(r'\s+', ' ', t.get('name') or '').strip()
        if genre and affiche and ou(p) and idt(x) not in v['ecartes'] and not (genre == 'banque' and base.TRANSFERT.search(affiche)):
            places.append({'id': idt(x), 'type': genre, 'nom': affiche, 'commune': nom, 'lon': round(p[0], 5), 'lat': round(p[1], 5)})
    services += base.trier_points(places)

    noms = {q['nom'] for q in quartiers}
    cites = [{'nom': a, 'carte': c} for a, c in v['cites']['noms'].items()]
    if absents := [c['carte'] for c in cites if c['carte'] and c['carte'] not in noms]: sys.exit(f'Absents de la carte : {absents}')
    aero = next(x for x in lire('axes')['elements'] if x['type'] == 'way' and x['id'] == v['aeroport'])
    commun = {'source': 'OpenStreetMap et ses contributeurs', 'licence': 'ODbL 1.0', 'date': lieux['osm3s']['timestamp_osm_base'][:10]}
    total, terre = superficies(trace, eau)
    resultat = {
        **commun, 'id': id_ville, 'nom': nom, 'region': v['region'], 'departement': v['departement'],
        'communes': [{'nom': nom, 'superficie': total, 'terre': terre, 'trace': arrondi(trace[0])}],
        'eau': [[arrondi(a) for a in g] for g in eau],
        'cours': {g: [serrer(l) for c, _, l in cours if c == g] for g in ('river', 'stream')},
        'noms_eau': noms_eau + [{'nom': k, 'lon': round(l[len(l) // 2][0], 5), 'lat': round(l[len(l) // 2][1], 5)} for k in sorted({c for _, c, _ in cours if c}) for l in [max((l for _, c, l in cours if c == k), key=len)]],
        'aeroport': arrondi(simplifier(ligne(aero['geometry']), 10)),
        'routes': {c: routes[c] for c in ('rapide', 'principale', 'rue', 'rail')}, 'parc': [], 'ponts': [],
        'quartiers': [{
            'id': q['id'], 'nom': q['nom'], 'commune': nom, 'genre': q['genre'], 'lon': round(q['p'][0], 5), 'lat': round(q['p'][1], 5),
            **({'autres': sorted(a.replace('’', "'") for a in q['autres'])} if q['autres'] else {}), **({'dans': q['dans']} if 'dans' in q else {}), **({'appuis': q['appuis']} if 'appuis' in q else {}),
            **({'trace': [arrondi(a) for a in q['trace']]} if q.get('trace') else {}), **({'zone': [arrondi(a) for a in q['zone']]} if q.get('zone') else {}),
        } for q in sorted(quartiers, key=lambda q: cle(q['nom']))],
        'reperes': [{'dessin': d, 'nom': a, 'lon': round(place(par_id[i])[0], 5), 'lat': round(place(par_id[i])[1], 5)} for d, a, i in v['reperes']],
        'services': services,
        'cites': {'source': v['cites']['source'], 'noms': cites},
    }
    (SORTIE / 'rues').mkdir(parents=True, exist_ok=True)
    ecrire = lambda f, d: (SORTIE / f).write_text(json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n')
    ecrire(f'{id_ville}.json', resultat)
    ecrire(f'rues/{id_ville}.json', {**commun, 'rues': petites})
    print(commun['date'], {f.name: f.stat().st_size for f in SORTIE.rglob(f'{id_ville}*')}, 'km²', total, terre)
    print(Counter(s['type'] for s in services))
    print('quartiers', len(quartiers), Counter(q['genre'] for q in quartiers), 'contours', sum('trace' in q for q in quartiers), 'zones', sum(bool(q.get('zone')) for q in quartiers), 'cités', len(cites), 'sans place', [c['nom'] for c in cites if not c['carte']])


if __name__ == '__main__':
    main()
