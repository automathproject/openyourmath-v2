# L’Enquête de la base · Exercices au format openyourmath

**Contient les solutions** · [Fiche pédagogique](../pedagogie/README.md) · [Scénario et barème](../conception/scenario-et-bareme.md)

Ce répertoire est la version à données fixes des énigmes du jeu, rédigée au format des exercices et des qcm d’[openyourmath.org](https://openyourmath.org/). C’est la seule source des énoncés à distribuer et du corrigé raisonné.

| Fichier | Contenu |
|---|---|
| [dossiers/CJgF.tex](dossiers/CJgF.tex) | Dossier 1, les pertes de matériel : khi deux d’indépendance et facteur de confusion |
| [dossiers/jmUz.tex](dossiers/jmUz.tex) | Dossier 2, le lot de Dumont Armement : intervalle et test de Student, risques, puissance |
| [dossiers/ge3D.tex](dossiers/ge3D.tex) | Dossier 3, les alertes radar : khi deux d’adéquation à la loi uniforme |
| [qcm/](qcm/) | Les 18 questions d’examen, une par fichier, au format `content/qcm` (syntaxe exo7qcm) |

Chaque dossier suit le format `\texte`, puis pour chaque question `\question`, `\indication` et `\reponse`. Les indications reprennent les pistes du jeu. Les réponses détaillent tout le raisonnement :

- comment reconnaître la méthode ;
- les hypothèses et les conditions d’application ;
- chaque contribution ou somme intermédiaire ;
- les valeurs critiques aux seuils de 5 % et de 1 % et les p-valeurs ;
- les formules de tableur, en français et en anglais ;
- l’interprétation ;
- une rubrique « Dans le jeu », qui indique ce que le jeu vérifie (tolérances, décision attendue) et ce que garantit le tirage.

## Vérifier les corrigés

Chaque nombre des corrigés se vérifie de trois façons indépendantes.

1. **À la main ou au tableur**, avec les formules et les sommes intermédiaires données dans chaque réponse. Pour les compagnies du dossier 1 (2 degrés de liberté), la p-valeur se calcule même à la main : elle vaut $e^{-X^2/2}$.
2. **Par le test** [tests/exercices.test.js](../tests/exercices.test.js), lancé par `npm test`. Il relit les données dans les `.tex`. Il recalcule chaque résultat sans le moteur du jeu : sommes écrites dans le test, lois du khi deux et de Student obtenues par intégration numérique de leur densité, quantiles par dichotomie, puissance exacte par la loi de Student non centrale. Il exige ensuite que ce recalcul, le moteur du jeu et les nombres écrits dans les corrigés concordent. Il échoue si une donnée, un résultat ou un arrondi s’écarte.
3. **Par le moteur du jeu.** Les données viennent des tirages suivants, au seuil de 5 % :

| Dossier | Tirage | Appel |
|---|---|---|
| 1 | `scenario/1` | `solve(1, generate("scenario/1", 0.05))` |
| 2 | `bareme/740678/2` | `solve(2, generate("bareme/740678/2", 0.05), n)` pour `n` = 20, 30 ou 40 |
| 3, journal A | `scenario/0/3` | `solve(3, generate("scenario/0/3", 0.05))` |
| 3, journal B | `scenario/10/3` | `solve(3, generate("scenario/10/3", 0.05))` |

`generate` et `solve` viennent de [engine/cases/index.js](../engine/cases/index.js). Le second argument de `generate` impose le seuil des énoncés : sans lui, le seuil serait tiré comme dans le jeu, à 5 % ou à 1 %.

Les dossiers 1 et 3 sélectionnent certains tirages pour rendre le raisonnement lisible. Leurs exemples ne permettent donc pas d’estimer la fréquence des rejets en population.

## Imprimer une feuille

Les `.tex` ne se compilent pas seuls : ils suivent le format de contenu d’openyourmath. Pour obtenir un PDF, deux possibilités :

- importer le fichier dans l’éditeur [openyourmath.org/create](https://openyourmath.org/create) (« Importer », un `.tex` est chargé sans IA), puis choisir « Compiler le PDF » avec ou sans indications et solutions ;
- une fois l’exercice publié sur le site, l’ajouter à une liste et utiliser l’export LaTeX ou PDF de la liste.

Pour le dossier 2, la question 4 donne les mesures complémentaires. Sur papier, on peut les découper et ne les remettre qu’après le choix de la taille finale.

## Modifier

- **Un dossier.** Modifier le `.tex`, puis lancer `npm test` et le contrôle d’openyourmath, depuis la racine du dépôt : `node scripts/quality/check-exercise-sources.js game/enquete-statistique/exercices`. Si le tirage du jeu change, mettre à jour les données et les valeurs : le test signale chaque écart.
- **Un QCM.** La banque du jeu, [engine/qcm.json](../engine/qcm.json), reste la source. Modifier la banque, puis lancer `node tools/exporter-qcm.js`, qui réécrit `qcm/`. Le test vérifie que l’export est à jour. Les identifiants et titres des questions sont dans [tools/exporter-qcm.js](../tools/exporter-qcm.js).
- **Publier sur openyourmath.org.** Copier les dossiers dans `content/exercises/<source>/` et les qcm dans `content/qcm/<source>/<lot>/` d’exobase, puis suivre la procédure d’ajout d’un exercice. Les 21 identifiants ont été tirés en vérifiant qu’ils ne sont pris ni dans openyourmath ni dans exobase.
