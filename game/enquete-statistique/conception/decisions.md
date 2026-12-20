# Journal de conception — L’Enquête de la base

Ce journal commence avec la refonte du monde de la base, le 20 décembre 2026. Les choix antérieurs figurent dans le [cahier des charges](cahier-des-charges-jeu-statistique.md), le [scénario et barème](scenario-et-bareme.md) et le [journal des versions](../CHANGELOG.md).

## À lire à la reprise

| Repère | État actuel |
|---|---|
| Jeu, dossier et dernière mise à jour | `game/enquete-statistique`, 20 décembre 2026 |
| Intention pédagogique et preuve attendue | Inchangées : trois verdicts argumentés (khi deux d’indépendance, Student et puissance, khi deux d’adéquation) |
| Phase de l’entretien et dernier point validé | Refonte de l’environnement (cahier § 9) : forme du monde validée (D01), écran de jeu intégré (D04 à D07) |
| Périmètre du prototype et éléments exclus | Première tranche : la patrouille se déroule dans une base complète. Les décors des dossiers et le bureau restent inchangés. Pas de nouvel indice, pas de changement d’heure |
| Ce qui est déjà réalisé et vérifié | Voir le journal des versions |
| Ce qui reste à décider et ce qui en dépend | Q1 (heure selon le dossier) et Q2 (indices dans les nouvelles zones) |
| Prochaine action concrète ou question à poser | Faire essayer la nouvelle base en classe, puis trancher Q1 et Q2 |

## Décisions et hypothèses

| ID | Date et phase | Choix et raison | Origine | État | Effets sur les documents, le jeu et les tests |
|---|---|---|---|---|---|
| D01 | 20/12/2026, environnement | La patrouille devient une base militaire d’environ 95 × 75 m : place d’armes et P.C., trois casernements, parc auto et magasin, stand de tir de 100 m, colline radar, poste de garde, ordinaire, infirmerie et terrain de sport. On marche jusqu’au lieu d’un dossier, puis on entre dans son décor actuel en gros plan, comme on entre déjà au P.C. Un monde continu aurait obligé à refaire les décors des dossiers et aurait nui à la lisibilité des documents | Proposition de l’IA, choisie par le concepteur | Validé | Cahier § 9.0. `public/game/layout.js`, `public/game/patrol.js`, `public/game/scenes/base.js`. Tests de patrouille et captures de la base |
| D02 | 20/12/2026, environnement | Les boutons de lieu conduisent le joueur par les allées, et non plus en ligne droite. La marche guidée va plus vite que la marche libre pour que la classe ne perde pas de temps. Le bandeau indique la direction de la prochaine allée et la distance à parcourir | Proposition de l’IA, conséquence de D01 | Hypothèse | À vérifier en classe : temps de trajet jugé acceptable |
| D03 | 20/12/2026, environnement | La base reste de nuit et les nouvelles zones ne portent aucun nouvel indice tant que Q1 et Q2 restent ouvertes | Proposition de l’IA | Hypothèse | Aucun effet sur les dossiers, les points ou les sauvegardes |
| D04 | 20/12/2026, interface | Les répliques des personnages s’affichent dans un bandeau de dialogue en bas du décor : nom, réplique entière d’un coup, piste repliée, fermeture au clic ou avec Échap. Le texte reste annoncé aux lecteurs d’écran | Proposition de l’IA, choisie par le concepteur | Validé | `public/views/exploration.js`, `public/game.css`, tests navigateur |
| D05 | 20/12/2026, interface | Les commandes de jeu passent dans le décor : lieux en haut à gauche ; carnet, porte-documents, un seul bouton de son, 2D/3D et plein écran en haut à droite ; Base et Fiche de verdict en bas. Sous le décor ne restent que « Tous les documents » et « Règles du jeu » | Proposition de l’IA, choisie par le concepteur | Validé | Mêmes fichiers. Les actions gardent leurs identifiants (`data-act`) |
| D06 | 20/12/2026, interface | Dans la patrouille, un menu « Lieux » dans la scène remplace la rangée de boutons sous la scène. L’état et l’aide clavier passent dans la scène, l’aide s’effaçant après les premiers pas | Proposition de l’IA, choisie par le concepteur | Validé | `public/views/patrol.js`, `public/game.css` |
| D07 | 20/12/2026, interface | Sous 700 px de large, le bandeau et les commandes secondaires repassent sous la scène ; lieux et porte-documents restent dans la scène | Proposition de l’IA, choisie par le concepteur | Validé | `public/game.css` |
| D08 | 20/12/2026, son | Les répliques des personnages sont des fichiers audio générés une fois avec Piper, moteur de synthèse libre et local, une voix distincte par personnage. Un script les régénère quand le texte change dans `public/clues.js`. La synthèse du navigateur est abandonnée : sur Linux, elle passait par eSpeak et donnait une voix robotique, la même pour tous | Proposition de l’IA, choisie par le concepteur ; distribution validée à l’écoute le 20/12/2026 (colonelle siwis, sergent upmc Pierre, analyste upmc Jessica, caporal MLS 12512, radio MLS 2284) | Validé | `public/voices/`, `tools/voices/cast.js`, licences dans `public/voices/CREDITS.md` |
| D09 | 20/12/2026, son | Sans fichier pour une réplique, le jeu reste silencieux : le texte du bandeau suffit. Un test vérifie que chaque réplique a son fichier avant une livraison | Proposition de l’IA, choisie par le concepteur | Validé | Test unitaire des voix |
| D10 | 20/12/2026, son | Le radio parle à travers un filtre de poste radio ; les voix ont un léger écho au bureau et restent sèches dehors. L’ambiance n’est pas baissée pendant une réplique | Choix du concepteur | Validé | `public/engine/audio/` |

- **Proposé** — Option soumise au concepteur.
- **Hypothèse** — Choix provisoire et réversible. Préciser comment le vérifier.
- **Validé** — Choix explicite du concepteur ou décision prise dans une délégation identifiée.
- **Écarté** — Option examinée puis abandonnée. Conserver la raison.
- **Remplacé** — Renvoyer vers la nouvelle décision et conserver la précédente.

## Questions ouvertes

| Question utile | Options et recommandation | Conséquence si elle reste ouverte | Qui tranche et quand ? |
|---|---|---|---|
| Q1. L’heure de la base suit-elle le dossier ouvert ? | Nuit fixe, ou arc d’une journée : 3 h pour le dossier 1, fin d’après-midi pour le dossier 2, avant l’aube pour le dossier 3. Recommandation : l’arc, qui reprend les ambiances du cahier § 9 | La base reste de nuit (D03) | Le concepteur, après l’essai de la première tranche |
| Q2. Les nouvelles zones portent-elles de nouveaux indices ? | Décor seul, ou indices déplacés vers leur lieu logique : fiche de service au poste de garde, registre au magasin. Recommandation : déplacer des indices existants sans en ajouter, pour ne pas toucher au barème | Les indices restent dans les décors des dossiers (D03) | Le concepteur, avec une relecture du scénario |
