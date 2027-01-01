# Socle commun des jeux

Ce dossier contient ce que les jeux partagent : [L’Enquête de la base](../enquete-statistique/README.md), l’[exemple d’algèbre](../exemples/algebre/README.md) et les prochains. **Un jeu dépend du socle. Le socle ne dépend d’aucun jeu** et n’en nomme aucun : [les tests](tests/commun.test.js) le vérifient.

| Dossier | Contenu | Comment l’importer |
|---|---|---|
| [engine/](engine/index.js) | Séances, joueurs, [défis à durée limitée](../docs/architecture.md#proposer-des-défis-à-durée-limitée), reprise, scores, brouillons, activités, types de réponse, tirages, lois | `../../commun/engine/index.js`, utilisable aussi dans le navigateur |
| [engine/server.js](engine/server.js) | Serveur HTTP et SQLite | `../commun/engine/server.js`, réservé à Node |
| [public/](public/) | Formulaires, commandes, parties, tableau de bord, export, son, moteur 3D, [formules](public/math.js), [calculs dans une réponse](public/calcul.js), [code Python coloré](public/code.js), [personnages qui parlent](public/portrait.js), [personnage du joueur](public/composer.js), [classe du joueur](public/classe.js), polices, [styles de base](public/base.css) | `./kit/…` depuis le `public/` du jeu |

## Brancher un jeu

1. Dans `server.js`, appeler `startGameServer` avec `root`, `prefix`, `database`, `host`, `port` et `execute`. Le serveur publie `public/` du jeu sous son préfixe, et `commun/public/` sous `<préfixe>/kit/`. Le moteur n’est jamais publié.
2. Si des tests Node importent les modules du navigateur, créer le lien `public/kit` : `ln -s ../../commun/public <jeu>/public/kit`. Le serveur l’ignore. Il sert à Node et à l’éditeur.
3. Dans la page, charger `kit/base.css` avant la feuille du jeu, qui peut redéfinir chaque couleur.
4. Pour afficher des formules, charger `kit/katex/katex.min.css` et passer les textes à `math()` : `$…$` délimite une formule, le reste est échappé. Attention aux règles CSS du jeu qui visent `span` : elles atteignent l’intérieur des formules.
5. Pour afficher du Python, charger `kit/code.css` et passer le programme à `blocPython()` : fond noir, coloration, tout est échappé. `texteEtCode(phrase, math)` affiche une phrase où `` `…` `` entoure du code et `$…$` une formule. Le module ne dépend ni de la page ni de Node : le site peut aussi l’importer.
6. Pour faire parler un personnage, charger `kit/portrait.css` et donner l’équipe du jeu à `personnages()` : `parler({ qui, texte })` rend la réplique, `animer(racine)` anime le portrait. Les feuilles de dessins sont dans [public/portraits/](public/portraits/).
7. Pour donner un personnage à chaque joueur : côté moteur, `setAvatar: (_, p, q) => choisir(p, q.avatar)` et `personnage(p)` dans la vue ([engine/personnage.js](engine/personnage.js)) ; côté page, `kit/personnage.css`, un `<dialog id="composer">` et `composer({ boite, garder, onglets })`. Les listes ne peuvent que s’allonger : les parties enregistrées gardent leurs rangs. L’appareil retient le dernier choix, commun à tous les jeux.
8. Pour demander la classe des joueurs, sans l’imposer : côté moteur, `classes: true` dans le scénario et `player.classe` dans les vues ; côté page, `kit/classe.css` et [public/classe.js](public/classe.js) : `champClasse()` dans le formulaire d’inscription, `maClasse()` et `brancherClasse()` pour l’ajouter ou la corriger ensuite, `avecClasse()` pour l’afficher. 24 caractères au plus. Deux écritures qui ne diffèrent que par les majuscules ou les espaces sont réunies.
9. Construire l’image depuis `game/`, sur le modèle du [Dockerfile de l’enquête](../enquete-statistique/deploy/Dockerfile).

## Avant d’ajouter ou de modifier un module

- N’y placer que du code déjà utile à deux jeux, ou sans aucune trace de scénario. Un texte propre à un jeu passe en paramètre.
- Une modification touche tous les jeux. Lancer `npm test`, puis les parcours navigateur de chacun.
- Un jeu en production garde le socle embarqué dans son image. Il ne change qu’à sa prochaine livraison.
- L’ordre des appels au générateur aléatoire fait partie des parties enregistrées : ne pas le modifier.

**Restent dans l’enquête**, parce qu’ils sont écrits pour elle : l’examen de grade, l’écran d’accès, le barème, les décors, les personnages et la mise en page. Le module de portraits, repris du deuxième jeu, ne connaît que des feuilles de dessins : noms et textes restent dans chaque jeu. Extraire le reste si le deuxième jeu montre ce qui leur est commun.
