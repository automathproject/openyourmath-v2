# L’Enquête de la base

[Jouer sur le VPS](https://jeu.openyourmath.org/) · [Essai sur ChatGPT](https://enquete-de-la-base.smaxx73.chatgpt.site/)

[Fiche pédagogique](pedagogie/README.md) · [Exercices et corrigés raisonnés](exercices/README.md) · [Scénario et barème](conception/scenario-et-bareme.md) · [Historique des versions](CHANGELOG.md)

Le jeu est indépendant de l’application SvelteKit. Le bloc dédié à jeu.openyourmath.org dans le Caddyfile racine relie le proxy au conteneur du jeu. Les séances ChatGPT et VPS sont indépendantes. Le site d’essai utilise un Worker avec D1 pour stocker les séances. Ici, le même moteur et la même interface fonctionnent avec Node et SQLite. La vérification des réponses se fait côté serveur dans les deux cas.

Sur le VPS, le jeu occupe le préfixe `/enquete-statistique/` de jeu.openyourmath.org : pages, ressources et API (`/enquete-statistique/api`). L’ancien préfixe `/enquete/`, utilisé jusqu’à la version 2026.12.18-3, redirige de façon permanente (308) vers le nouveau, API comprise, pour les liens déjà diffusés et les onglets restés ouverts. Dans le dépôt, le jeu se trouve dans `game/enquete-statistique/`. Sur le VPS, l’image, le conteneur, le volume et le répertoire gardent le nom `enquete-base`. Les pages utilisent des adresses relatives. La racine du domaine appartient au [catalogue](../catalogue/), servi par un autre conteneur. Le bouton « Jeux » de l’en-tête, avec la mascotte de la plateforme, et le pied de page y ramènent depuis toutes les pages du jeu. Pendant une partie, le bouton ouvre d’abord la fenêtre « Quitter la partie » : elle rappelle que la progression est sur le serveur, explique comment reprendre et propose d’afficher le code personnel de reprise, mis en avant sur un poste partagé où rien n’est mémorisé ; pour l’enseignant, elle rappelle le code confidentiel de séance. Le nom du jeu, à côté, ramène à l’accueil du jeu, et rouvrir la fiche dans le même onglet reprend la partie active.

## Essayer

Avec Node 24 ou 26, depuis ce répertoire, sans installation de paquets supplémentaires, lancer les commandes suivantes.

```sh
npm test
npm start
```

Ouvrir http://127.0.0.1:3200/enquete-statistique/ pour le jeu. Pour voir le catalogue et le jeu ensemble, comme sur le domaine, lancer plutôt `npm start` depuis le [dossier des jeux](../README.md). Pour un réseau de classe de confiance, lancer `HOST=0.0.0.0 PORT=3200 npm start`. Préférer HTTPS pour l’accès au presse-papiers et la confidentialité des jetons. Par défaut, les données restent dans `var/sessions.sqlite`. Le chemin est configurable avec `GAME_DB`.

- **Patrouille**. La base est un quartier militaire clôturé : place d’armes et P.C., trois casernements, parc auto et magasin, stand de tir, colline radar, poste de garde, ordinaire et terrain de sport. Le sergent attend près du mât de la place, la caisse Dumont devant l’abri du stand de tir, au nord-ouest, et l’analyste au portail de la station radar, en haut de la colline au nord-est. Derrière le point de départ, la colonelle attend devant le P.C., son bureau : il est toujours ouvert et c’est l’objectif proposé une fois les dossiers rendus. Des panneaux indiquent les directions. Un bouton de lieu tourne la caméra et conduit le joueur au poste par les allées, au pas de course ; le bandeau donne la direction de la prochaine allée et la distance à parcourir. Tourner, reculer ou se déplacer latéralement reprend la main. Avancez avec Z ou ↑, reculez avec S ou ↓, déplacez-vous latéralement avec Q et D et tournez avec ← et →. Vous pouvez aussi glisser sur la scène et utiliser les commandes tactiles. Le joueur s’arrête à distance du personnage ou de l’objet. À portée, le réticule devient doré, un halo marque le poste et le bouton d’interaction apparaît dans la scène : appuyez sur E ou touchez-le. Le menu « Lieux », en haut de la scène, liste les postes avec leur état ; en mode 2D, il reste ouvert : choisissez le lieu puis confirmez l’interaction. Le son, la bascule 2D/3D et le plein écran sont à côté. La position dans la base est temporaire.
- **Plein écran**. Sur ordinateur, le bouton en haut à droite de la patrouille ou du décor passe la page en plein écran et étend la scène à tout l’écran. La scène reste en plein écran de la patrouille au dossier. Dans un dossier, « Base » et « Fiche de verdict » apparaissent sous la scène : le second quitte le plein écran et mène à l’onglet Fiche. Échap ou le même bouton en sortent. Sur tablette et téléphone, le bouton est masqué.
- **Solo**. Récupérer le premier dossier auprès du sergent, copier les relevés dans un tableur, calculer et rendre un verdict. Les dossiers suivants s’ouvrent après la correction. Les décisions sont figées au premier envoi, même en cas de reprise des calculs.
- **Classe**. Dans « Espace enseignant », créer une séance, régler le barème puis communiquer le code de six caractères. Chaque élève rejoint la séance depuis son propre navigateur, y compris après le démarrage. Le nombre d’élèves n’est pas plafonné. Démarrer, ouvrir les dossiers à tour de rôle et utiliser « Détails » pour les corrections et les solutions. Le classement s’actualise toutes les trois secondes. Clore avant le tribunal. Pour un duel, choisir un contradicteur qui plaide le verdict opposé sur les mêmes données.
- **Test avec un seul compte**. Sur le site ChatGPT, ouvrir le lien dans deux onglets indépendants, puis utiliser le premier pour la séance et le second pour l’élève. Si l’onglet dupliqué reprend le rôle enseignant, cliquer sur le nom du jeu, « L’Enquête de la base », pour revenir à l’accueil.
- **Décor d’enquête**. Chaque dossier se joue dans la base, autour de son détenteur : la place d’armes, le stand ou la station radar. Depuis la patrouille, la caméra glisse des yeux du joueur au cadrage du lieu, puis l’écran du dossier s’ouvre sur la même image ; « Base » refait le chemin inverse. Le bureau de la colonelle s’ouvre en fondu (décision D20). Une barre mince donne le titre du dossier, l’étape en cours (suivi d’objectif, qui ouvre la mission), deux onglets, **Terrain** (le décor) et **Fiche** (porte-documents à gauche, fiche de verdict à droite), les outils **Carnet** et **Porte-documents**, le joueur et ses points. Sur ordinateur, chaque onglet tient dans la fenêtre, sans défilement de la page ; après le verdict, le rapport de la colonelle occupe l’onglet Fiche (décision D18). Les raccourcis sont C (carnet), P (porte-documents), M (mission) et F (terrain ou fiche), hors des champs de saisie (décision D19). Un onglet du même décor mène au bureau de la colonelle, qui montre la colonelle et les archives. Dans la base, on entre au bureau à pied, par le P.C. de la cour, et « Retour à la cour » ramène sur son perron, dos à la porte. Avant le départ d’une séance, sans patrouille, un bouton mène directement au bureau. Dans la scène : onglets de lieu en haut à gauche, plein écran, 2D/3D et son en haut à droite, « Base » en bas ; en plein écran, la scène reprend le carnet, le porte-documents et « Fiche de verdict ». Cliquer ou toucher un personnage ou un objet pour découvrir son indice : la réplique s’ouvre dans un bandeau en bas du décor et se ferme avec ✕ ou Échap. Sur un écran de moins de 700 px, le bandeau et les outils passent sous le décor. Les relevés sont remis par les témoins et les objets : au dossier 1, le sergent donne le registre par compagnie et le caporal le registre par créneau ; au dossier 2, le compteur de mesures donne les relevés du lot, avec la jauge et l’achat de mesures ; au dossier 3, la console affiche le journal des alertes. Les relevés obtenus se rangent dans le porte-documents, qui s’ouvre en panneau latéral à gauche de la zone de jeu : il les présente comme des feuilles avec leurs boutons de copie, et les relevés encore détenus avec le nom du témoin. « Consulter », sous la remise d’un relevé, l’ouvre directement, et Échap le referme. « Tout ouvrir sans explorer », dans le porte-documents, les ouvre sans exploration. Dans la base, le porte-documents présente les relevés obtenus de chaque dossier, en lecture seule. Les relevés ouverts sont gardés pour l’onglet et s’affichent tous après le verdict. Ouvrir un relevé ne rapporte ni ne coûte de points. Le carnet d’un dossier regroupe les indices découverts sur son lieu et au bureau, du plus récent au plus ancien ; il s’ouvre dans le même panneau latéral, à côté du décor ou de la fiche, et, dans la patrouille, regroupe les indices de tous les lieux. Une pastille sur le carnet et le porte-documents compte les indices et relevés pas encore consultés, et les entrées nouvelles portent la mention « Nouveau ». Dans les trois dossiers, déplier « Piste » sous un témoignage ou un objet donne un coup de pouce facultatif, également accessible depuis le carnet. Les aides chiffrées reprennent les données visibles du joueur. Le compteur et la jauge suivent les achats de mesures : le décor du stand est remonté après chaque achat. Les textes se trouvent dans [le fichier des indices](public/clues.js) et sont repris dans [le scénario enseignant](conception/scenario-et-bareme.md). Le carnet est synchronisé avec le serveur pour ce joueur, sans effet sur le score ni sur la possibilité de rendre un verdict. Le bouton « Explorer en 2D » du décor propose les mêmes interactions au clavier, y compris sans WebGL. Le son est facultatif : un seul bouton règle l’ambiance, les voix et les effets, et le réglage est gardé d’un écran à l’autre. Les dialogues sont toujours lisibles. Avec le son, les personnages les disent avec des voix préenregistrées, une par personnage ; le radio parle à travers un filtre de poste radio et les voix ont un léger écho au bureau (voir [Voix des personnages](#voix-des-personnages)). Les mesures proviennent d’une simulation statistique. La direction graphique des points est illustrative, seule leur distance est une donnée. En l’absence de WebGL 2, tout le parcours reste jouable en 2D.
- **Export**. Le CSV est en UTF-8 avec marqueur d’ordre des octets, séparateur point-virgule et virgule décimale. Les cellules copiées sont séparées par des tabulations. Le fichier de l’enseignant contient les solutions, les graines et le journal. Ne pas le donner aux élèves pendant la séance.

Pour un essai sans API, lancer `npm run demo`, puis `python3 -m http.server 8090 --bind 127.0.0.1 --directory demo-dist`. Ouvrir http://127.0.0.1:8090/. Ce mode génère localement un dossier statique qui contient les corrigés et utilise le stockage du navigateur. Ne jamais le servir sur le domaine de classe.

## Reprendre une partie sans compte

- **Sur cet appareil**, choisir « Mes parties » depuis le catalogue ou l’accueil du jeu. La liste présente les parties solo et les séances de classe mémorisées avec leur dernier bilan local. Une nouvelle partie solo conserve les précédentes. « Oublier » déconnecte le poste et enlève son accès et les brouillons associés.
- **Sur un autre appareil**, ouvrir « Ma partie · Code de reprise » puis « Afficher mon code ». Copier ou télécharger le code confidentiel, ou scanner le QR code. Sur le même site, ouvrir « Mes parties », saisir le code complet et valider. Le premier groupe contient les six caractères de la séance et les trois autres groupes sont privés. Les tirets et la casse sont facultatifs. Garder le code, le fichier et le QR à l’abri des regards. « Renouveler » révoque les autres postes.
- **Sur un ordinateur partagé**, cocher cette option avant de jouer. Le jeton et les brouillons restent dans l’onglet. Noter le code, puis se déconnecter et fermer l’onglet. Éviter de télécharger un code sur un poste public. Une reprise par code ne mémorise l’accès durablement que sur demande.
- **En cas de perte**, l’enseignant peut ouvrir « Détails » puis « Renouveler le code élève » avant clôture. Couper la projection et communiquer le code en privé. Les anciens postes sont déconnectés. Sans code ni poste autorisé, une partie solo ne peut pas être récupérée.

La première ouverture d’une ancienne partie sur son navigateur d’origine synchronise les brouillons de verdict des dossiers ouverts et les indices accessibles. Les valeurs validées, les tirages et les résultats restent sur le serveur. Attendre la synchronisation en cas de coupure du réseau. Les saisies du tableur externe restent dans le fichier de l’élève.

Les nouveaux solos comptabilisent la présence dans l’onglet visible, avec un signal toutes les 15 secondes et exclusion des interruptions de plus de 30 secondes entre signaux. Les anciennes parties conservent leur calcul de durée. En classe, choisir « Temps de séance » ou « Sans chronomètre » dans « Barème » avant le démarrage.

Le QR est généré dans le navigateur par la [bibliothèque embarquée](public/platform/qrcode.min.js) `qrcode` 1.5.4, compilée depuis `lib/browser.js` au format ESM avec Rolldown, avec ses [licences](public/platform/qrcode-license.txt). Aucun service externe ne reçoit le code. Dix codes personnels erronés de format valide suspendent les nouvelles reprises de la séance durant une minute. Les joueurs déjà connectés continuent à jouer.

## Reprendre une séance sur un autre poste

1. Sur le tableau de bord du premier poste, arrêter la projection puis ouvrir **Accès enseignant** et **Afficher le code**. Noter le code de séance à six caractères et le code confidentiel à douze caractères. Seul le premier peut être communiqué aux élèves. Le second se masque après 30 secondes ou au changement d’onglet.
2. Sur le même site depuis le second poste, ouvrir **Espace enseignant** puis **Reprendre avec mes codes**. Saisir les deux codes. Les tirets et la casse du code confidentiel sont facultatifs. La mémorisation est désactivée par défaut pour une reprise sur un poste partagé.
3. En quittant une salle, choisir **Déconnecter ce poste**. Revenir simplement à l’accueil ne révoque pas l’accès. Pour remplacer un code divulgué et révoquer tous les autres accès enseignants de la séance, choisir **Accès enseignant** puis **Renouveler le code**.

La reprise est possible avant le démarrage, pendant la séance et en lecture seule après clôture, jusqu’à expiration. Elle ne prend aucune place élève. Chaque navigateur reçoit un jeton distinct. Cinq erreurs de code confidentiel suspendent les nouvelles reprises de cette séance pendant une minute. Les postes déjà connectés continuent de fonctionner.

Pour une séance plus ancienne, le premier affichage du code sur le navigateur enseignant d’origine active la reprise. Si aucun navigateur autorisé et aucun code confidentiel ne sont disponibles, le code élève seul ne permet pas de retrouver les droits enseignants. Les accès et les données de ChatGPT et du VPS sont indépendants.

## Énigme de méthode et examens de grade

Les nouvelles parties de la version `2026.12.16-4` commencent chaque dossier par une énigme. L’élève lit les données et saisit le nom du test. Le serveur accepte les graphies usuelles, ignore accents et casse, et donne un indice en cas d’erreur. Les essais sont gratuits. Après trois essais infructueux, l’élève peut demander la réponse à la colonelle : la méthode est révélée et le verdict perd 10 points (règle « Méthode révélée » du barème). La fiche de verdict se débloque après identification ou révélation. Le lexique commun, avec ses notions et les fonctions du tableur, reste consultable et la méthode attendue figure dans le rapport. Le premier dossier ne demande toujours aucune p-valeur. Le QCM sur son interprétation utilise un autre registre.

Après le verdict, **Passer l’examen** ouvre le bureau de la colonelle. Les réponses se valident une par une. Le serveur attribue 5 points par réussite et 0 en cas d’erreur. Une réponse validée est définitive, y compris si l’enseignant annule le verdict. Le dossier et le bureau permettent de reprendre un examen ou de relire les corrections. Fermer un dossier suspend les questions restantes, le rouvrir permet de continuer. Clore la séance fige les scores. Le temps de classement s’arrête après les trois verdicts et les quinze réponses ou à la clôture. Les erreurs aux QCM ne comptent pas parmi les erreurs de décision.

Les examens ajoutent au maximum 75 points aux 258 points des dossiers avec le barème initial et la réserve intacte. Les seuils de grade par défaut sont de 0, 55, 110, 165, 220 et 275 points. L’enseignant peut les modifier avant le démarrage. Le classement affiche le suivi des QCM, les détails individuels et le CSV incluent les réponses validées et le nombre d’essais de méthode. Les anciennes parties conservent leurs règles. Créer une nouvelle partie ou une nouvelle séance pour bénéficier de ces activités.

### Modifier la banque

Le fichier de référence utilisé par le jeu est [engine/activities/qcm.json](engine/activities/qcm.json). Les 16 questions du document initial ont été adaptées pour éviter les renvois aux lettres après mélange. Les questions Q17 et Q18 complètent le dossier 3. Pour ajouter une variante, dupliquer un objet avec un identifiant unique, conserver le numéro de dossier (1 à 3) et le groupe visé (1 à 5), modifier les quatre choix distincts, la lettre de la bonne réponse et l’explication. Garder au moins une question par groupe. Dans le dossier 2, les variantes sont Q6/Q7, Q8/Q11 et Q9/Q12, suivies de Q10 et Q13.

Exécuter `npm test` puis reconstruire et redéployer le jeu. Le serveur choisit une variante de chacun des cinq groupes par dossier à la création de la séance et mélange les choix pour chaque élève. Les parties existantes gardent leur tirage, même si la banque change. Les corrigés restent côté serveur jusqu’à la validation, sauf dans la démo autonome. Lors d’une mise à jour, actualiser la date de version dans le pied de page de `public/ui.js` et ajouter une entrée au [CHANGELOG](CHANGELOG.md).

## Atelier pédagogique local

Depuis le répertoire du jeu, lancer `npm run preview` puis ouvrir [l’atelier](http://127.0.0.1:3210/). Le menu propose les six situations des trois [dossiers TeX](exercices/README.md) au seuil de 5 %. Sélectionner une situation, consulter les pistes, saisir les réponses et déplier le corrigé numérique. Les démonstrations complètes restent dans les sources TeX.

L’atelier ne crée ni séance ni base de données. Le serveur écoute uniquement sur `127.0.0.1` et transmet les modules de correction au navigateur. Garder cet outil sur le poste de développement. Le serveur de classe ne distribue ni l’atelier, ni les sources TeX, ni ces modules.

## Modèle et vérifications

- **Activité.** [Le contrat commun](engine/activities/activity.js) complète les modules [pertes](engine/activities/losses.js), [Dumont](engine/activities/batch.js) et [radar](engine/activities/radar.js). `generate({seed, alpha})` produit un tirage privé. `describe(data, n)` prépare les données visibles et la fiche publique. `evaluate(data, n, saisie)` contrôle les champs puis retourne les erreurs de calcul et les critères de réussite. Seul Dumont utilise `n`, la taille autorisée par le scénario. Les types de réponse sont définis dans [answers.js](engine/answers.js).
- **Scénario.** [Les règles](engine/scenario/rules.js) traduisent les critères en points, gèrent les achats et déterminent les grades. [Le plan des examens](engine/scenario/exams.js) regroupe les questions de [la banque](engine/activities/qcm.json). [Le point d’entrée](engine/game.js) assemble le scénario. [Le moteur de séance](engine/platform/game.js) contrôle les droits. Les actions [joueur](engine/scenario/player.js) et [enseignant](engine/scenario/teacher.js) modifient la partie. [La vue](engine/scenario/view.js) décide quand révéler le corrigé. Les réponses et le barème restent compatibles avec les sauvegardes. Une fiche est reconstruite à la lecture, sans l’enregistrer en base.
- **Sauvegardes.** Le [format](../docs/architecture.md#faire-évoluer-une-sauvegarde) identifie l’enquête, son schéma et son scénario. Les anciennes lignes reconnues restent lisibles. Le [descriptif des étapes](public/game/progress.js) conserve les clés existantes des dossiers et du bureau.
- **Rendu.** [Les composants communs](public/forms.js) affichent les groupes de champs et les tableaux et lisent les saisies. [Les pistes](public/hints.js) exploitent les observations publiques. [Les témoins et les objets](public/clues.js) déclenchent les pistes en 2D et en 3D. Leur table `holders` indique qui remet chaque tableau de la fiche. [Le décor](public/views/exploration.js) s’affiche dans la page et reste monté entre deux rendus tant que le lieu, le mode et ce qu’il montre ne changent pas. Le [récit](public/story.js), le [lexique](public/lexicon.js) et la [jauge de Dumont](public/sample.js) ont leurs propres modules.
- **Contrôles.** `npm test` vérifie le moteur et les correspondances TeX. `npm run test:browser` nécessite Playwright et Chromium installés dans le dépôt. Il teste l’atelier, les trois verdicts en classe, la reprise, un achat, un QCM, le CSV, le brouillon solo et les 25 interactions des scènes, dont le repli sans WebGL. Les séances de test utilisent une base en mémoire.

### Modifier un lieu ou une interaction

Le [guide général](../README.md#créer-une-scène-interactive) présente le contrat d’une scène et un exemple de construction. Le [registre des lieux](public/game/places.js) associe le bureau, la cour, le stand et la station à leurs entrées et à leurs modules graphiques. [Le montage](public/scene.js) assemble les primitives, les personnages et les lumières. L’examen reprend la caméra de portrait du bureau.

- Pour déplacer un témoin ou un objet d’un dossier, changer sa place dans `sites`, dans [le plan de la base](public/game/layout.js), ainsi que la caméra du lieu si besoin, et conserver sa clé dans le carnet. Il est construit avec la base dans [le rendu](public/game/scenes/base.js), à part et cliquable dans son dossier. Actualiser la position de clic dans [les tests](tests/spots.js). Le bureau de la colonelle garde son [décor](public/game/scenes/office.js).
- Pour modifier la base de la patrouille, partir de [son plan](public/game/layout.js) : bâtiments, obstacles, relief de la colline et allées du guidage. La marche et [le rendu](public/game/scenes/base.js) lisent les mêmes données. Les détenteurs des dossiers sont placés dans [la patrouille](public/game/patrol.js). Le décor fixe est fusionné par matériau à la construction : un élément animé ou cliquable doit rester hors du groupe fusionné. `node --test tests/patrol.test.js` vérifie que chaque poste reste atteignable en moins de 20 s, sans traverser de mur.
- Pour changer l’effet d’une sélection, modifier [la vue d’exploration](public/views/exploration.js) et vérifier le comportement au clic, au toucher et au clavier. Le navigateur synchronise les découvertes par joueur et par lieu avec le serveur.
- Pour modifier un écran, partir des [vues](public/views/) et des [composants](public/components/). [Le point d’entrée](public/ui.js) relie les [contrôleurs](public/controllers/) d’accès, de suivi de séance, du joueur et de l’enseignant. Le serveur indexe les fichiers publics dans leurs sous-dossiers. Garder les corrigés et les données privées hors de `public/`.

Avant de changer le rendu, [enregistrer les captures de référence](../README.md#comparer-le-rendu-avant-et-après-une-modification). Le test compare les quatre lieux, les listes, les carnets, les trois tailles d’échantillon, l’accueil et le portrait de l’examen. Exécuter également `npm test` et `npm run test:browser`.

### Ajouter ou modifier une activité

1. Rédiger l’exercice et son corrigé au format OpenYourMath. Déclarer son UUID, ses graines, son seuil éventuel et la correspondance des questions dans [le registre](exercices/references.json). Garder un exemple vérifiable pour chaque issue importante.
2. Implémenter le tirage, les champs, les options, la description et les critères dans `engine/activities/`. Une activité ne charge ni le scénario ni le navigateur. Les clés des champs relient le corrigé, les libellés, les choix et les groupes affichés. [Le test d’algèbre](tests/activities.test.js) montre un exemple minimal sans notion de seuil ni de grade.
3. Vérifier l’activité dans [l’atelier](tools/preview-client.js) et ajouter un recalcul indépendant dans [les tests des exercices](tests/exercices.test.js). Pour un domaine supplémentaire, déclarer ses modules dans la liste des fichiers autorisés de [l’atelier local](tools/preview.js).
4. Pour l’intégrer à cette enquête, l’associer à un numéro stable dans [le registre des dossiers](engine/cases/index.js), définir sa politique de score et ses groupes de QCM, puis ajouter son habillage, ses indices et sa scène. Conserver les numéros et clés des parties sauvegardées.

### Tirages et reproductibilité

- Le serveur attribue à chaque élève une graine par dossier, composée du code, de l’identifiant du joueur et d’un aléa privé. Il enregistre la graine et les données. Renommer le joueur conserve le tirage. Pour rejouer le dossier `i`, utiliser `cases[i].generate({ seed })` avec [le registre des dossiers](engine/cases/index.js). Conserver la graine complète, y compris le suffixe des anciennes séances. Le choix du dossier est indépendant de cette chaîne.
- Le [guide général](../README.md#générer-des-valeurs-reproductibles) décrit les fonctions de tirage et les précautions à prendre avant de modifier l’ordre des appels. Exécuter `node --test tests/random.test.js` pour comparer les trois activités aux empreintes historiques.
- Le seuil de risque α d’un dossier est tiré parmi `params.alphas` avec une graine dérivée (`<graine>/seuil`) : 5 % ou 1 % aux dossiers 1 et 3, toujours 5 % au dossier 2. Celui-ci reste fixe parce que sa ligne « Qualité réelle du lot » dépend de la puissance, qui tombe de 53 à 25 % à 1 % avec 20 mesures : un élève tiré à 1 % perdrait en moyenne une douzaine de points à travail égal. Aux dossiers 1 et 3, le seuil ne change pas l’espérance de points : le tirage du dossier 1 exige un rejet des deux tableaux au seuil choisi, et le dossier 3 garantit une p-valeur inférieure à 1 % ou supérieure à 20 %. Les données ne dépendent du seuil qu’au dossier 1. Un dossier enregistré sans seuil, ouvert avant cette règle, reste à 5 %. `cases[i].generate({ seed, alpha: 0.05 })` impose le seuil des exercices imprimés. Le tableau de bord et l’export CSV indiquent le seuil de chaque dossier.
- Dossier 1. Les 400 observations alimentent deux tableaux liés. Pour chaque tableau, la fiche demande le khi deux, les degrés de liberté et la décision au seuil du dossier. Le tirage garantit que le premier tableau rejette l’indépendance à ce seuil. Les p-valeurs servent uniquement au contrôle interne du tirage. Chaque tirage vérifie les effectifs théoriques, les deux rejets et la supériorité du second khi deux. Les tests établissent des associations. L’explication causale vient de la simulation. Les tableaux ne suffisent donc pas à retenir l’accusation.
- Dossier 2. Intervalle bilatéral de Student sur les 20 premières mesures, puis test à droite sur toutes les mesures acquises. Puissance simulée avec moyenne 13 et écart-type 2,5, sur 200 000 réplications par taille : 53,1 %, 68,8 % et 80,0 % au seuil de 5 %, 25,3 %, 40,5 % et 54,7 % au seuil de 1 %, pour 20, 30 et 40 mesures. Le seuil du dossier reste 5 % ; les valeurs à 1 % justifient ce choix. Le test de `tests/game.test.js` vérifie les puissances aux deux seuils, et 92 % pour 60 mesures à 5 %, taille qui sert seulement au contrôle. La dernière taille sert exclusivement au contrôle. Une décision statistiquement cohérente garde ses points de méthode, même si la vérité cachée la contredit. Seul le test final est noté. Choisir la taille avant de tester évite de répéter le test jusqu’au premier résultat significatif, une pratique qui augmente le risque de faux positif. Après le verdict, le rapport compare les p-valeurs des tailles acquises et la puissance théorique estimée, y compris si la p-valeur remonte.
- Dossier 3. Les deux scénarios sont équiprobables avant conditionnement. Le tirage garantit une p-valeur inférieure à 1 % ou supérieure à 20 % avec un pic d’au moins 28.
- `npm test` vérifie les lois, 2 000 tirages de chaque enquête, le barème, les accès, les égalités, la reprise et la clôture. Un test connecte 40 élèves en parallèle, accueille un élève supplémentaire en cours de jeu, valide les 40 verdicts simultanément, puis vérifie la classe, les points et les achats après redémarrage. Les tests utilisent une base temporaire.
- Les scènes chargent Three.js r180 uniquement à la demande. Les ressources embarquées incluent les licences de Three.js, Lucide et Barlow. Aucun CDN n’est nécessaire.
- La colonelle du bureau est un [modèle glTF](public/models/colonelle.gltf) animé (repos, dossier tendu au clic, salut), chargé par le `GLTFLoader` de Three.js r180 copié dans [engine/vendor](public/engine/vendor). La figure en blocs reste affichée tant que le modèle charge, ou s’il manque. Un cylindre invisible sert de cible au clic, car les surfaces cliquables sont relevées avant la fin du chargement. Le modèle pèse 4,3 Mo (texture WebP de 2048 px) et ajoute environ 74 000 triangles au bureau. Sa fabrication est décrite dans [le dossier du prototype](conception/prototypes/personnages/README.md).

## Équilibrage du dossier 2

À partir de la version `2026.12.16-2`, les nouvelles parties disposent par défaut de 8 points de réserve et chaque tranche de 10 mesures coûte 4 points. Le barème des parties existantes reste enregistré avec la séance. L’enseignant peut régler ces valeurs avant le démarrage.

Exécuter `node tests/bareme.js` pour comparer les mêmes 100 000 lots simulés aux trois tailles fixées à l’avance. Le calcul suppose une méthode correcte, une bonne réponse à la question sur la taille et aucune reprise. Une décision conforme à la réalité rapporte 30 points et une décision contraire coûte 30 points. L’écart entre les deux est donc de 60 points.

| Mesures | Décisions conformes à la réalité | Ancien score moyen | Nouveau score moyen |
| --- | ---: | ---: | ---: |
| 20 | 64,9 % | 98,9 | 76,9 |
| 30 | 76,8 % | 91,1 | 80,1 |
| 40 | 85,1 % | 81,1 | 81,1 |

Ce tableau vaut au seuil de 5 %, celui du dossier. Pour mémoire, `node tests/bareme.js` affiche aussi le seuil de 1 % : 64,4, 67,3 et 69,6 points pour 20, 30 et 40 mesures, soit une douzaine de points de moins, ce qui exclut de faire varier le seuil de ce dossier. À 5 %, la première tranche rapporte environ 3,2 points en moyenne et la seconde 1 point (2,9 et 2,3 à 1 %), après déduction des coûts. Une tranche n’est donc pas systématiquement bénéfique. Entre 20 et 30 mesures, la p-valeur augmente dans 36,7 % des séries. Ces proportions portent sur le mélange de lots du jeu, environ 75 % de lots non conformes et 25 % de lots conformes. Elles sont distinctes de la puissance calculée pour une moyenne de 13 cm.

## Données et limites du pilote

Les accès sont distincts pour chaque rôle. Utiliser un poste enseignant distinct de ceux des élèves. Un pseudonyme déjà attribué requiert le jeton du poste ou le code personnel de reprise, quelle que soit la durée d’absence. Privilégier des pseudonymes. La création de séances est ouverte. Toute personne disposant du lien peut créer sa propre séance. Pour un usage plus large, envisager une authentification des enseignants et une limite de créations.

Les séances closes sont verrouillées et consultables pendant 30 jours. Le serveur local purge les données expirées au démarrage puis toutes les heures. Sur ChatGPT, l’expiration bloque la lecture et la prochaine création purge les lignes expirées. Le solo expire après 30 jours sans écriture. Clore les séances de classe inutilisées. Le délai ne s’applique pas aux fichiers exportés, aux sauvegardes ni aux jetons et brouillons locaux. Gérer leur suppression séparément.

## Préparer une livraison indépendante

Suivre la [procédure commune de publication](../README.md#publier-une-mise-à-jour-des-jeux) pour synchroniser GitHub, la forge et le dépôt du VPS, puis installer les images testées.

La première version installée le 16 décembre 2026 porte l’étiquette `2026.12.16-1`. Le jeu utilise le répertoire `~/enquete-base` sur le VPS, le réseau `openyourmath-v2_default` et le volume `enquete-base_donnees`. La configuration initiale du proxy a été conservée dans `~/enquete-base/deploy/backups/Caddyfile.before-2026.12.16-1`. La première installation ne dispose pas d’une image antérieure. Pour retirer le jeu, supprimer uniquement le bloc jeu.openyourmath.org, valider et recharger Caddy, puis arrêter le service du jeu sans supprimer le volume.

La procédure de mise à jour suppose un réseau Caddy Docker existant, un DNS pour le sous-domaine choisi et une machine cible de même architecture que l’image testée. Les commandes partent du dossier du jeu. Utiliser des étiquettes de version distinctes, sans écraser l’image précédente.

```sh
npm test
docker build -f deploy/Dockerfile -t enquete-base:v1 .
docker run --rm -p 127.0.0.1:3200:3200 --memory=256m --cpus=0.50 enquete-base:v1
```

Ouvrir http://127.0.0.1:3200/enquete-statistique/ et valider le parcours dans le navigateur, puis arrêter le conteneur de test. Transporter uniquement l’image testée, les scripts et le fichier Compose, par le canal d’administration habituel. Conserver un répertoire indépendant sur le VPS, ici `~/enquete-base`, et préserver ses fichiers cachés entre versions.

```sh
docker save enquete-base:v1 -o enquete-v1.tar
# Sur la cible, dans le répertoire du jeu contenant deploy/
docker load -i enquete-v1.tar
export PROXY_NETWORK=openyourmath-v2_default
./deploy/release.sh v1
```

Le nom du réseau est à contrôler sur la cible. Le conteneur utilise un utilisateur dédié (UID 11220), une racine en lecture seule et un volume SQLite distinct. Les limites sont de 256 Mio, un demi-processeur et 64 processus. Le port 3200 est interne au réseau Docker. Le bloc jeu.openyourmath.org du [Caddyfile racine](../../Caddyfile) est le seul à ajouter au proxy après validation du DNS. Il suppose que le catalogue est aussi en service. Vérifier la configuration Caddy complète avant son rechargement à chaud. Contrôler ensuite le HTTPS, le domaine principal, le jeu et la consommation des ressources en charge. Ces vérifications sur le VPS ne sont pas couvertes par les essais locaux.

### Voix des personnages

Les répliques des personnages sont des fichiers MP3 de `public/voices/`, générés avec [Piper](https://github.com/OHF-Voice/piper1-gpl), moteur de synthèse vocale libre qui tourne en local. Ils sont versionnés : le serveur n’a besoin ni de Piper ni de ffmpeg. `public/voices/index.json` relie chaque réplique (`lieu/identifiant`) à son fichier, dont le nom porte une empreinte du texte et de la voix. Sans fichier pour une réplique, le jeu reste silencieux et le texte reste affiché.

Après une modification d’un témoignage dans `public/clues.js` ou de la distribution dans `tools/voices/cast.js`, `npm test` signale les répliques à régénérer. Pour les régénérer :

```bash
node tools/voices/generate.js
```

Le script attend Piper dans `~/.cache/openyourmath/piper` et les voix dans `~/.cache/openyourmath/piper-voices` (variables `PIPER_PYTHON` et `PIPER_VOICES`). Pour les installer :

```bash
python3 -m venv ~/.cache/openyourmath/piper && ~/.cache/openyourmath/piper/bin/pip install piper-tts==1.9.2
```

```bash
~/.cache/openyourmath/piper/bin/python -m piper.download_voices fr_FR-siwis-medium fr_FR-upmc-medium fr_FR-mls-medium --data-dir ~/.cache/openyourmath/piper-voices
```

`node tools/voices/generate.js --audition <répertoire>` écrit une page d’écoute avec trois voix candidates par personnage. Les licences des voix sont dans [public/voices/CREDITS.md](public/voices/CREDITS.md).

## Sauvegarde et retour arrière

```sh
./deploy/backup.sh
./deploy/release.sh rollback
```

La première commande produit un instantané SQLite cohérent dans `deploy/backups/`. Conserver une copie chiffrée hors du serveur, contrôler sa lisibilité et définir une durée de conservation. Chaque mise à jour sauvegarde aussi la base avant de changer d’image. Le retour arrière nécessite une version antérieure déjà installée et présente localement. Il garde le volume courant. Vérifier la compatibilité des schémas avant toute évolution. Pour une restauration de données, arrêter uniquement le service du jeu, conserver une copie du volume courant, restaurer l’instantané dans un volume vierge appartenant à l’UID 11220 et reprendre avec l’image correspondant à cet instantané. Vérifier les scores et les achats avant de rétablir l’accès.

Le test Docker local a changé deux fois d’image dans un réseau temporaire, vérifié l’instantané et retrouvé une séance après retour arrière.
