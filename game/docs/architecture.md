# Contrats entre les modules d’un jeu

Le jeu fournit le scénario. La plateforme appelle ses fonctions après avoir identifié l’auteur de la commande. Le serveur conserve l’état privé et renvoie la vue construite pour le rôle courant. Le navigateur envoie une intention, jamais le score à attribuer à sa propre réponse.

## De l’exercice à la réponse

| Contrat | Données et responsabilités | Exemple |
|---|---|---|
| [Activity](../enquete-statistique/engine/activities/contracts.js) | Tirage privé, fiche publique et correction. Aucune dépendance au rendu ou au stockage. | `generate({root:4})` donne les coefficients de `2x + 3 = 11`. |
| PublicSheet | Consigne, libellés, groupes, types et options. Seules les données autorisées sont visibles. | `{instruction:"Résoudre 2x + 3 = 11", labels:{x:"Solution"}, groups:[{fields:["x"]}], types:{x:"integer"}, options:{}}` |
| Evaluation | Nombres, choix, erreurs et critères. Les points sont calculés ensuite. | `{numbers:{x:3}, choices:{}, failed:["x"], criteria:{}}` |
| [Scenario](../enquete-statistique/engine/contracts.js) | Initialise la partie, traite les actions, décide des points et de la visibilité. | `act` enregistre une tentative. `complete` signale la fin. |
| GameState | État privé avec versions, participants, droits, tirages et journal. | Une graine privée reste associée à un participant lors d’un changement de nom. |
| PlayerView | Résumé personnel, classement public et données autorisées. | `me.score` et le brouillon de ce joueur. |
| TeacherView | Suivi des participants et journal, avec les détails autorisés par le jeu. | `players` et `log` sans les jetons ni les codes personnels. |
| Progress | Brouillons versionnés par étape et découvertes par lieu. | `{drafts:{"equation-01":{version:2,values:{x:"4"}}}, clues:{laboratoire:["balance"]}}` |
| [Scene](../enquete-statistique/public/engine/contracts.js) | Caméra et construction à partir de la vue publique. Facultative. | `build(graphics, view, sound)` |

## Brancher un scénario

1. Déclarer `format`, `soloName` et `setup`. L’initialisation d’une séance est distincte de celle d’un participant. Réserver à `initialize` ses données initiales. Une reprise ne doit jamais relancer son tirage.
2. Fournir `act`, `points`, `complete` et `view`. Contrôler dans `act` le nom de commande, l’étape, la saisie et la possibilité de répondre. Retourner deux vues par listes explicites de champs. Dans `view(state, who, now)`, l’enseignant est reconnu par `who === state`.
3. Si nécessaire, définir `onStart`, `onAction`, `draftFields` et `canCollect`. Une étape sans liste de champs ne peut pas recevoir de brouillon. Une activité terminée doit refuser les écritures tardives.
4. Appeler [createGame](../enquete-statistique/engine/platform/game.js) puis [executeSession](../enquete-statistique/engine/platform/service.js) avec le stockage, la commande et la fonction obtenue. Conserver les effets externes hors des actions rejouables après un conflit de révision.
5. Pour le navigateur, fournir à [syncProgress](../enquete-statistique/public/platform/progress.js) une fonction `steps(view)` si la progression comporte des restrictions. Par défaut, `route` donne les étapes éditables en cours de jeu. Exemple de description d’une étape ouverte — `{id:"equation-01",editable:true,fields:["x"]}`. Un lieu peut se limiter à `{id:"laboratoire",collect:true}`. Le serveur contrôle les deux permissions indépendamment du navigateur.

Les identifiants sont des entiers naturels ou des noms de 1 à 64 caractères commençant par une lettre latine non accentuée, suivie de lettres, chiffres, tirets ou traits de soulignement. Éviter les noms de propriétés héritées des objets. Conserver les clés historiques. L’[adaptateur de l’enquête](../enquete-statistique/public/game/progress.js) traduit les dossiers et le bureau numéro zéro sans les imposer aux autres scénarios.

## Faire évoluer une sauvegarde

| Champ | Quand le modifier |
|---|---|
| `gameId` | Définir une fois un identifiant propre au jeu. Le conserver même si le titre change. |
| `schemaVersion` | Augmenter si la structure persistée nécessite une conversion. |
| `scenarioVersion` | Augmenter si les résultats ou les étapes sauvegardées changent de sens. |

Ces champs appartiennent à l’état JSON. La révision SQLite sert uniquement à détecter une écriture concurrente. La [validation](../enquete-statistique/engine/platform/versions.js) accepte le format exact ou une ancienne structure sans les trois champs reconnue par `legacy`. Cette dernière reçoit les métadonnées à la prochaine écriture réussie. Un accès qui ne demande aucune écriture laisse la ligne intacte.

Un format partiel, étranger ou inconnu est refusé. Pour introduire une nouvelle version incompatible, écrire et tester la conversion des versions prises en charge avant de modifier les numéros. Préserver une copie de la base, les identifiants, les graines, les résultats et les droits. Les données historiques de durée conservent leur interprétation. La version 1 ne tente aucune conversion arbitraire.
