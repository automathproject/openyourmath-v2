# Contrats entre les modules d’un jeu

Le jeu fournit le scénario. La plateforme appelle ses fonctions après avoir identifié l’auteur de la commande. Le serveur conserve l’état privé et renvoie la vue construite pour le rôle courant. Le navigateur envoie une intention, jamais le score à attribuer à sa propre réponse.

## De l’exercice à la réponse

| Contrat | Données et responsabilités | Exemple |
|---|---|---|
| [Activity](../commun/engine/activities/contracts.js) | Tirage privé, fiche publique et correction. Aucune dépendance au rendu ou au stockage. | `generate({root:4})` donne les coefficients de `2x + 3 = 11`. |
| PublicSheet | Consigne, libellés, groupes, types et options. Seules les données autorisées sont visibles. | `{instruction:"Résoudre 2x + 3 = 11", labels:{x:"Solution"}, groups:[{fields:["x"]}], types:{x:"integer"}, options:{}}` |
| Evaluation | Nombres, choix, erreurs et critères. Les points sont calculés ensuite. | `{numbers:{x:3}, choices:{}, failed:["x"], criteria:{}}` |
| [Scenario](../commun/engine/contracts.js) | Initialise la partie, traite les actions, décide des points et de la visibilité. | `act` enregistre une tentative. `complete` signale la fin. |
| GameState | État privé avec versions, participants, droits, tirages et journal. | Une graine privée reste associée à un participant lors d’un changement de nom. |
| PlayerView | Résumé personnel, classement public et données autorisées. | `me.score` et le brouillon de ce joueur. |
| TeacherView | Suivi des participants et journal, avec les détails autorisés par le jeu. | `players` et `log` sans les jetons ni les codes personnels. |
| Progress | Brouillons versionnés par étape et découvertes par lieu. | `{drafts:{"equation-01":{version:2,values:{x:"4"}}}, clues:{laboratoire:["balance"]}}` |
| [Scene](../commun/public/engine/contracts.js) | Caméra et construction à partir de la vue publique. Facultative. | `build(graphics, view, sound)` |

## Brancher un scénario

1. Déclarer `format`, `soloName` et `setup`. L’initialisation d’une séance est distincte de celle d’un participant. Réserver à `initialize` ses données initiales. Une reprise ne doit jamais relancer son tirage.
2. Fournir `act`, `points`, `complete` et `view`. Contrôler dans `act` le nom de commande, l’étape, la saisie et la possibilité de répondre. Retourner deux vues par listes explicites de champs. Dans `view(state, who, now)`, l’enseignant est reconnu par `who === state`.
3. Si nécessaire, définir `onStart`, `onAction`, `draftFields`, `canCollect`, `setAvatar` et `classes`. Une étape sans liste de champs ne peut pas recevoir de brouillon. Une activité terminée doit refuser les écritures tardives.
4. Appeler [createGame](../commun/engine/platform/game.js) puis [executeSession](../commun/engine/platform/service.js) avec le stockage, la commande et la fonction obtenue. Conserver les effets externes hors des actions rejouables après un conflit de révision.
5. Pour le navigateur, fournir à [syncProgress](../commun/public/platform/progress.js) une fonction `steps(view)` si la progression comporte des restrictions. Par défaut, `route` donne les étapes éditables en cours de jeu. Exemple de description d’une étape ouverte — `{id:"equation-01",editable:true,fields:["x"]}`. Un lieu peut se limiter à `{id:"laboratoire",collect:true}`. Le serveur contrôle les deux permissions indépendamment du navigateur.

Les identifiants sont des entiers naturels ou des noms de 1 à 64 caractères commençant par une lettre latine non accentuée, suivie de lettres, chiffres, tirets ou traits de soulignement. Éviter les noms de propriétés héritées des objets. Conserver les clés historiques. L’[adaptateur de l’enquête](../enquete-statistique/public/game/progress.js) traduit les dossiers et le bureau numéro zéro sans les imposer aux autres scénarios.

## Proposer des défis à durée limitée

Un défi est une séance que n’importe quel joueur peut créer. Tous jouent pendant le même temps et voient le classement. Le [mode d’emploi](defis.md) s’adresse à l’organisateur et aux joueurs. Le [module commun](../commun/engine/platform/challenge.js) gère la durée, le code, le lien, les équipes, les réactions et les indications offertes. Le scénario ajoute seulement une propriété `challenge` ([contrat](../commun/engine/contracts.js)). Sans elle, le jeu refuse les défis.

