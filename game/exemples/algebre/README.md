# La balance

Une question d’algèbre pour essayer la [méthode de création](../../docs/methode-creation.md). Cet exemple local utilise les mêmes mécanismes de séance et de reprise que l’enquête. Il reste hors du catalogue et des images de production.

## Faire une partie

Depuis `game/`, avec Node.js 24 ou ultérieur, lancer `npm run exemple` et ouvrir [La balance](http://127.0.0.1:3220/algebre/). Le serveur écoute uniquement sur la machine locale. La base par défaut est `var/sessions.sqlite` dans le dossier de l’exemple. La variable `ALGEBRA_DB` permet de la changer. Le serveur ignore `GAME_DB`.

1. Jouer en solo. Proposer 3, observer le sens du déséquilibre et saisir 4 sans valider.
2. Afficher le code de reprise. Ouvrir un autre profil de navigateur et entrer ce code. La proposition 4 doit être présente. Valider pour obtenir 8 points.
3. Dans l’espace enseignant, créer une séance. Noter le code de séance et, en privé, le code confidentiel. Faire rejoindre deux élèves depuis des onglets distincts, démarrer et clôturer. Reprendre le bilan avec les deux codes.

Par défaut, garder le code avant de quitter. Cocher « Mémoriser » sur un appareil privé pour retrouver l’accès sur l’accueil. « Oublier » supprime cet accès local. Sur ces exemples locaux, utiliser des pseudonymes de test.

## Lire puis adapter

| Décision à modifier | Fichier de départ |
|---|---|
| Objectif et discussion en classe | [Fiche pédagogique](pedagogie/README.md) et [cahier des charges rempli](conception/cahier-des-charges.md) |
| Situation et corrigé de référence | [Source TeX](exercices/dossiers/zBqK.tex) puis [correspondance des données et des champs](exercices/references.json) |
| Fiche, validité d’une réponse et explication | [Activité](engine/equation.js) |
| Tentatives, points, droits et vues | [Scénario](engine/game.js) |
| Dessin et commandes | [Balance SVG](public/balance.js) et [interface](public/ui.js) |
| Préfixe et base | [Serveur](server.js) |

Pour un autre prototype, copier ce répertoire sans `var/` à côté de l’original. Changer les identifiants du jeu et de l’étape, l’UUID du nouvel exercice, le préfixe de stockage navigateur, l’adresse, le port et la variable de base. Mettre à jour les tests et les commandes de lancement. Conserver les identifiants lors des évolutions compatibles d’un jeu déjà distribué.

Le jeu importe [le moteur](../../commun/engine/index.js) et [le serveur](../../commun/engine/server.js) du [socle commun](../../commun/README.md). Aucun dossier statistique, décor 3D ou correcteur de l’enquête n’est chargé. Les données privées restent sur le serveur. Avant une publication indépendante, extraire les modules effectivement partagés dans un emplacement commun et vérifier les deux images.

## Vérifier

Depuis `game/`, exécuter les commandes suivantes. Le dernier test demande Playwright et Chromium installés dans le dépôt.

```sh
node ../scripts/quality/check-exercise-sources.js exemples/algebre/exercices
node --test exemples/algebre/tests/game.test.js
npm run test:exemple
```

[Les tests du moteur](tests/game.test.js) relisent l’équation dans le TeX, vérifient la substitution, le barème et la séparation des rôles. [Le parcours navigateur](tests/browser.js) utilise une base en mémoire et des profils distincts. Il vérifie aussi que le correcteur et le registre restent inaccessibles par HTTP.
