# L’Enquête de la base · Fiche pédagogique

[Catalogue pédagogique](../../README.md) · [Exercices et corrigés](../exercices/README.md) · [Ouvrir le jeu](https://jeu.openyourmath.org/enquete-statistique/)

**Statistique inférentielle · Solo ou classe · 3 dossiers · 15 questions de révision**

La colonelle attend trois décisions. Une compagnie peut-elle être mise en cause ? Faut-il refuser une livraison ? Un pic d’alertes mérite-t-il une enquête ? Chaque élève choisit sa méthode, fait ses calculs et défend son verdict.

## Avant de jouer

| Domaine à maîtriser | Repère pour l’enseignant |
|---|---|
| Tests statistiques | L’élève sait formuler deux hypothèses, choisir un test, vérifier ses conditions et interpréter une valeur critique ou une p-valeur. |
| Théorie des estimateurs | L’élève distingue paramètre, estimateur et estimation. Il sait expliquer le rôle du biais et de la variance. |
| Intervalles de confiance | L’élève sait construire un intervalle, interpréter sa couverture et discuter l’effet de la taille de l’échantillon sur sa précision. |

Dans le jeu, les dossiers 1 et 3 tirent pour chaque élève un seuil de risque de 5 % ou 1 %, indiqué dans la consigne. Le dossier 2 reste à 5 %. L’élève doit donc lire le seuil au lieu de supposer 5 % par réflexe, sans que cela change son espérance de points. Les exercices sur papier restent au seuil de 5 %. Prévoir un tableur ou une calculatrice disposant des quantiles et probabilités de lois usuelles. En ligne, les données se copient dans un tableur. Le lexique et les pistes restent consultables pendant l’enquête. Le lexique donne aussi les fonctions de LibreOffice Calc et d’Excel en français (moyenne, écart-type corrigé, valeur critique et p-valeur du khi deux, quantile et p-valeur de Student). Un élève bloqué sur le choix du test peut, après trois essais, demander la réponse contre 10 points ; le tableau de bord indique « révélée ».

## Choisir une activité

| Dossier | Objectif de la mise en situation | Documents | Enquête + examen |
|---|---|---|---:|
| 1 · Pertes de matériel | Distinguer une association d’une cause et proposer une comparaison à conditions égales. | [Exercice et corrigé](../exercices/dossiers/CJgF.tex) · [Scénario](../conception/scenario-et-bareme.md#dossier-1) | 80 + 25 |
| 2 · Dumont Armement | Distinguer estimation et décision, puis discuter le coût de l’information et les risques d’erreur. | [Exercice et corrigé](../exercices/dossiers/jmUz.tex) · [Scénario](../conception/scenario-et-bareme.md#dossier-2) | 98 + 25 |
| 3 · Alertes radar | Évaluer une répartition dans son ensemble avant d’interpréter un pic local. | [Exercice et corrigé](../exercices/dossiers/ge3D.tex) · [Scénario](../conception/scenario-et-bareme.md#dossier-3) | 80 + 25 |

Avec le barème par défaut, le maximum est de **333 points** dont 75 pour les examens. Il suppose de conserver les 8 points de réserve du dossier 2 et de prendre la bonne décision sur le lot. Avec 30 ou 40 mesures, le plafond passe à 329 ou 325. Une seule reprise numérique est possible par dossier, pour 5 points. Les décisions initiales restent figées.

## Deux façons de conduire la séance

- **Dans le jeu.** En solo, les dossiers s’ouvrent successivement. En classe, l’enseignant pilote leur ouverture. Chaque élève reçoit ses propres données. En correction collective, demander d’abord les hypothèses, la méthode et la règle de décision avant de comparer les valeurs obtenues.
- **Sur papier ou au tableur.** Les trois exercices utilisent les tirages fixes du [document de conception](../conception/scenario-et-bareme.md). Les [exercices](../exercices/README.md) sont au format d’openyourmath : les [imprimer sans solutions](../exercices/README.md#imprimer-une-feuille). Pour le dossier 2, garder les deux lots de mesures complémentaires, donnés à la question 4, jusqu’au choix de la taille finale. Le dossier 3 juxtapose deux parties possibles afin de comparer les verdicts.

**Pour poursuivre à la maison**, laisser la séance ouverte et les dossiers concernés accessibles. Avant de commencer, choisir « Sans chronomètre » pour que la durée de l’interruption ne départage pas les élèves. Avant de quitter la salle, chacun conserve son [code personnel de reprise](../README.md#reprendre-une-partie-sans-compte) puis déconnecte le poste. Le code de classe seul ne permet pas de retrouver sa partie.

**Pour le bilan**, demander à chacun d’écrire une phrase sur ce que les données autorisent à conclure et une autre sur ce qu’elles laissent indéterminé. Distinguer la validité du raisonnement de la réussite du pari sur la qualité du lot.

## Références de conception

- [Scénario, indices, barèmes et grades](../conception/scenario-et-bareme.md#vue-ensemble) et [banque des 18 QCM corrigés](../conception/scenario-et-bareme.md#examens), aussi [exportée au format openyourmath](../exercices/qcm/). Chaque partie en retient cinq par dossier.
- [Génération et calculs](../engine/activities/), un module par dossier, [attribution des points](../engine/scenario/rules.js) et [règles de l’examen](../engine/exam.js).
- [Installation et exploitation](../README.md). Les documents pédagogiques décrivent la version du 18 décembre 2026. Leur modification ne change pas le jeu en ligne.
