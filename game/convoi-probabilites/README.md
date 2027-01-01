# Le convoi

Jeu de renseignement et de décision pour le cours de probabilités ALEA des élèves officiers. Des capteurs donnent des mesures bruitées ; le joueur décide selon la précision de son estimation. Il est construit sur le modèle de [L’Enquête de la base](../enquete-statistique/README.md).

[Ouvrir le jeu](https://jeu.openyourmath.org/convoi-probabilites/) · [Fiche pédagogique](pedagogie/README.md) · [Historique des versions](CHANGELOG.md)

Onze missions, huit désaccords et une nuit finale, en solo, en classe avec un écran enseignant, ou en défi. Pour livrer une version, suivre le [guide](../docs/livraison.md).

## Lancer le jeu en local

Depuis `game/`, lancer `npm run proba`, puis ouvrir <http://127.0.0.1:3230>. Les parties sont enregistrées dans `var/`, hors du dépôt.

Pour une partie minutée à plusieurs, avec un classement visible de tous, voir le [mode d’emploi des défis](../docs/defis.md).

| Fichier | Rôle |
|---|---|
| [engine/missions/](engine/missions/index.js) | Un fichier par mission : textes, réponses, erreurs typiques et explications |
| [engine/etapes.js](engine/etapes.js) | Deux types d’étape : choix et nombre |
| [engine/game.js](engine/game.js) | Dossiers, ouverture des étapes une à une, essais, points, vues |
| [engine/classe.js](engine/classe.js) | Séance de classe : missions ouvertes, suivi, erreurs fréquentes |
| [engine/rythme.js](engine/rythme.js) | Temps réaliste de chaque étape, estimé d’après les corrigés ; fixe le bonus de rapidité |
| [engine/indices.js](engine/indices.js), [public/radio.js](public/radio.js), [public/indices.js](public/indices.js) | Appel radio : pistes et méthodes, leur volet, et les dessins à manipuler |
| [public/classe.js](public/classe.js) | Écran enseignant |
| [public/ecran.js](public/ecran.js) | Écran unique, sans défilement : repères en haut, volet à gauche, une page à la fois, ajustement automatique. Contrôlé par `tests/browser-ecran.js` |
| [tools/modeles](tools/modeles/README.md) | Modèles 3D produits par script Blender vers `public/modeles/convoi.glb` ; placés par `public/scene/modeles.js` |
| [public/essais.js](public/essais.js) | « Essayer sur place » : trois expériences libres (barrage, faisceau, cible), communes à la 2D et à la 3D |
| [engine/defi.js](engine/defi.js), [public/defi.js](public/defi.js), [public/course.js](public/course.js) | Le convoi en défi : missions choisies, indications à offrir, et la course de camions des joueurs |
| [personnage.js](../commun/engine/personnage.js), [dessins](../commun/public/personnage.js), [composer.js](../commun/public/composer.js) du socle | Le personnage du joueur : tirage et contrôle, dessins en calques, boîte de choix. Sans effet sur la partie |
| [public/vue3d.js](public/vue3d.js), [public/scene/](public/scene/vallee.js) | Vue 3D facultative : vallée, onze lieux, convoi. Elle ne reçoit que l’état public des missions |
| [public/scene/reactions.js](public/scene/reactions.js), [public/terrain.js](public/terrain.js) | Ce que montre chaque lieu au bilan de sa mission, et le texte qui l’accompagne |
| [public/scene/nuits.js](public/scene/nuits.js), [public/nuits.js](public/nuits.js) | Les mille nuits rejouées dans la vallée, et le volet qui les compte |
| [engine/fiches.js](engine/fiches.js), [public/carnet.js](public/carnet.js) | Les fiches du carnet, remises avec le bilan de chaque mission, et leur affichage |
| [public/portrait.js](public/portrait.js), [public/parole.js](public/parole.js) | Portraits animés des personnages ; feuilles fabriquées par [tools/portraits](tools/portraits) |
| [public/](public/) | Interface, courbes et styles |
| [exercices/](exercices/) | Énoncés et corrigés TeX : un exercice par mission, un QCM par désaccord. Copies identiques dans la banque OpenYourMath (`content/exercises/amscc`, `content/qcm/amscc/alea-convoi`), gérée depuis exobase : reporter toute modification |

**Ajouter une mission.** Écrire son fichier et son exercice, l’inscrire dans `engine/missions/index.js` et `exercices/references.json`, puis donner sa figure de bilan dans `public/courbe.js` et ses indices dans `engine/indices.js` et `conception/indices.md`. Ne jamais changer l’identifiant d’une étape : il sert de clé aux parties enregistrées.

Tests : `npm test` depuis `game/`, et `npm run test:browser` depuis ce dossier.

## Voix

Les voix de `public/voix/` sont fabriquées sur l’ordinateur du développeur par Piper et versionnées : le serveur n’a besoin ni de Piper ni de ffmpeg. Après la modification d’une réplique sonorisée, `npm test` signale la voix à refaire :

```bash
node tools/voix/generer.js
```

Les répliques et la voix de chaque personnage sont dans `tools/voix/repliques.js`, la façon de dire chaque formule dans `tools/voix/lecture.js`, les licences dans `public/voix/credits.txt`.

## Conception

| Document | Contenu |
|---|---|
| [Contenu des missions](conception/missions.md) | Onze missions, correspondance avec le cours, étapes, distracteurs et contrôles automatiques. Contient les solutions |
| [Scénario](conception/scenario.md) | Histoire, personnages et déroulé mission par mission. Contient les solutions |
| [Reprise du premier jeu](conception/reprise-premier-jeu.md) | Ce qui se reprend, s’adapte ou s’écrit à neuf |
| [Essai avec quelques élèves](conception/essai-eleves.md) | Préparation, observation et lecture des durées |
| [Journal de conception](conception/decisions.md) | Décisions, remarques de vérification, questions ouvertes et prochaine action |
