# Jeux OpenYourMath

[Catalogue des jeux](https://jeu.openyourmath.org/) · [Fiche pédagogique de L’Enquête de la base](enquete-statistique/pedagogie/README.md)

## Trouver une ressource

| Jeu | Pour les élèves | Pour préparer le cours | Pour faire évoluer le jeu |
|---|---|---|---|
| L’Enquête de la base | [Trois exercices au format openyourmath](enquete-statistique/exercices/README.md#imprimer-une-feuille), à imprimer sans solutions | [Corrigés raisonnés et vérifiés](enquete-statistique/exercices/README.md) | [Scénario, points et QCM](enquete-statistique/conception/scenario-et-bareme.md) · [Exploitation technique](enquete-statistique/README.md) · [Historique des versions](enquete-statistique/CHANGELOG.md) |

## Organisation du domaine

[jeu.openyourmath.org](https://jeu.openyourmath.org/) réunit plusieurs services indépendants derrière le Caddy d’openyourmath.org. Chaque jeu tourne dans son propre conteneur et occupe un préfixe. Tout le reste du domaine revient au catalogue.

| Adresse | Service | Source |
|---|---|---|
| `/` et tout chemin non attribué | `jeu-catalogue:3300`, pages statiques | [catalogue/](catalogue/) |
| `/enquete-statistique/` (et l’ancien `/enquete/`, redirigé) | `enquete-base:3200`, Node et SQLite | [enquete-statistique/](enquete-statistique/) |

Le routage est décrit dans le bloc jeu.openyourmath.org du [Caddyfile racine](../Caddyfile). Le fichier [dev.js](dev.js) le reproduit en local.

```sh
npm test    # catalogue et jeux
npm start   # catalogue et jeux sur http://127.0.0.1:3000/
```

Node 24 ou plus suffit, sans installation de paquets. Les tests de ce dossier ne font pas partie de `pnpm test` à la racine du dépôt. Les lancer avant chaque livraison d’un jeu ou du catalogue.

### Ajouter un jeu

1. Créer `game/<prefixe>/` avec un `server.js` qui sert ses pages sous `/<prefixe>/` avec des adresses relatives, et son API sous ce même préfixe. Le préfixe est en minuscules, sans accent. Le jeu ne doit pas utiliser la racine du domaine, réservée au catalogue. Préfixer aussi ses clés de stockage du navigateur.
2. Lui donner son conteneur, son utilisateur système, son volume éventuel et ses limites de ressources, sur le modèle de [enquete-statistique/deploy](enquete-statistique/deploy/).
3. Ajouter ses documents `pedagogie/` (voir [Documents pédagogiques d’un jeu](#documents-pédagogiques-dun-jeu)).
4. Déclarer le préfixe dans `games` de [dev.js](dev.js), puis ajouter une fiche dans [catalogue/site/index.html](catalogue/site/index.html), avec son illustration copiée dans `catalogue/site/`. Placer son volet `<details class="prerequis">` après le lien du jeu, dans le même article, pour qu’il se déplie sans lancer la partie. Y décrire les prérequis sans révéler les méthodes que le jeu fait découvrir. Mettre à jour la liste attendue dans [le test du catalogue](catalogue/tests/catalogue.test.js), qui vérifie que chaque fiche mène à un jeu doté d’un serveur et d’une fiche pédagogique.
5. Ajouter au bloc jeu.openyourmath.org du Caddyfile racine un `handle` pour le préfixe, avant le `handle` final du catalogue.

Ne rien mettre en commun entre les jeux avant d’en avoir besoin à deux. Les jeux couvriront d’autres domaines que la statistique. Chaque jeu sépare donc trois couches, sur le modèle de l’enquête :

- **les mathématiques**, rangées par domaine dans `engine/maths/<domaine>/` (`statistique`, puis par exemple `probabilites`, `algebre`, `analyse`, `geometrie`, `arithmetique`). On y met les lois, les calculs et le vocabulaire du domaine utile pour reconnaître une réponse rédigée. Ce code ne connaît pas le jeu ;
- **le contenu de chaque situation** (`engine/cases/`) : paramètres, dont les seuils et tolérances propres à l’exercice, tirage, corrigé, champs de la fiche avec leur type de réponse, méthode attendue et aides. C’est là que se rencontrent les mathématiques et l’habillage ;
- **la mécanique de jeu**, qui ne suppose aucun domaine : séances, barème, grades, examens, reconnaissance d’une méthode (`method.js`), types de réponses (`answers.js`) et tirage à graine (`random.js`). Un nouveau domaine ajoute ses types de réponses dans `answers.js` (fraction exacte, expression, intervalle…) au lieu de modifier le barème.

Le premier candidat au partage est `enquete-statistique/engine/maths/statistique/`, qui deviendra `game/maths/statistique/` dès qu’un deuxième jeu en aura besoin. Les images Docker seront alors construites depuis `game/`. La mécanique de jeu, l’accès enseignant et le stockage viendront ensuite.

### Déployer le catalogue

Le catalogue est servi par une image Caddy en lecture seule (UID 11221, 64 Mio, un quart de processeur), sans volume. Les commandes partent de `catalogue/`.

```sh
docker build -f deploy/Dockerfile -t jeu-catalogue:2026.12.18-1 .
docker run --rm -p 127.0.0.1:3300:3300 --read-only --tmpfs /tmp --cap-drop ALL --security-opt no-new-privileges jeu-catalogue:2026.12.18-1
docker save jeu-catalogue:2026.12.18-1 -o catalogue.tar
```

Sur le VPS, dans `~/jeu-catalogue` contenant `deploy/compose.yaml` et `deploy/release.sh`, charger l’image puis lancer `./deploy/release.sh 2026.12.18-1`. `./deploy/release.sh rollback` remet l’image précédente. Une modification du catalogue n’exige ni redémarrage des jeux ni rechargement de Caddy.

## Documents pédagogiques d’un jeu

Créer dans le dossier du jeu un répertoire `pedagogie/` pour la fiche et un répertoire `exercices/` pour les énigmes. Ces documents se lisent indépendamment de l’interface. Pour une classe, imprimer les exercices sans solutions. Un dépôt consultable par les élèves ne garantit pas la confidentialité du corrigé.

| Fichier | Question à laquelle il répond | Contenu à maintenir |
|---|---|---|
| `pedagogie/README.md` | Le jeu convient-il à ma classe ? | Situation, prérequis, objectifs distincts des prérequis, matériel, modalités, déroulement, barème synthétique et liens. |
| `exercices/dossiers/<uuid>.tex` | Que demande-t-on à l’élève, et qu’est-ce qui justifie la réponse ? | Une énigme par fichier, au format des exercices d’openyourmath. `\texte` porte la consigne autonome, les données avec unités et les hypothèses de modélisation. Chaque question a son `\indication` et son `\reponse`. La réponse donne tout le raisonnement : reconnaissance de la méthode, conditions de validité, calculs intermédiaires, application numérique, décision en contexte, limites, erreurs fréquentes et ce que vérifie le jeu. Préserver les choix de méthode qui font partie du jeu. |
| `exercices/qcm/<uuid>.tex` | Quelles questions de révision ? | Les QCM au format `content/qcm` d’openyourmath, exportés depuis la banque du jeu. |
| `tests/exercices.test.js` | Le corrigé est-il juste ? | Un test qui relit les données des `.tex`, recalcule chaque résultat sans le moteur du jeu, et exige l’accord entre ce recalcul, le moteur et les nombres écrits dans les corrigés. |

Le format openyourmath permet de publier les énigmes sur le site, de les ajouter à une liste et de les imprimer avec ou sans solutions. Tirer les identifiants dans l’espace commun aux exercices et aux qcm d’openyourmath et d’exobase. Garder les dialogues, variantes, QCM et règles de points détaillées dans le répertoire `conception/` du jeu, relié à cette fiche. Pour l’enquête, il contient le cahier des charges, le scénario et barème, et la banque de QCM d’origine. Réserver le `README.md` à la racine du jeu à l’installation, aux tests et au déploiement.

## Trame d’un exercice

| Dans l’énoncé | Dans le corrigé |
|---|---|
| **Mission et question.** Quelle décision faut-il prendre ? | **Modèle.** Que représentent les variables et sous quelles conditions le raisonnement s’applique-t-il ? |
| **Données.** Quelles informations sont disponibles à cette étape ? | **Calcul.** Quelle méthode convient, comment l’appliquer et quels résultats obtient-on ? |
| **Justification.** Que doit contenir la réponse finale ? | **Interprétation.** Que peut-on affirmer, que reste-t-il à vérifier et quelle confusion faut-il éviter ? |

Lorsque les données sont générées, retenir un exemple reproductible pour chaque issue intéressante. Conserver les identifiants de tirage dans la documentation enseignante. Après une évolution, le test des exercices rejoue ces exemples et recalcule les résultats ; vérifier aussi les liens entre fiche, exercices et barème.
