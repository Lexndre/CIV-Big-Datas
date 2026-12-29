# StatsCi

Une plateforme nationale et open source de données publiques sur la Côte d'Ivoire : santé, pharmacies, banques et supermarchés.

L'accueil, les pages des quatre domaines, la page « À propos » (`/a-propos`), la carte du pays (`/carte`), une page par région (`/carte/poro`), les cartes de Bouaké et de Yamoussoukro (`/villes/bouake`, `/villes/yamoussoukro`), la carte d'Abidjan (`/abidjan`), une page par commune (`/abidjan/cocody`), la comparaison de deux lieux (`/comparer`) et le catalogue de toutes les données (`/donnees`) sont en place. L'adresse pour ajouter une donnée affiche encore « Bientôt ».

Version de test en ligne : <https://statsci.vercel.app>

La suite du travail est décrite dans [FEUILLE-DE-ROUTE.md](FEUILLE-DE-ROUTE.md).

## Licences

Copyright © 2026 StatsCi. Le site est gratuit et le restera.

- **Le code, les textes et les dessins sont sous licence GPL, version 3 ou suivante** ([LICENSE](LICENSE)). On peut les copier, les modifier et les vendre. Qui diffuse une version modifiée doit en partager le code sous la même licence. Ils sont fournis sans garantie.
- **Les données rassemblées dans `donnees/` sont sous licence ODbL 1.0** ([donnees/LICENSE](donnees/LICENSE)). On cite « StatsCi », et une base qui en est tirée garde la même licence quand elle est diffusée.
- **Ces licences couvrent notre travail, pas les droits des sources.** Chaque source garde ses propres conditions.
- **Certaines sources de données demandent une autorisation de réutilisation.** Vérifie les conditions de chaque source avant de publier ou de reprendre ses données.
- **Les données des cartes d'Abidjan et des villes viennent d'OpenStreetMap, sous licence ODbL.** Elle impose de citer « © les contributeurs d'OpenStreetMap » et de garder la même licence pour toute base qui en est tirée. Pour bien les distinguer, `donnees/abidjan.json`, `donnees/abidjan-lieux.json`, `donnees/abidjan-points.json` `donnees/abidjan-rues/` et `donnees/villes/` restent des fichiers séparés.
- **Les limites du pays viennent du CNTIG et d'OCHA, sous licence CC BY-IGO** (`limites` dans `donnees/pays.json`). Cite-les si tu les reprends, et dis que nous les avons simplifiées.

## Installation

Il faut Node.js 22 ou plus récent.

```bash
npm install
```

```bash
npm run dev
```

| Commande | Rôle |
|---|---|
| `npm run dev` | Site en développement |
| `npm run build` | Vérification des types, puis site final dans `dist/` |
| `npm run types` | Vérification des types seule |
| `npm test` | Tests de la géométrie, des chiffres et de la fidélité des dessins |
| `npm run test:visuel` | Comparaison avec les captures et tests des interactions |

Avant le premier `npm run test:visuel`, installe le navigateur de test :

```bash
npx playwright install chromium
```

## Structure

| Chemin | Contenu |
|---|---|
| `src/app/` | Routes et cadre commun |
| `src/pages/` | Accueil, page d'un domaine, catalogue et page « Bientôt » |
| `src/domaines/` | Un fichier par domaine : statistiques, petites données, listes, méthode et sources |
| `src/domaines/registre.ts` | La liste des domaines du site |
| `src/domaines/dessins.tsx` | Petits dessins des graphiques |
| `src/carte/` | Carte des quartiers d'Abidjan : projection, gestes, couleurs, dessins, noms et recherche |
| `src/scene/` | Dessins de la rue : géométrie, gbaka, caisses, bâtiments, habitants, véhicules |
| `src/scene/composition.ts` | Position et variante de tout ce qui apparaît dans la rue |
| `src/ui/` | Bloc en relief, graphiques, liste avec recherche, bouton, légende, lien |
| `src/contenu/apropos.ts` | Textes de la page « À propos » : règles, méthode, limites, réutilisation |
| `src/contenu/accueil.ts` | Les textes et chiffres du haut et du bas de l'accueil, avec leur source et leur date |
| `src/contenu/chez-toi.ts` | L'espace « Et toi, dans tout ça ? » : les âges, les cinq situations et le compteur |
| `src/contenu/le-savais-tu.ts` | Les questions du jour : une question, quatre réponses, la bonne, sa source et sa page |
| `src/data/` | Types, chargement et sélecteurs des données |
| `src/config.ts` | Adresses de contribution et du code source |
| `donnees/` | Les données, un fichier par domaine |
| `donnees/abidjan.json` | Limites, quartiers, routes et eau d'Abidjan, écrits par `outils/abidjan.py` |
| `donnees/abidjan-rues/` | Petites rues, un fichier par commune, chargées quand on s'approche |
| `donnees/villes/` | Une carte par grande ville et ses petites rues, écrites par `outils/ville.py` |
| `donnees/pays.json` | Districts, départements et limites du pays, écrits par `outils/pays.py` |
| `donnees/decret-1980.json` | Quartiers que le décret de 1980 donne à chaque commune |
| `donnees/reperes.json` | Population et santé privée : nombres partagés par plusieurs pages |
| `donnees/petites-donnees.json` | Données isolées, sans domaine à elles |
| `reference/`, `generateur/` | Maquette d'origine et code Python qui l'a dessinée |