| Champ | Rôle |
|---|---|
| `contents` | Éléments que l’organisateur peut choisir, avec leur titre |
| `reactions` | Messages prédéfinis du jeu, `{clé: "texte"}`. Facultatif : sans eux, le défi n’a pas de réactions |
| `summary`, `total` | Résumé d’un joueur pour le classement, nombre d’étapes à faire |
| `finished` | Éléments terminés, annoncés dans le fil d’activité |
| `report` | Questions du suivi et du bilan, avec la réponse de chaque joueur. `optional` retire une question du suivi. Facultatif : sans `report`, ni suivi ni bilan |
| `givable`, `receivable`, `receive` | Étapes qu’un joueur sait expliquer, étapes où un autre a encore besoin d’aide, remise de l’indication |

- **L’organisateur est un participant.** Il donne le départ, prolonge, arrête et exclut. Il ne reçoit jamais la vue enseignant, qui contient les solutions. Le [bilan](../commun/engine/platform/report.js) décide de ce qu’il peut lire : tout à la fin, les seuls comptes par question pendant la partie s’il ne joue pas, et jamais la solution d’une question sans réponse définitive. L’action `progress` lui donne à tout moment l’avancée de chacun, partie par partie, même s’il joue : elle compte les questions terminées sans dire si elles sont justes. Le jeu fournit les réponses, le socle applique ces droits. S’il ne joue pas, il n’apparaît pas au classement.
- **Le serveur décide de la fin.** Le premier accès après l’échéance clôt la partie à l’heure prévue. Le compte à rebours du navigateur est indicatif.
- **Une apparence, si le jeu en propose.** Le socle fournit un [personnage à composer](../commun/README.md#brancher-un-jeu). L’action `avatar`, permise dès la salle d’attente, appelle `setAvatar(state, player, q)` du scénario. Celui-ci contrôle la valeur contre ses propres listes, puis la rend dans `summary` sous le nom `avatar` : le classement la transmet à tous. Elle reste courte, sans texte libre ni effet sur la partie. Sans `setAvatar`, l’action est refusée.
- **Aucun texte libre entre joueurs.** Les réactions viennent de la liste écrite par le jeu ; le socle ne gère que l’envoi, le délai de trois secondes et le fil d’activité. Une indication est un texte du jeu, sans la réponse. On n’offre que ce qu’on a réussi sans aide, trois fois par défi. Le destinataire peut décliner. Une indication devenue inutile revient à celui qui l’a offerte.
- **Le lien** est `<jeu>/#rejoindre=<code>`. L’organisateur peut choisir un nom de 4 à 32 caractères, unique tant que la partie existe. La table SQLite `links` garde la correspondance.
- **Ensemble ou chacun à son heure.** Avec `open: true` à la création, le défi démarre aussitôt, même sans joueur. `s.challenge.open` permet au scénario d’adapter ses règles : l’enquête n’y départage pas au temps. Côté page, `words.open` donne le départage et le conseil propres à ce mode.
- **Fil d’activité.** Il garde 60 événements, et les cinq derniers messages adressés à chaque joueur, envoyés à lui seul. Le navigateur retient le dernier message vu pour signaler les nouveaux au retour.
- **Taille.** Un défi accepte 200 joueurs, sans compter un organisateur qui ne joue pas. Chaque joueur reçoit tout le classement à chaque actualisation : le débit croît avec le carré de leur nombre. Au-delà de 30 joueurs, l’écran montre les 15 premiers, le joueur et ses voisins, puis la liste complète à la demande.
- **Durée.** De 5 minutes à 180 jours, prolongations comprises (`limits` dans [challenge.js](../commun/engine/platform/challenge.js)).
- **Conservation.** Un défi terminé reste lisible 30 jours. Un défi jamais lancé est supprimé après 7 jours sans activité.

Dans la page, charger `kit/platform/challenge.css` après la feuille du jeu, appeler [challenges](../commun/public/platform/challenge.js), placer ses boutons `bar` dans une zone toujours visible et appeler `update` à chaque nouvelle vue. `format` met en forme les textes du bilan, par exemple leurs formules.

## Faire évoluer une sauvegarde

| Champ | Quand le modifier |
|---|---|
| `gameId` | Définir une fois un identifiant propre au jeu. Le conserver même si le titre change. |
| `schemaVersion` | Augmenter si la structure persistée nécessite une conversion. |
| `scenarioVersion` | Augmenter si les résultats ou les étapes sauvegardées changent de sens. |

Ces champs appartiennent à l’état JSON. La révision SQLite sert uniquement à détecter une écriture concurrente. La [validation](../commun/engine/platform/versions.js) accepte le format exact ou une ancienne structure sans les trois champs reconnue par `legacy`. Cette dernière reçoit les métadonnées à la prochaine écriture réussie. Un accès qui ne demande aucune écriture laisse la ligne intacte.

Un format partiel, étranger ou inconnu est refusé. Pour introduire une nouvelle version incompatible, écrire et tester la conversion des versions prises en charge avant de modifier les numéros. Préserver une copie de la base, les identifiants, les graines, les résultats et les droits. Les données historiques de durée conservent leur interprétation. La version 1 ne tente aucune conversion arbitraire.
