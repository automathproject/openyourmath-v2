# Créer un jeu OpenYourMath

Commencer par remplir le [cahier des charges](cahier-des-charges-modele.md) pour **une seule situation**. L’objectif du premier essai est de faire jouer quelqu’un, de le laisser interrompre sa partie et de pouvoir justifier chaque point obtenu. Le [guide technique](../README.md) détaille les composants, les [contrats](architecture.md) précisent les données à échanger.

Pour suivre un exemple complet, ouvrir [La balance](../exemples/algebre/README.md) et son [cahier des charges rempli](../exemples/algebre/conception/cahier-des-charges.md). Essayer de changer le coût d’une erreur dans le scénario. La correction mathématique et le dessin doivent rester identiques. Actualiser le texte du barème et les résultats attendus dans les tests.

## 1. Décider de l’apprentissage visé

Écrire une phrase observable. Par exemple, « l’élève isole une inconnue et vérifie sa solution par substitution ». Indiquer les prérequis, les outils permis, la durée et les erreurs que l’enseignant doit pouvoir repérer.

**Livrable** — Une fiche courte dans `pedagogie/README.md`. Une autre personne doit pouvoir expliquer quelle production de l’élève prouve la compétence.

## 2. Décrire ce que le joueur fait

Décrire une boucle complète avec un verbe, une information disponible, une décision et sa conséquence. Faire l’essai sur papier. Pour une balance, le joueur propose la masse d’une boîte. L’instrument indique le sens du déséquilibre. Le joueur peut réviser sa proposition en utilisant ce retour. Définir les règles de réussite, les aides et la fin. Distinguer une tentative fausse d’une saisie irrecevable.

**Livrable** — Dans `conception/`, décrire un succès, une erreur suivie d’une correction et une interruption. Si la meilleure stratégie consiste à deviner, revoir les informations et le coût des erreurs.

## 3. Établir la référence mathématique

Écrire l’exercice autonome et le corrigé raisonné dans `exercices/dossiers/<uuid>.tex`. Relier cet identifiant aux champs attendus dans `exercices/references.json`. En présence de variantes, fixer une graine pour chaque cas intéressant. Documenter les sources générées, notamment les QCM. Le [guide des exercices](../README.md#trame-dun-exercice) détaille le format.

**Livrable** — Un corrigé vérifiable sans lancer le jeu. Une relecture indépendante doit retrouver les valeurs, le raisonnement et ses limites.

## 4. Construire et tester l’activité

Implémenter `generate`, `describe` et `evaluate`. L’activité produit des critères mathématiques. Le scénario les convertit en progression et en points. Tester la solution, une erreur, une saisie invalide et, si nécessaire, les frontières d’arrondi. Comparer les résultats au TeX par un calcul indépendant. Vérifier qu’aucune réponse cachée ne figure dans la fiche publique.

**Travail en parallèle** — Dès que les noms des champs, les unités et un exemple de fiche sont convenus, l’équipe pédagogique peut travailler sur le correcteur pendant que l’équipe jeu utilise la fiche et des verdicts simulés. Les phases 2 et 3 peuvent aussi avancer ensemble.

## 5. Rendre une question jouable

Créer le scénario et ses vues par rôle. Utiliser un formulaire HTML et le mode solo. Définir un identifiant d’étape stable, par exemple `equation-01`. Saisir une mauvaise réponse, corriger, vérifier le score et empêcher une seconde attribution. Faire une première partie avec le vrai correcteur avant d’enrichir le décor.

**Livrable** — Une partie jouable de l’accueil jusqu’au bilan. La réponse attendue et les points viennent du serveur. L’activité reste testable indépendamment de celui-ci.

## 6. Choisir la représentation

Faire découler les interactions du geste mathématique. Une balance peut se représenter en SVG. Une exploration peut justifier une scène 3D. Prévoir un parcours clavier, un retour textuel et, si nécessaire, une solution sans WebGL. Utiliser les mêmes actions dans toutes les représentations. Le [guide des scènes](../README.md#créer-une-scène-interactive) décrit le chargement, la sélection et la libération des ressources.

**Livrable** — Un même état de départ et les mêmes commandes aboutissent aux mêmes résultats avec et sans la représentation enrichie.

## 7. Organiser la reprise et la classe

Brancher la persistance, les brouillons, la bibliothèque locale et les codes personnels. Essayer la reprise depuis un autre profil. En classe, préciser ce que l’enseignant ouvre, observe et clôture. Choisir le chronomètre adapté. Un devoir poursuivi à domicile peut être classé sans départage au temps.

**Livrable** — Une séance à deux élèves, avec reprise en cours et relecture après clôture. Comparer les vues et vérifier les droits sur le serveur, y compris lors d’un appel direct à l’API.

## 8. Qualifier la version

Passer la [liste de validation](checklist-validation.md), noter les limites et archiver les résultats de comparaison. Pour un jeu destiné à être publié, suivre [l’intégration au catalogue](../README.md#ajouter-un-jeu). Les prototypes de développement restent locaux.

**Critère de sortie** — Une autre personne peut lancer le jeu, vérifier les exercices et reprendre une sauvegarde sans consigne orale. La publication fait l’objet d’une décision distincte.
