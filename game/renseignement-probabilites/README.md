# Jeu de probabilités (titre à choisir)

Jeu de renseignement et de décision pour le cours de probabilités ALEA des élèves officiers. Des capteurs donnent des mesures bruitées ; le joueur décide selon la précision de son estimation. Il est construit sur le modèle de [L’Enquête de la base](../enquete-statistique/README.md).

**État au 22 décembre 2026.** Prototype jouable en solo : missions 1, « Les balises », 2, « Le barrage », 3, « Le faisceau », 4, « La cible », 5, « L’heure de départ », 7, « Le pont », 8, « Le capteur menteur », 9, « L’appareil de remplacement », et 10, « L’état du matériel ». Les deux autres sont conçues mais pas codées. Le jeu n’est déclaré ni dans `dev.js` ni dans le catalogue : il ne se déploie pas. Le nom du dossier est provisoire.

## Essayer le prototype

Depuis `game/`, lancer `npm run proba`, puis ouvrir <http://127.0.0.1:3230>. Les parties sont enregistrées dans `var/`, hors du dépôt.

| Fichier | Rôle |
|---|---|
| [engine/missions/](engine/missions/index.js) | Un fichier par mission : textes, réponses, erreurs typiques et explications |
| [engine/etapes.js](engine/etapes.js) | Deux types d’étape : choix et nombre |
| [engine/game.js](engine/game.js) | Dossiers, ouverture des étapes une à une, essais, points, vues |
| [public/](public/) | Interface, courbes et styles |
| [exercices/](exercices/) | Énoncés et corrigés TeX de référence, `Tj5w`, `bRg7` et `Hc8n` |

**Ajouter une mission.** Écrire son fichier et son exercice, l’inscrire dans `engine/missions/index.js` et `exercices/references.json`, puis donner sa figure de bilan dans `public/courbe.js`. Ne jamais changer l’identifiant d’une étape : il sert de clé aux parties enregistrées.

Tests : `npm test` depuis `game/`, et `npm run test:browser` depuis ce dossier.

## Conception

| Document | Contenu |
|---|---|
| [Contenu des missions](conception/missions.md) | Onze missions, correspondance avec le cours, étapes, distracteurs et contrôles automatiques. Contient les solutions |
| [Scénario](conception/scenario.md) | Histoire, personnages et déroulé mission par mission. Contient les solutions |
| [Reprise du premier jeu](conception/reprise-premier-jeu.md) | Ce qui se reprend, s’adapte ou s’écrit à neuf |
| [Journal de conception](conception/decisions.md) | Décisions, remarques de vérification, questions ouvertes et prochaine action |
