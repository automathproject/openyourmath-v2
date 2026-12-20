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

[Le registre](references.json) relie les 14 questions à des champs de réponse ou à un usage pédagogique. Les repères textuels servent à détecter une question déplacée. Après une reformulation, vérifier la correspondance avant de mettre à jour le repère. Pour manipuler les mêmes exemples avec les formulaires du jeu, ouvrir [l’atelier local](../README.md#atelier-pédagogique-local).

Les trois contrôles suivants se complètent. La justification des hypothèses et des conclusions reste à relire lors de toute modification de fond.

1. **À la main ou au tableur**, avec les formules et les sommes intermédiaires données dans chaque réponse. Pour les compagnies du dossier 1 (2 degrés de liberté), la p-valeur se calcule même à la main : elle vaut $e^{-X^2/2}$.
2. **Par le test** [tests/exercices.test.js](../tests/exercices.test.js), lancé par `npm test`. Il relit les données dans les `.tex`. Il recalcule chaque résultat sans le moteur du jeu : sommes écrites dans le test, lois du khi deux et de Student obtenues par intégration numérique de leur densité, quantiles par dichotomie, puissance exacte par la loi de Student non centrale. Il exige ensuite que ce recalcul, le moteur du jeu et les nombres écrits dans les corrigés concordent. Il contrôle notamment les colonnes du tableau des décisions et des puissances de Dumont, ainsi que les contributions par tranche du radar.
3. **Par le moteur du jeu.** Les données viennent des tirages suivants, au seuil de 5 % :

| Dossier | Graine complète | Activité |
|---|---|---|
| 1 | `scenario/1` | `cases[1]` |
| 2 | `bareme/740678/2` | `cases[2]` pour 20, 30 ou 40 mesures |
| 3, journal A | `scenario/0/3` | `cases[3]` |
| 3, journal B | `scenario/10/3` | `cases[3]` |

Depuis le dossier du jeu, cet exemple rejoue les trois tailles du dossier 2 à partir du [registre](references.json).

```sh
node --input-type=module <<'JS'
import { cases } from "./engine/cases/index.js";
import refs from "./exercices/references.json" with { type: "json" };

const { dossier, seeds, alpha, sizes } = refs.batch;
const activity = cases[dossier];
const data = activity.generate({ seed: seeds[0], alpha });
for (const n of sizes) console.log(n, activity.solve(data, n));
JS
```

Pour les autres dossiers, utiliser `activity.solve(data)`. Le paramètre `alpha` fixe le seuil des énoncés. Sans lui, le seuil est tiré à 5 % ou à 1 % pour les dossiers 1 et 3, et reste à 5 % pour Dumont. Conserver intégralement les graines du tableau. Leur suffixe fait partie du tirage historique.

Les dossiers 1 et 3 sélectionnent certains tirages pour rendre le raisonnement lisible. Leurs exemples ne permettent donc pas d’estimer la fréquence des rejets en population.

## Imprimer une feuille

Les `.tex` ne se compilent pas seuls : ils suivent le format de contenu d’openyourmath. Pour obtenir un PDF, deux possibilités :

- importer le fichier dans l’éditeur [openyourmath.org/create](https://openyourmath.org/create) (« Importer », un `.tex` est chargé sans IA), puis choisir « Compiler le PDF » avec ou sans indications et solutions ;
- une fois l’exercice publié sur le site, l’ajouter à une liste et utiliser l’export LaTeX ou PDF de la liste.

Pour le dossier 2, la question 4 donne les mesures complémentaires. Sur papier, on peut les découper et ne les remettre qu’après le choix de la taille finale.

## Modifier

- **Un dossier.** Modifier le `.tex`, puis lancer `npm test` et le contrôle d’openyourmath, depuis la racine du dépôt : `node scripts/quality/check-exercise-sources.js game/enquete-statistique/exercices`. Si le tirage du jeu change, mettre à jour les données et les valeurs : vérifier les écarts signalés par les tests et relire le raisonnement.
- **Un QCM.** La banque du jeu, [engine/activities/qcm.json](../engine/activities/qcm.json), reste la source. Modifier la banque, puis lancer `node tools/exporter-qcm.js`, qui réécrit `qcm/`. Le test vérifie que l’export est à jour. Les identifiants et titres des questions sont dans [tools/exporter-qcm.js](../tools/exporter-qcm.js).
- **Publier sur openyourmath.org.** Copier les dossiers dans `content/exercises/<source>/` et les qcm dans `content/qcm/<source>/<lot>/` d’exobase, puis suivre la procédure d’ajout d’un exercice. Les 21 identifiants ont été tirés en vérifiant qu’ils ne sont pris ni dans openyourmath ni dans exobase.
