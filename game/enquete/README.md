# L’Enquête de la base

[Jouer sur le VPS](https://jeu.openyourmath.org/) · [Essai sur ChatGPT](https://enquete-de-la-base.smaxx73.chatgpt.site/)

[Fiche pédagogique](pedagogie/README.md) · [Énoncés à distribuer](pedagogie/enonces.md) · [Corrigés mathématiques](pedagogie/corriges.md) · [Scénario et barème](conception/scenario-et-bareme.md)

Le jeu est indépendant de l’application SvelteKit. Le bloc dédié à jeu.openyourmath.org dans le Caddyfile racine relie le proxy au conteneur du jeu. Les séances ChatGPT et VPS sont indépendantes. Le site d’essai utilise un Worker avec D1 pour stocker les séances. Ici, le même moteur et la même interface fonctionnent avec Node et SQLite. La vérification des réponses se fait côté serveur dans les deux cas.

## Catalogue séparé et préfixe /enquete/ · 2026.12.18-2

Le catalogue ne fait plus partie de ce serveur. Il vit dans [game/catalogue](../catalogue/) et tourne dans son propre conteneur, `jeu-catalogue`. Le jeu sert désormais toutes ses ressources sous `/enquete/` et son API à `/enquete/api`. Les pages utilisent des adresses relatives. `/enquete` et `/` redirigent vers `/enquete/`. L’ancienne adresse `/api/game` reste acceptée pour les pages ouvertes avant cette version. Le [Caddyfile racine](../../Caddyfile) envoie `/enquete`, `/enquete/*` et `/api/game` au jeu, et le reste du domaine au catalogue.

Les séances, les jetons et le stockage du navigateur restent compatibles. Le préfixe `enquete.v1.` des clés ne change pas.

Pour livrer cette version, respecter l’ordre suivant. Mettre d’abord en service le catalogue (voir [son déploiement](../README.md#déployer-le-catalogue)). Il n’est pas encore routé, donc ce n’est pas visible. Mettre ensuite en service cette version du jeu : tant que Caddy n’a pas changé, la racine du domaine redirige vers le jeu. Enfin, recopier le bloc jeu.openyourmath.org du Caddyfile racine sur le VPS, valider la configuration et recharger Caddy. Pour revenir en arrière, rétablir l’ancien bloc avant de remettre l’ancienne image du jeu.

## Prérequis mathématiques du catalogue · 2026.12.18-1

La fiche de L’Enquête de la base présente les trois domaines à maîtriser avant de jouer (tests statistiques, théorie des estimateurs et intervalles de confiance). Le volet « Prérequis mathématiques » précise les connaissances attendues et les outils à prévoir, sans révéler les tests à identifier.

Pour un futur jeu, adapter le résumé et les descriptions du bloc `<details class="prerequis">` dans [l’accueil du catalogue](../catalogue/site/index.html). Ce bloc se place après le lien du jeu dans le même article afin de pouvoir le déplier sans lancer la partie.

## Effectif des séances · 2026.12.17-3

Le jeu ne fixe plus de plafond au nombre d’élèves par séance. Le compteur enseignant indique le nombre d’inscrits. Chacun a ses données, ses choix, ses points et son ordre de réponses aux QCM. Le classement reste commun. Les séances existantes acceptent aussi les arrivées au-delà de huit élèves.

Les nouveaux participants partagent les textes des questions figés dans la séance. Le serveur lit encore les copies individuelles des anciennes parties. La capacité effective dépend de la taille des séances et des ressources du serveur. Le stockage utilise toujours une ligne par séance. Avant un retour à une version antérieure à cette évolution, tenir compte du nouveau format des copies de QCM. Les anciens moteurs ne savent pas les relire.

## Catalogue et accès direct · 2026.12.17-2

La racine de [jeu.openyourmath.org](https://jeu.openyourmath.org/) affiche le catalogue. Le lien [L’Enquête de la base](https://jeu.openyourmath.org/enquete/) ouvre le jeu directement. Pour revenir au catalogue, utiliser le lien du pied de page ou la marque sur l’accueil du jeu. Rouvrir la fiche dans le même onglet reprend la partie active.

Le catalogue est une page HTML indépendante du moteur. Pour référencer un jeu, ajouter une fiche dans la section « Jeux disponibles » de [l’accueil](../catalogue/site/index.html) avec son lien, son illustration et des identifiants de titre, description et action distincts. La [feuille de style](../catalogue/site/catalogue.css) et la [version web du logo V2](../catalogue/site/game-openyourmath.webp) sont communes aux fiches. Le jeu actuel garde ses ressources et son API sur le même domaine. Sur le site ChatGPT, la page d’accueil et la route du jeu ont chacune leur propre page Vinext.

## Version 2026.12.17-1

Les 18 découvertes des dossiers proposent chacune une piste facultative. Les sept indices du bureau et les aides de la colonelle ont été réécrits. Cette livraison active aussi la reprise enseignant sur le VPS. Les sessions, les scores et les identifiants du carnet restent compatibles. Après une mise à jour, actualiser la page pour voir les nouvelles pistes.

Le [logo GAME OpenYourMath V2](../logo-game-openyourmath-v2.png) est la variante retenue pour la marque. Le jeu conserve son écusson.

## Essayer

Avec Node 24 ou 26, depuis ce répertoire, sans installation de paquets supplémentaires, lancer les commandes suivantes.

```sh
npm test
npm start
```

Ouvrir http://127.0.0.1:3200/enquete/ pour le jeu. Pour voir le catalogue et le jeu ensemble, comme sur le domaine, lancer plutôt `npm start` depuis le [dossier des jeux](../README.md). Pour un réseau de classe de confiance, lancer `HOST=0.0.0.0 PORT=3200 npm start`. Préférer HTTPS pour l’accès au presse-papiers et la confidentialité des jetons. Par défaut, les données restent dans `var/sessions.sqlite`. Le chemin est configurable avec `GAME_DB`.

- **Solo**. Ouvrir le premier dossier, copier les relevés dans un tableur, calculer et rendre un verdict. Les dossiers suivants s’ouvrent après la correction. Les décisions sont figées au premier envoi, même en cas de reprise des calculs.
- **Classe**. Dans « Espace enseignant », créer une séance, régler le barème puis communiquer le code de six caractères. Chaque élève rejoint la séance depuis son propre navigateur, y compris après le démarrage. Démarrer, ouvrir les dossiers à tour de rôle et utiliser « Détails » pour les corrections et les solutions. Le classement s’actualise toutes les trois secondes. Clore avant le tribunal. Pour un duel, choisir un contradicteur qui plaide le verdict opposé sur les mêmes données.
- **Test avec un seul compte**. Sur le site ChatGPT, ouvrir le lien dans deux onglets indépendants, puis utiliser le premier pour la séance et le second pour l’élève. Si l’onglet dupliqué reprend le rôle enseignant, cliquer sur GAME·OPENYOURMATH pour revenir à l’accueil.
- **Mode 3D**. Dans chaque dossier, « Explorer en 3D » ouvre la cour, le stand ou la station radar selon le dossier. « Bureau en 3D » montre la colonelle et les archives. Cliquer ou toucher un personnage ou un objet pour découvrir son indice. Le carnet de chaque lieu ne contient que les indices déjà découverts. Dans les trois dossiers, déplier « Piste » sous un témoignage ou un objet donne un coup de pouce facultatif, également accessible depuis le carnet. Les aides chiffrées reprennent les données visibles du joueur. Le compteur et la jauge suivent les achats de mesures. Les textes se trouvent dans [le fichier des indices](public/clues.js) et sont repris dans [le scénario enseignant](conception/scenario-et-bareme.md). Il est conservé dans ce navigateur pour cette partie et ce joueur, sans effet sur le score ni sur la possibilité de rendre un verdict. Le bouton « Explorer en 2D » propose les mêmes interactions au clavier, y compris sans WebGL. Le son est facultatif. Les dialogues sont toujours lisibles et peuvent être prononcés si une voix française locale est disponible. Les mesures proviennent d’une simulation statistique. La direction graphique des points est illustrative, seule leur distance est une donnée. En l’absence de WebGL 2, tout le parcours reste jouable en 2D.
- **Export**. Le CSV est en UTF-8 avec marqueur d’ordre des octets, séparateur point-virgule et virgule décimale. Les cellules copiées sont séparées par des tabulations. Le fichier de l’enseignant contient les solutions, les graines et le journal. Ne pas le donner aux élèves pendant la séance.

Pour un essai sans API, lancer `npm run demo`, puis `python3 -m http.server 8090 --bind 127.0.0.1 --directory demo-dist`. Ouvrir http://127.0.0.1:8090/. Ce mode génère localement un dossier statique qui contient les corrigés et utilise le stockage du navigateur. Ne jamais le servir sur le domaine de classe.

## Reprendre une séance sur un autre poste

1. Sur le tableau de bord du premier poste, arrêter la projection puis ouvrir **Accès enseignant** et **Afficher le code**. Noter le code de séance à six caractères et le code confidentiel à douze caractères. Seul le premier peut être communiqué aux élèves. Le second se masque après 30 secondes ou au changement d’onglet.
2. Sur le même site depuis le second poste, ouvrir **Espace enseignant** puis **Reprendre avec mes codes**. Saisir les deux codes. Les tirets et la casse du code confidentiel sont facultatifs. La mémorisation est désactivée par défaut pour une reprise sur un poste partagé.
3. En quittant une salle, choisir **Déconnecter ce poste**. Revenir simplement à l’accueil ne révoque pas l’accès. Pour remplacer un code divulgué et révoquer tous les autres accès enseignants de la séance, choisir **Accès enseignant** puis **Renouveler le code**.

La reprise est possible avant le démarrage, pendant la séance et en lecture seule après clôture, jusqu’à expiration. Elle ne prend aucune place élève. Chaque navigateur reçoit un jeton distinct. Cinq erreurs de code confidentiel suspendent les nouvelles reprises de cette séance pendant une minute. Les postes déjà connectés continuent de fonctionner.

Pour une séance plus ancienne, le premier affichage du code sur le navigateur enseignant d’origine active la reprise. Si aucun navigateur autorisé et aucun code confidentiel ne sont disponibles, le code élève seul ne permet pas de retrouver les droits enseignants. Les accès et les données de ChatGPT et du VPS sont indépendants.

## Énigme de méthode et examens de grade

Les nouvelles parties de la version `2026.12.16-4` commencent chaque dossier par une énigme. L’élève lit les données et saisit le nom du test. Le serveur accepte les graphies usuelles, ignore accents et casse, et donne un indice en cas d’erreur. Les essais sont gratuits. La fiche de verdict se débloque après identification. Le lexique commun reste consultable et la méthode attendue figure dans le rapport. Le premier dossier ne demande toujours aucune p-valeur. Le QCM sur son interprétation utilise un autre registre.

Après le verdict, **Passer l’examen** ouvre le bureau de la colonelle. Les réponses se valident une par une. Le serveur attribue 5 points par réussite et 0 en cas d’erreur. Une réponse validée est définitive, y compris si l’enseignant annule le verdict. Le dossier et le bureau permettent de reprendre un examen ou de relire les corrections. Fermer un dossier suspend les questions restantes, le rouvrir permet de continuer. Clore la séance fige les scores. Le temps de classement s’arrête après les trois verdicts et les quinze réponses ou à la clôture. Les erreurs aux QCM ne comptent pas parmi les erreurs de décision.

Les examens ajoutent au maximum 75 points aux 258 points des dossiers avec le barème initial et la réserve intacte. Les seuils de grade par défaut sont de 0, 55, 110, 165, 220 et 275 points. L’enseignant peut les modifier avant le démarrage. Le classement affiche le suivi des QCM, les détails individuels et le CSV incluent les réponses validées et le nombre d’essais de méthode. Les anciennes parties conservent leurs règles. Créer une nouvelle partie ou une nouvelle séance pour bénéficier de ces activités.

### Modifier la banque

Le fichier de référence utilisé par le jeu est [engine/qcm.json](engine/qcm.json). Les 16 questions du document initial ont été adaptées pour éviter les renvois aux lettres après mélange. Les questions Q17 et Q18 complètent le dossier 3. Pour ajouter une variante, dupliquer un objet avec un identifiant unique, conserver le numéro de dossier (1 à 3) et le groupe visé (1 à 5), modifier les quatre choix distincts, la lettre de la bonne réponse et l’explication. Garder au moins une question par groupe. Dans le dossier 2, les variantes sont Q6/Q7, Q8/Q11 et Q9/Q12, suivies de Q10 et Q13.

Exécuter `npm test` puis reconstruire et redéployer le jeu. Le serveur choisit une variante de chacun des cinq groupes par dossier à la création de la séance et mélange les choix pour chaque élève. Les parties existantes gardent leur tirage, même si la banque change. Les corrigés restent côté serveur jusqu’à la validation, sauf dans la démo autonome. Lors d’une mise à jour, actualiser la date de version dans le pied de page de `public/ui.js`.

## Modèle et vérifications

Pour tester les 25 interactions dans une séance locale temporaire, exécuter `node tests/explore.js` depuis ce répertoire avec Playwright et Chromium installés dans le dépôt. Le test utilise une base en mémoire, vérifie le carnet après rechargement et simule un poste sans WebGL.

- `engine/statistics.js` contient le générateur déterministe, les contrôles de tirage et les lois de référence. `engine/game.js` applique les règles. `engine/service.js` sérialise les écritures concurrentes par comparaison du numéro de révision. `public/access.js` est le seul adaptateur utilisé par l’interface pour la partie. Le serveur ne publie que les fichiers présents dans `public`.
- Chaque élève reçoit une graine par dossier comprenant le code, l’identifiant du joueur, un aléa privé et le numéro du dossier. Les données restent stables après une modification du nom. Pour reproduire un dossier, passer sa graine complète à `generate` dans le module statistique.
- Dossier 1. Les 400 observations alimentent deux tableaux liés. Pour chaque tableau, la fiche demande le khi deux, les degrés de liberté et la décision au seuil de 5 %. Les p-valeurs servent uniquement au contrôle interne du tirage. Chaque tirage vérifie les effectifs théoriques, les deux rejets et la supériorité du second khi deux. Les tests établissent des associations. L’explication causale vient de la simulation. Les tableaux ne suffisent donc pas à retenir l’accusation.
- Dossier 2. Intervalle bilatéral de Student sur les 20 premières mesures, puis test à droite sur toutes les mesures acquises. Puissance simulée avec moyenne 13, écart-type 2,5, seuil 5 % et 50 000 réplications par taille. Résultats obtenus de 53,26 %, 69,30 %, 80,01 % et 92,13 % pour 20, 30, 40 et 60 mesures respectivement. La dernière taille sert exclusivement au contrôle. Une décision statistiquement cohérente garde ses points de méthode, même si la vérité cachée la contredit. Seul le test final est noté. Choisir la taille avant de tester évite de répéter le test jusqu’au premier résultat significatif, une pratique qui augmente le risque de faux positif. Après le verdict, le rapport compare les p-valeurs des tailles acquises et la puissance théorique estimée, y compris si la p-valeur remonte.
- Dossier 3. Les deux scénarios sont équiprobables avant conditionnement. Le tirage garantit une p-valeur inférieure à 1 % ou supérieure à 20 % avec un pic d’au moins 28.
- `npm test` vérifie les lois, 2 000 tirages de chaque enquête, le barème, les accès, les égalités, la reprise et la clôture. Un test connecte 40 élèves en parallèle, accueille un élève supplémentaire en cours de jeu, valide les 40 verdicts simultanément, puis vérifie la classe, les points et les achats après redémarrage. Les tests utilisent une base temporaire.
- Les scènes chargent Three.js r180 uniquement à la demande. Les ressources embarquées incluent les licences de Three.js, Lucide et Barlow. Aucun CDN n’est nécessaire.

## Équilibrage du dossier 2

À partir de la version `2026.12.16-2`, les nouvelles parties disposent par défaut de 8 points de réserve et chaque tranche de 10 mesures coûte 4 points. Le barème des parties existantes reste enregistré avec la séance. L’enseignant peut régler ces valeurs avant le démarrage.

Exécuter `node tests/bareme.js` pour comparer les mêmes 100 000 lots simulés aux trois tailles fixées à l’avance. Le calcul suppose une méthode correcte, une bonne réponse à la question sur la taille et aucune reprise. Une décision conforme à la réalité rapporte 30 points et une décision contraire coûte 30 points. L’écart entre les deux est donc de 60 points.

| Mesures | Décisions conformes à la réalité | Ancien score moyen | Nouveau score moyen |
| --- | ---: | ---: | ---: |
| 20 | 64,9 % | 98,9 | 76,9 |
| 30 | 76,8 % | 91,1 | 80,1 |
| 40 | 85,1 % | 81,1 | 81,1 |

La première tranche rapporte environ 3,2 points en moyenne et la seconde 1 point, après déduction des coûts. Une tranche n’est donc pas systématiquement bénéfique. Entre 20 et 30 mesures, la p-valeur augmente dans 36,7 % des séries. Ces proportions portent sur le mélange de lots du jeu, environ 75 % de lots non conformes et 25 % de lots conformes. Elles sont distinctes de la puissance calculée pour une moyenne de 13 cm.

## Données et limites du pilote

Le navigateur garde des jetons par rôle et les saisies en cours. La reprise enseignant sur un autre navigateur nécessite le code de séance et le code confidentiel. Utiliser un poste enseignant distinct de ceux des élèves. Un nom déjà connecté est protégé pendant 45 secondes après le dernier signe de présence. Passé ce délai, la reprise par nom seul remplace le jeton précédent. Cette facilité demandée pour la salle de cours ne constitue pas une authentification forte. Privilégier des pseudonymes. La création de séances est ouverte. Toute personne disposant du lien peut créer sa propre séance. Pour un usage plus large, envisager une authentification des enseignants et une limite de créations.

Les séances closes sont verrouillées et consultables pendant 30 jours. Le serveur local purge les données expirées au démarrage puis toutes les heures. Sur ChatGPT, l’expiration bloque la lecture et la prochaine création purge les lignes expirées. Le solo expire après 30 jours sans écriture. Clore les séances de classe inutilisées. Le délai ne s’applique pas aux fichiers exportés, aux sauvegardes ni aux jetons et brouillons locaux. Gérer leur suppression séparément.

## Préparer une livraison indépendante

La première version installée le 16 décembre 2026 porte l’étiquette `2026.12.16-1`. Le jeu utilise le répertoire `~/enquete-base` sur le VPS, le réseau `openyourmath-v2_default` et le volume `enquete-base_donnees`. La configuration initiale du proxy a été conservée dans `~/enquete-base/deploy/backups/Caddyfile.before-2026.12.16-1`. La première installation ne dispose pas d’une image antérieure. Pour retirer le jeu, supprimer uniquement le bloc jeu.openyourmath.org, valider et recharger Caddy, puis arrêter le service du jeu sans supprimer le volume.

La procédure de mise à jour suppose un réseau Caddy Docker existant, un DNS pour le sous-domaine choisi et une machine cible de même architecture que l’image testée. Les commandes partent du dossier du jeu. Utiliser des étiquettes de version distinctes, sans écraser l’image précédente.

```sh
npm test
docker build -f deploy/Dockerfile -t enquete-base:v1 .
docker run --rm -p 127.0.0.1:3200:3200 --memory=256m --cpus=0.50 enquete-base:v1
```

Ouvrir http://127.0.0.1:3200/enquete/ et valider le parcours dans le navigateur, puis arrêter le conteneur de test. Transporter uniquement l’image testée, les scripts et le fichier Compose, par le canal d’administration habituel. Conserver un répertoire indépendant sur le VPS, ici `~/enquete-base`, et préserver ses fichiers cachés entre versions.

```sh
docker save enquete-base:v1 -o enquete-v1.tar
# Sur la cible, dans le répertoire du jeu contenant deploy/
docker load -i enquete-v1.tar
export PROXY_NETWORK=openyourmath-v2_default
./deploy/release.sh v1
```

Le nom du réseau est à contrôler sur la cible. Le conteneur utilise un utilisateur dédié (UID 11220), une racine en lecture seule et un volume SQLite distinct. Les limites sont de 256 Mio, un demi-processeur et 64 processus. Le port 3200 est interne au réseau Docker. Le bloc jeu.openyourmath.org du [Caddyfile racine](../../Caddyfile) est le seul à ajouter au proxy après validation du DNS. Il suppose que le catalogue est aussi en service. Vérifier la configuration Caddy complète avant son rechargement à chaud. Contrôler ensuite le HTTPS, le domaine principal, le jeu et la consommation des ressources en charge. Ces vérifications sur le VPS ne sont pas couvertes par les essais locaux.

### Sauvegarde et retour arrière

```sh
./deploy/backup.sh
./deploy/release.sh rollback
```

La première commande produit un instantané SQLite cohérent dans `deploy/backups/`. Conserver une copie chiffrée hors du serveur, contrôler sa lisibilité et définir une durée de conservation. Chaque mise à jour sauvegarde aussi la base avant de changer d’image. Le retour arrière nécessite une version antérieure déjà installée et présente localement. Il garde le volume courant. Vérifier la compatibilité des schémas avant toute évolution. Pour une restauration de données, arrêter uniquement le service du jeu, conserver une copie du volume courant, restaurer l’instantané dans un volume vierge appartenant à l’UID 11220 et reprendre avec l’image correspondant à cet instantané. Vérifier les scores et les achats avant de rétablir l’accès.

Le test Docker local a changé deux fois d’image dans un réseau temporaire, vérifié l’instantané et retrouvé une séance après retour arrière.
