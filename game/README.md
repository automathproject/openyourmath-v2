# Jeux OpenYourMath

[Catalogue des jeux](https://jeu.openyourmath.org/) · [Fiche pédagogique de L’Enquête de la base](enquete/pedagogie/README.md)

## Trouver une ressource

| Jeu | Pour les élèves | Pour préparer le cours | Pour faire évoluer le jeu |
|---|---|---|---|
| L’Enquête de la base | [Trois exercices sans solutions](enquete/pedagogie/enonces.md) | [Corrigés mathématiques](enquete/pedagogie/corriges.md) | [Scénario, points et QCM](scenario-et-bareme.md) · [Exploitation technique](enquete/README.md) |

## Organiser un nouveau jeu

Créer un répertoire `pedagogie/` dans le dossier du jeu. Les trois documents suivants se lisent indépendamment de l’interface. Pour une classe, distribuer uniquement le fichier des énoncés. Un dépôt consultable par les élèves ne garantit pas la confidentialité du corrigé.

| Fichier | Question à laquelle il répond | Contenu à maintenir |
|---|---|---|
| `pedagogie/README.md` | Le jeu convient-il à ma classe ? | Situation, prérequis, objectifs distincts des prérequis, matériel, modalités, déroulement, barème synthétique et liens. |
| `pedagogie/enonces.md` | Que demande-t-on à l’élève ? | Consigne autonome, données avec unités, hypothèses de modélisation, questions numérotées et rendu attendu. Préserver les choix de méthode qui font partie du jeu. |
| `pedagogie/corriges.md` | Qu’est-ce qui justifie la réponse ? | Même numérotation, raisonnement, formules, conditions de validité, application numérique, décision en contexte, limites et erreurs fréquentes. |

Pour un jeu long, on peut scinder les deux recueils en fichiers par mission et conserver leur sommaire dans la fiche pédagogique. Garder les dialogues, variantes, QCM et règles de points détaillées dans un document de conception relié à cette fiche. Réserver le `README.md` à la racine du jeu à l’installation, aux tests et au déploiement.

## Trame d’un exercice

| Dans l’énoncé | Dans le corrigé |
|---|---|
| **Mission et question.** Quelle décision faut-il prendre ? | **Modèle.** Que représentent les variables et sous quelles conditions le raisonnement s’applique-t-il ? |
| **Données.** Quelles informations sont disponibles à cette étape ? | **Calcul.** Quelle méthode convient, comment l’appliquer et quels résultats obtient-on ? |
| **Justification.** Que doit contenir la réponse finale ? | **Interprétation.** Que peut-on affirmer, que reste-t-il à vérifier et quelle confusion faut-il éviter ? |

Lorsque les données sont générées, retenir un exemple reproductible pour chaque issue intéressante. Conserver les identifiants de tirage dans la documentation enseignante. Après une évolution, rejouer ces exemples, recalculer les résultats et vérifier les liens entre fiche, énoncés, corrigés et barème.