L'hébergement doit renvoyer `index.html` pour toutes les adresses du site, car les routes sont gérées dans le navigateur. `vercel.json` le fait pour Vercel : il suffit d'importer le dépôt, sans rien changer aux réglages proposés. Chaque envoi sur `main` met ensuite le site à jour.

## Ajouter une donnée, une statistique ou un domaine

Aucune donnée n'est trop petite. Tout ce qui suit apparaît aussi dans le catalogue, avec recherche et téléchargement.

- **Une donnée isolée :** ajoute une ligne à `donnees/petites-donnees.json` avec sa valeur, son texte, sa source, sa date et sa fiabilité. Un thème nouveau crée son propre filtre dans le catalogue.
- **Une petite donnée tirée des listes :** ajoute une entrée à `petites` dans le fichier du domaine. Calcule-la depuis `donnees/` au lieu de l'écrire à la main.
- **Une statistique :** ajoute une entrée à `statistiques`, avec sa forme (`barres`, `camembert`, `histogramme` ou `colonnes`), son interprétation et sa source. Le graphique, son tableau et ses points dans le catalogue suivent.
- **Une page pratique**, sans lieux à compter (numéros utiles, démarches) : écris sa page dans `src/pages/`, puis ajoute une entrée à `PRATIQUES` dans `src/domaines/registre.ts`. Le menu, l'accueil et la recherche suivent.
- **Un numéro utile :** ajoute-le à `donnees/numeros-utiles.json`, avec au moins deux sources, dont une officielle si elle existe. Aucun numéro n'a encore été vérifié par un appel.
- **Une démarche :** ajoute-la à `donnees/demarches.json`. Chaque cas a ses pièces, son prix en francs (`0` : gratuit, `null` : inconnu), son délai, son lieu et ses sources. `vers` relie une pièce au cas qui explique comment l'obtenir. Un nouveau papier demande aussi une couleur dans `src/pages/Demarches/Demarches.tsx`. Aucun prix n'a encore été vérifié au guichet.
- **Un prix officiel :** tout est dans `donnees/prix-officiels.json`. Le carburant et le gaz changent chaque mois : vers le 1er, cherche le nouveau barème de la Direction générale des hydrocarbures, puis change `debut`, `fin`, les montants, les sources et `collecte_le`. Si le prix d'un carburant bouge, ajoute aussi une ligne à l'`historique` des trois carburants (le tableau en montre trois : retire la plus ancienne). Passé la date de `fin`, la page prévient toute seule que les prix ne sont plus à jour. Le SMIG, l'électricité et l'eau ne changent qu'avec un nouveau texte.
- **Les prix du marché :** tout est dans `donnees/prix-marche.json`. Chaque semaine, l'OCPV publie un nouveau bulletin sur <https://www.ocpv-ci.com/> (« Prix à la consommation »). Change `debut`, `fin`, la source, `collecte_le`, puis les prix de chaque ville, écrits `[mini, maxi, moyen]` en francs le kilo. Une case grise du bulletin s'écrit `null`. Écarte de même une faute de frappe évidente, et dis-le dans la méthode de la page. Au-delà de 31 jours, la page prévient que les prix ont pu changer.
- **Les prix des transports :** tout est dans `donnees/transport.json`. Quand un tarif change, remplace le montant, `debut` (date du tarif), la source et `collecte_le`. Un prix vérifié sur place ou au guichet reçoit sa date dans `verifie_le` et passe en fiabilité A. `woro_woro` suit l'arrêté de Cocody : une ligne, son départ, puis le prix à chaque arrêt dans l'ordre publié (`null` : prix non publié). `cars` vient des billets en vente sur Yango Bus : pour chaque ville, un prix par compagnie, `vip` à part, la durée en minutes et le nombre de départs par jour. `cars_bouake` vient de la gare SBTA. Une ville de `cars_estimes` passe dans `cars` dès qu'un vrai billet est trouvé. `pointe`, `taxi` et `moto_taxi` viennent de la presse et de guides : ce sont des estimations. La page, la recherche et « Toutes les données » suivent.
- **Les examens :** tout est dans `donnees/education.json`. Chaque été, ajoute une ligne à `sessions`, sans sauter d'année, avec `null` pour ce qui n'est pas publié. Vérifie que admis ÷ présents redonne le taux : les tests le refont. Certaines brochures du ministère impriment des parts à la place des taux par sexe (BEPC 2014, CEPE 2015) ou échangent filles et garçons (résumé de 2023) : prends le tableau détaillé. `directions` se remplace d'un coup, à la parution de la brochure : ses totaux doivent redonner le pays. `anciennes` (1960 à 2012) vient de la presse.
- **Les écoles :** tout est dans `donnees/ecoles.json`, recopié des brochures « Statistiques scolaires de poche » du ministère. À chaque brochure, ajoute une ligne à `annees` (`annee` est celle de la rentrée, sans trou, `null` si le nombre manque) et corrige les précédentes si la brochure les corrige. Remplace d'un coup `classes`, `regions` et `batiments` : les tests vérifient que les régions et les classes redonnent le pays. `lire` vient des recensements.
- **L'économie :** tout est dans `donnees/economie.json`. `annees` vient de la Banque mondiale (1960 à 2025) : ajoute une ligne par an, sans trou, et change `prevision`. Si la Banque mondiale change l'année de base du PIB par habitant, remplace toute la série et `base`. N'écris `agriculture`, `industrie` et `services` que si leur total dépasse 91 % du PIB. `etat` vient du portail de l'économie ivoirienne : quand une année est finie, remplace ses prévisions et avance `previsions_des`. `budget` se remplace d'un coup, après le vote de décembre. Les mots expliqués sont dans `src/domaines/economie.ts`.
- **Le travail :** tout est dans `donnees/travail.json`. `emploi`, `chomage`, `periodes` et `salaires` viennent du bulletin trimestriel de l'ANStat : à chaque parution, remplace les chiffres de `emploi`, `chomage` et `salaires`, ajoute le trimestre à la fin de `periodes` et vérifie que son dernier chiffre est celui de `emploi` et `chomage`. `metiers` vient de la Banque mondiale : une valeur par an depuis `debut_serie`, sans trou, pour les trois secteurs. `entreprises` est le recensement de 2024 : ses régions et ses secteurs doivent redonner le total. Dans `creations`, une année absente s'affiche « n.d. ». Le SMIG reste dans `donnees/prix-officiels.json`. Les mots expliqués sont dans `src/domaines/travail.ts`.
- **La débrouille :** les quinze métiers sont dans `donnees/metiers.json`. Dans `paroles`, chaque ligne est ce qu'une personne ou une étude a dit : `sorte` vaut `rentre` (les ventes), `reste` (après les dépenses) ou `paie`, `qui` et `ou` disent d'où ça vient, sans nom de personne, même dans l'adresse de la source. La plus parlante se met en premier. `personnes` dit entre combien la somme se partage. `depenses` est ce qui sort (`calcul` explique un total que nous avons fait), `horaires` les heures, `departs` ce qu'il faut acheter une fois, `apprentissages` le temps pour apprendre ; une liste vide s'affiche « n.d. ». La comparaison avec le SMIG prend la première parole qui n'est ni une vente, ni une paie à la pièce, ni notée D. `lancer` contient ce qui vaut pour plusieurs métiers. `activite` reprend un nom de `entreprises.activites` dans `donnees/travail.json`. Le `nom` d'un métier est aussi le choix proposé par le questionnaire : un test vérifie que les deux listes sont les mêmes.
- **L'agriculture :** tout est dans `donnees/agriculture.json`, une entrée par culture. `production.tonnes` a une valeur par an depuis `debut_serie`, sans trou : ajoute la nouvelle récolte à la fin et mets son année dans `production.debut`. Dans `prix.liste`, ajoute une ligne à chaque annonce : une campagne pour le cacao, le café et le coton, une année pour l'anacarde, un mois pour l'hévéa. `suite` est le prix de la petite récolte de cacao, vers avril : remplace son `null` quand l'État l'annonce. Pour l'hévéa, garde les douze derniers mois. Les mots expliqués sont dans `src/domaines/agriculture.ts`.
- **Le commerce extérieur :** tout est dans `donnees/commerce-exterieur.json`, en milliards de francs. `annees` donne le total des ventes et des achats depuis `debut_serie`, sans trou : ajoute l'année à la fin des deux listes, et mets-la dans `annees.debut`. Ajoute la même année à la fin de `montants` pour chaque produit, puis remplace `pays` en entier (39 pays, leurs rangs, `zones` et `voisins`), ainsi que la liste `pays` de chaque produit. Les montants viennent de Comtrade, en dollars : multiplie-les par le prix moyen du dollar de l'année (`dollar` dans `donnees/economie.json`). Garde les produits du plus vendu au moins vendu. Les mots expliqués sont dans `src/domaines/commerce.ts`.
- **La culture, le sport et l'histoire :** tout est dans `donnees/culture.json`, sans aucun nom de personne, sauf dans la musique. Chaque année, ajoute une date à chaque jour de `feries.jours` (les tests refont Pâques, l'Ascension et la Pentecôte), et corrige les fêtes musulmanes dès que la date est annoncée. Après le championnat, ajoute le club à la fin de `championnat.champions`, sans sauter d'année. Après une CAN, ajoute une ligne à `can.editions` : `annee` est celle du tournoi, `finie` celle de la finale. Un match décidé aux tirs au but compte comme un nul. Un nouveau site de l'UNESCO va dans `patrimoine.biens`, une fête dans `fetes.liste`. Les mots expliqués sont dans `src/domaines/culture.ts`.
- **La musique :** toujours dans `donnees/culture.json`. Un artiste ou un groupe va dans `artistes.liste`, avec sa famille et l'adresse de la page qui parle de lui dans `source` ; cette page doit aussi être dans `artistes.sources`. Un nom de scène et des œuvres, rien d'autre : ni naissance, ni famille, ni santé, ni adresse. Chaque année, ajoute le gagnant à la fin de `primud.ors`, remplace `primud.palmares`, et ajoute le total du BURIDA (en milliards) à la fin de `droits.valeurs`. Pour un concert, écris dans `note` qui donne le chiffre. Les auditeurs de Spotify changent chaque mois : remplace toute la liste et la date.
- **La nature et le climat :** tout est dans `donnees/nature.json`. Les séries (`chaleur`, `pluie`, `air`, `co2`, `foret`) ont une valeur par année depuis `debut_serie` : ajoute la nouvelle à la fin, sans sauter d'année. `climat.villes` donne douze mois, de janvier à décembre : pour une ville de plus, reprends les moyennes 2001-2020 de NASA POWER. Un parc ou une réserve va dans `parcs.liste`, avec sa surface en hectares ; toutes les autres surfaces sont en km². Les familles de terres des cent carrés sont dans `sol.couvertures`, leurs couleurs dans `src/pages/Nature/Nature.tsx`. Les mots expliqués sont dans `src/domaines/nature.ts`.
- **Le téléphone et internet :** tout est dans `donnees/telephone.json`. Chaque trimestre, l'ARTCI publie un rapport : mets à jour `operateurs.services` (`nombre` au jour du rapport, `avant` un an plus tôt), `cables` et `usages` (trois mois, tout le pays). Les opérateurs d'un service doivent faire exactement son total, un test le vérifie. Un forfait va dans `forfaits`, chez son opérateur : `go` est en gigaoctets, donc `0.22` pour 220 Mo ; sa durée le range tout seul. Les frais de `transferts` sont en % du montant, `null` quand les sources se contredisent. Les mots expliqués sont dans `src/domaines/telephone.ts`.
- **Le logement, l'eau et l'énergie :** tout est dans `donnees/logement.json`. Les loyers (`loyers.communes`) sont des fourchettes par mois, `[bas, haut]`, lues dans des annonces : garde la fiabilité D tant qu'il n'y a pas de relevé sur place. Un terrain est en francs le mètre carré ; `min` ou `impots` à `null` quand on ne sait pas. Chaque année, CI-ENERGIES et la SODECI publient leurs chiffres : mets à jour `courant` et `robinet` (Abidjan et l'intérieur doivent faire exactement le total du pays, un test le vérifie). `foyers` vient de l'enquête de santé de 2021, à remplacer à la prochaine. Le prix du kilowattheure n'est pas ici : il est lu dans `donnees/prix-officiels.json`. Les mots expliqués sont dans `src/domaines/logement.ts`.
- **La vie publique et les élections :** tout est dans `donnees/vie-publique.json`. Aucun nom de personne, ni dans les données ni dans les titres des sources : seulement le parti, ou « Candidat indépendant ». Après une présidentielle, ajoute une entrée en tête de `presidentielles.votes` (inscrits, votants, % des suffrages exprimés, du plus haut au plus bas). Après des législatives, ajoute une entrée en tête de `assemblee.annees` : les sièges doivent faire exactement `total`, un test le vérifie, et l'hémicycle se redessine seul. Un nouveau grand parti a besoin d'une couleur dans `PARTIS` de `src/domaines/vie-publique.ts`. `prochains` donne des années attendues : remplace-les quand une date officielle sort, et relis `organisation` quand le nouveau code électoral est voté.
- **Vivre avec le SMIG :** `donnees/budget-du-mois.json` garde ce qui est retenu sur la paie, la prime de transport et les quantités mangées par personne et par mois. `par_an` vient de la FAO ; quand il vaut `null`, la quantité est notre exemple. `prix` dit de quel aliment on prend le prix dans `donnees/prix-marche.json`. Le loyer, le bus, le courant, l'eau et le gaz viennent de leurs propres fichiers : un prix changé là-bas change le résultat ici. `duree` garde les heures légales, et `en_2013` les prix de fin 2013 : une ligne de plus se compare seule si son `id` est celui d'un produit du bulletin (ajoute son nom dans `NOMS`). Les calculs sont dans `src/domaines/smig.ts` et `src/domaines/temps.ts`, avec la liste des achats (`choses`).
- **Coût de la vie :** `/cout-de-la-vie` lit `donnees/cout-de-la-vie.json`. `publies` garde les prix lus dans la presse, du plus récent au plus ancien, avec un lieu et une date ; `produit` reprend un `id` de `donnees/fiche.json`. Un prix sans lieu ni date n'y entre pas. Les plats affichés sont ceux de la famille « Manger dehors » de la fiche, et nos propres relevés s'ajoutent seuls. `eau`, `menage` et `couches` gardent les prix des petites dépenses : `prix` est le prix normal, `promo` celui de la promotion, et seul `prix` sert aux calculs. Le téléphone vient de `donnees/telephone.json`. `coupes` et `tresses` gardent un prix par salon, le moins cher, avec la commune et sans le nom du salon ; la page montre le prix du milieu à partir de cinq salons. `couturier`, `reparation` et `plombier` n'ont qu'une source chacun. `ecole`, `etudes`, `chambre`, `retraite` et `retraites` servent aux quatre budgets, calculés dans `src/domaines/vies.ts` avec le loyer, la nourriture et les charges de la page des calculs. Le reste du calcul est dans `src/domaines/cout.ts`.
- **Questionnaires :** `/releves/questions` lit `donnees/questionnaires.json`. Sept questions au plus, toujours avec des choix tout prêts : une case à remplir laisserait passer un nom. L'argent s'écrit avec `francs.bornes`, le début de chaque tranche ; le site écrit les tranches lui-même. Une fois des réponses reçues, ne change plus le texte d'un choix : les anciennes réponses ne correspondraient plus. Des tests vérifient tout cela.
- **Marques :** une source qui commence par « Calcul : » donne la marque « Notre calcul » partout (`src/domaines/marques.ts`, `src/ui/Marque.tsx`). Sur une page, `NotreCalcul` ajoute l'opération en toutes lettres.
- **Nos prix :** mets les fichiers reçus dans `outils/recu/` (hors du dépôt), puis lance `python3 outils/releves.py outils/recu/*.csv`. L'outil vérifie chaque ligne et liste les endroits à relire ; avec `--garder`, il les ajoute à `donnees/nos-releves.json`. Dans ce même fichier, `essai` dit ce qu'on relève en ce moment. `src/domaines/nos-prix.ts` applique les règles de `releves.json` et n'affiche que les prix complets. Un prix étonnant redemandé sur place se note dans `confirmes`, sous la forme `garba/Abobo`.
- **Indice du garba :** `src/domaines/indice.ts` compare le prix du milieu de chaque mois à celui du premier mois de la même commune. Fais chaque tour de relevés dans un seul mois du calendrier : un tour à cheval sur deux mois ne compte pour aucun des deux s'il n'y a pas cinq vendeurs de chaque côté.
- **Mon quartier :** `/quartier` lit `donnees/quartier.json` pour le courant, la pluie, le bruit, les ordures, la lumière et les réseaux. Les temps à pied sont dans `donnees/a-pied.json`, écrit par `python3 outils/a_pied.py` : le programme suit les rues d'OpenStreetMap jusqu'au lieu le plus proche (`--telecharger` reprend les écoles et les arrêts). Après un nouveau calcul, recopie `ecole` et `sante` dans `donnees/stats-communes.json` : un test compare les deux.
- **Carnets de coupures :** `/releves/coupures` garde un carnet dans le téléphone, et mesure internet avec notre propre fichier `public/mesure.bin` (1 Mo, qui ne se compresse pas). Les fichiers reçus se vérifient avec `python3 outils/coupures.py outils/recu/coupures-*.csv`, puis `--garder`. Un carnet reçu deux fois remplace le premier. La règle est `coupures` dans `donnees/releves.json`, et les communes de départ sont `cherchees` dans `donnees/nos-coupures.json`.
- **Pages de communes :** dans `donnees/stats-communes.json`, un indicateur avec `"fictif": true` est un exemple inventé. Pour le remplacer, mets la vraie valeur, `source`, `date`, `"fictif": false` et, s'il le faut, une `limite` : il entre alors tout seul dans la comparaison.
- **Famille et solidarité :** `/famille` lit `donnees/famille.json`. Les parts (tontine, aide, coup dur) viennent de l'enquête Findex de la Banque mondiale, qui paraît tous les trois ans : ajoute l'année à la fin de `tontine.annees`. Un prix s'écrit toujours `[plus bas, plus haut]`, deux fois le même s'il n'y en a qu'un. La rentrée reprend `ecole` dans `donnees/cout-de-la-vie.json`.
- **Se soigner :** `/se-soigner` lit `donnees/se-soigner.json`. Un niveau de soin sans tarif garde `null`, et la page écrit « n.d. ». Les parts de `attente` comptent tous les adultes : la page les rapporte aux personnes allées à l'hôpital (`parmi`).
- **Sécurité et secours :** `/securite` lit `donnees/securite.json`. Un nouveau bilan s'ajoute à la fin de `route.annees`. Aucun endroit précis présenté comme dangereux, et rien sur l'organisation de la police.
- **Grandes villes :** `/grandes-villes` assemble ce que les autres fichiers savent de San-Pédro, Korhogo, Daloa et Man. `donnees/grandes-villes.json` ne garde que les faits propres à chaque ville. Pour en ajouter une, copie une entrée : `nom` doit être celui de `donnees/population.json`, et `id` celui du bulletin des prix et des directions régionales.
- **Le ciment et la paie :** les prix maxima du ciment sont dans `ciment.villes` de `donnees/logement.json`, les taux des cotisations dans `cotisations` de `donnees/travail.json`. Un nouveau tableau officiel se recopie là, et les calculs suivent.
- **Taxis de Cocody :** les prix payés sont dans `donnees/taxis-cocody.json`. `python3 outils/taxis.py --liste` écrit les trajets sans prix (la dernière liste est dans `outils/listes/taxis-cocody.txt`), et `python3 outils/taxis.py fichier.txt --garder` ajoute ceux qui sont remplis.
- **Temps de trajet :** `donnees/temps-de-trajet.json` garde ce que d'autres ont mesuré. Nos trajets sont dans `donnees/nos-trajets.json`, avec les dix trajets cherchés (`cherches`) et les trois moments de la journée (`heures`) et les moyens dont on compte l'attente (`attendre`). Les attentes racontées par la presse sont dans `attentes_vues` : `source` donne la place de l'article dans la liste. Les fichiers de `/releves/trajet` se vérifient avec `python3 outils/trajets.py outils/recu/trajets-*.csv`, puis `--garder` ; l'heure exacte n'est jamais gardée. `src/domaines/trajets.ts` applique la règle `trajets` de `releves.json`.
- **Fiche de relevé :** `/releves/fiche` lit ses produits, ses communes et ses villes dans `donnees/fiche.json`. Pour ajouter un produit : une entrée dans `produits`, avec une description assez précise pour que deux personnes relèvent la même chose. Les communes, les marchés et les villes se refont avec `python3 outils/fiche.py`. Les relevés restent dans le navigateur (`localStorage`), rien n'est envoyé au site. `public/hors-reseau.js` ouvre sans réseau cette page et `/releves/questions`, et aucune autre ; il ne sert qu'en production (`npm run build` puis `npx vite preview`), jamais avec `npm run dev`.
- **Nos relevés :** toutes les règles de `/releves` (nombre de vendeurs, de réponses, durées en mois) sont dans `donnees/releves.json`. Changer un seuil là-bas change la page, les essais et les verdicts. Le calcul est dans `src/domaines/releves.ts` : un relevé à nous doit passer par `juger` et `age` avant d'être affiché.
- **Et dans ta ville ? :** les prix viennent du bulletin de `donnees/prix-marche.json`, donc un nouveau bulletin refait la carte et le classement. Une ville sans prix pour un aliment reste « n.d. » dans le classement, et sa fiche dit ce qui manque. `region` doit garder le nom d'une région de `donnees/population.json` (ou « District de… »), sinon la carte ne la colore pas : un test le vérifie. Le calcul est dans `src/domaines/panier.ts`.
- **Le pays en une journée :** aucun fichier à lui non plus. `uneJournee` dans `src/domaines/jour.ts` prend le dernier chiffre de la population, du logement, du téléphone, de l'agriculture, du commerce et de la nature. Les usages du téléphone couvrent trois mois : si le prochain rapport parle d'un autre trimestre, change `JOURS_DU_TRIMESTRE` et la période écrite dans `appel`.
- **Nos calculs :** le reste de la page `/calculs` n'a aucun fichier à lui. Tout se refait à partir de `donnees/economie.json`, `donnees/travail.json` et du SMIG de `donnees/prix-officiels.json` : mets ces fichiers à jour, la page suit, et les tests de `tests/unitaires/calculs.test.ts` disent quels résultats sont à relire. Les calculs sont dans `src/domaines/calculs.ts`. Un nouveau calcul se termine toujours par `<NotreCalcul>` (`src/pages/NotreCalcul.tsx`) : la marque, l'opération en toutes lettres, puis les sources, avec la note la plus faible des chiffres de départ (`preuveDuCalcul`). Dans le catalogue, sa sorte est « Notre calcul ».
- **La population :** tout est dans `donnees/population.json`, recopié des tableaux définitifs du recensement de 2021. Les villes y sont des sous-préfectures (la ville et ses villages). Les séries `annees` (naissances, espérance de vie) viennent de la Banque mondiale : ajoute une ligne par nouvelle année, sans trou. `villes_seules` s'arrête à 2014, en attendant les chiffres de 2021. `langues` vient d'une enquête auprès de 1 200 personnes, pas du recensement. Les jours de `prenoms` commencent par dimanche. Au prochain recensement, remplace tout d'un coup : les tests vérifient que les âges, les régions et les villes redonnent bien le total du pays. Ne prends pas les âges de la pyramide du portail de l'ANStat, ils sont approchés : le tableau « groupes d'âges quinquennaux » est le bon.
- **Un prix relevé sur place** (attiéké, huile rouge) : `attieke` vaut `null` tant qu'aucun prix n'est relevé. Remplace-le par un bloc de la même forme que `huile_rouge` : dans `releves`, un lieu, une unité, un montant et une date par prix, puis la source et la fiabilité (`A` si tu l'as vu toi-même). N'écris jamais le nom d'un vendeur.
- **Un domaine :** dépose ses données dans `donnees/`, déclare-les dans `src/data/types.ts` et `src/data/chargement.ts`, écris `src/domaines/<nom>.tsx` sur le modèle des autres, puis ajoute une entrée à `src/domaines/registre.ts`, avec sa famille, et retire-le de la liste `aVenir`. Le menu, la page et le catalogue suivent. Son `nombre` de lieux s'ajoute à la caisse de sa famille sur le gbaka. Les six caisses sont dessinées dans `src/scene/Caisse.tsx` et placées dans `src/scene/Pile.tsx`.

## Mettre à jour la carte du pays

Télécharge le fichier `civ_admin_boundaries.geojson.zip` (6 Mo) sur [HDX](https://data.humdata.org/dataset/cod-ab-civ), puis :

```bash
python3 outils/pays.py chemin/vers/civ_admin_boundaries.geojson.zip
```

- **Un nouveau département** absent du fichier s'ajoute dans `NOUVEAUX`, avec ses sous-préfectures. Le script s'arrête si une sous-préfecture du recensement n'est pas sur la carte.
- **Un changement de district** se fait dans `DISTRICTS`. Les régions et leurs habitants restent dans `donnees/population.json`.
- **Une mesure de plus** pour les couleurs : une entrée dans `MESURES_PAYS` (`src/carte/pays.ts`).

Relance ensuite `npm test` : il vérifie que les contours se ferment, que leur surface est juste et que chaque niveau redonne le pays entier.

## Mettre à jour la carte d'Abidjan

Il faut Python 3 et une connexion. La commande télécharge un nouvel extrait d'OpenStreetMap (environ 33 Mo), le nettoie et réécrit `donnees/abidjan.json` :

```bash
python3 outils/abidjan.py --telecharger
```

Relance ensuite `npm test` : il vérifie que les communes ne se chevauchent pas et que chaque quartier est dans la bonne commune.

- **Un quartier a une seule commune.** Elle se déduit de sa position, puis `donnees/decret-1980.json` la recoupe avec le décret n° 80-1184. La page affiche les désaccords au lieu de trancher.
- **Trois précisions.** Un contour relevé sur OpenStreetMap, une zone approximative faite des pâtés de maisons proches d'un point (800 m au plus, `outils/ilots.py`), ou un simple point.
- **Un quartier manquant, mal placé ou sans contour** se corrige directement sur [OpenStreetMap](https://www.openstreetmap.org/), puis arrive avec la mise à jour suivante.
- **Police et secours.** Les commissariats, gendarmeries et casernes sont dans `services`, avec des noms remis en forme (`NOMS_SERVICES`). Un commissariat saisi deux fois à plus de 150 m est marqué `doute`.
- **Santé.** Les grands hôpitaux sont choisis à la main (`HOPITAUX`), le reste est trié d'après son nom. Les notes sur leur état (`NOTES_SANTE`) ont chacune leur source.
- **Marchés et gares.** Les plus grands (`GRANDS_MARCHES`, `GRANDES_GARES`) sont choisis à la main et ont un dessin, les autres sont des points. Les noms remis en forme sont dans `NOMS_LIEUX`.
- **Mairies et universités.** Les mairies (`MAIRIES`) et les établissements publics (`UNIVERSITES`) sont choisis à la main. Le script s'arrête si une mairie disparaît de l'extrait.
- **Points au choix.** `donnees/abidjan-points.json` contient les pharmacies, banques et supermarchés, chargés seulement à la demande. `outils/abidjan.py` uniformise les noms d'enseignes et écarte les noms vagues, les assureurs et les transferts d'argent. Le classement repose sur les noms : rien n'est vérifié sur place.
- **Valeurs d'exemple.** `donnees/stats-communes.json` réserve la place des futures statistiques par commune. À la demande du porteur du projet, ses valeurs sont **inventées** en attendant les vraies : c'est la seule exception à la règle « aucun chiffre inventé ». Tant que `fictif` vaut `true`, le site écrit « Exemple » à côté, et le chiffre n'entre ni dans le catalogue ni dans les téléchargements. Pour mettre une vraie statistique : remplace `valeurs`, remplis `source` et `date`, passe `fictif` à `false`. La mention disparaît seule. **À remplacer ou à retirer avant la mise en ligne.**
- **Recherche.** `src/recherche/moteur.ts` fouille les sujets, les communes, les quartiers, les lieux, le catalogue et les listes. Un nouveau sujet y entre tout seul ; ses synonymes sont dans `mots`, à `src/domaines/registre.ts`. Les données se chargent à l'ouverture de la recherche (environ 320 Ko compressés, dont 264 pour la carte d'Abidjan).
- **Fiches des régions.** `src/domaines/regions.ts` rassemble les chiffres des 33 régions et districts autonomes ; `src/pages/Pays/Region.tsx` les affiche. Pour ajouter un chiffre, ajoute une entrée dans `mesurer` : le rang, le graphique et le « n.d. » se font tout seuls. Une ville est rattachée à sa région par sa sous-préfecture ; si son nom s'écrit autrement au recensement, ajoute-la à `AUTREMENT`.
- **Pages des communes.** `src/carte/commune.ts` rassemble les chiffres, les comparaisons et les listes d'une commune ; `src/pages/Abidjan/Commune.tsx` les affiche. Les 13 pages viennent du même modèle. Le panneau à côté de la carte (`Panneau.tsx`) ouvre une famille de lieux et montre ses points. Les chiffres de pharmacies y viennent du registre officiel, et les listes de lieux d'OpenStreetMap : les deux peuvent différer.
- **Teintes au choix.** `src/carte/teintes.ts` décrit la population et la densité : cinq tranches, une seule teinte. Pour colorier selon une nouvelle mesure, ajoute une ligne à `MESURES`. La densité divise les habitants (recensement 2021) par la surface de terre mesurée sur OpenStreetMap, sans la lagune.
- **Grandes villes.** `python3 outils/ville.py bouake --telecharger` télécharge un extrait d'OpenStreetMap (3 à 8 Mo selon la ville) et réécrit `donnees/villes/bouake.json`. Pour une ville de plus : une entrée dans `VILLES` de cet outil (commune, cadre, noms remis en forme, lieux choisis un à un ; avec `genres`, les ensembles de logements dessinés sans point à eux entrent aussi), puis une dans `VILLES` de `src/domaines/registre.ts`. La page, la recherche, le catalogue et les liens suivent. Elle partage la carte, le panneau et les fiches des communes d'Abidjan (`src/pages/Abidjan/Plan.tsx`) ; ce qui change d'une carte à l'autre est dans `src/carte/decor.ts` et `src/carte/ville.ts`.
- **Deux lieux côte à côte.** `src/domaines/comparer.ts` reprend les chiffres des fiches : `mesurer` dans `regions.ts` et `villes.ts`, `mesuresDesCommunes` dans `src/carte/commune.ts`. Un chiffre ajouté là apparaît tout seul dans la comparaison. Avec `compte: true`, la page dit aussi « 1 pour tant d'habitants ».
- **Quartiers placés par leurs lieux.** Quand OpenStreetMap ne nomme pas un quartier, `deduits` le place au milieu d'au moins deux lieux qui portent son nom, à 900 m au plus. Sa fiche le dit et cite ces lieux. Avec un seul lieu, il reste dans « à placer ».
- **Lieux mis de côté.** `donnees/abidjan-lieux.json` garde la liste brute, avant ce tri. Le site ne s'en sert pas.

## Contribuer

- **Un chiffre :** modifie `donnees/`, puis `src/contenu/accueil.ts` avec la source et la date. Les chiffres de l'espace « Et toi, dans tout ça ? » sont dans `src/contenu/chez-toi.ts`. `npm test` vérifie que tout concorde. Une donnée absente s'écrit « n.d. » : on n'invente aucun chiffre.
- **Un dessin :** pars des composants de `src/scene/`. Les tests comparent la page à `reference/` : ne remplace pas la référence sans accord.
- **Une fiche :** indique toujours la source, la date de collecte, la date de vérification et le niveau de fiabilité (A terrain, B deux sources, C une source, D ancien ou douteux).
- **Vie privée :** aucun nom de personne (sauf les artistes et groupes de la partie musique, sous leur nom de scène), aucune donnée personnelle, aucun traceur, aucun outil de mesure d'audience.
