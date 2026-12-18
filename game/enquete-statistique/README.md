# L’Enquête de la base

[Jouer sur le VPS](https://jeu.openyourmath.org/) · [Essai sur ChatGPT](https://enquete-de-la-base.smaxx73.chatgpt.site/)

[Fiche pédagogique](pedagogie/README.md) · [Énoncés à distribuer](pedagogie/enonces.md) · [Corrigés mathématiques](pedagogie/corriges.md) · [Scénario et barème](conception/scenario-et-bareme.md) · [Historique des versions](CHANGELOG.md)

Le jeu est indépendant de l’application SvelteKit. Le bloc dédié à jeu.openyourmath.org dans le Caddyfile racine relie le proxy au conteneur du jeu. Les séances ChatGPT et VPS sont indépendantes. Le site d’essai utilise un Worker avec D1 pour stocker les séances. Ici, le même moteur et la même interface fonctionnent avec Node et SQLite. La vérification des réponses se fait côté serveur dans les deux cas.

Sur le VPS, le jeu occupe le préfixe `/enquete-statistique/` de jeu.openyourmath.org : pages, ressources et API (`/enquete-statistique/api`). L’ancien préfixe `/enquete/`, utilisé jusqu’à la version 2026.12.18-3, redirige de façon permanente (308) vers le nouveau, API comprise, pour les liens déjà diffusés et les onglets restés ouverts. Dans le dépôt, le jeu se trouve dans `game/enquete-statistique/`. Sur le VPS, l’image, le conteneur, le volume et le répertoire gardent le nom `enquete-base`. Les pages utilisent des adresses relatives. La racine du domaine appartient au [catalogue](../catalogue/), servi par un autre conteneur. Le pied de page et la marque de l’accueil du jeu y ramènent, et rouvrir la fiche dans le même onglet reprend la partie active.

## Essayer

Avec Node 24 ou 26, depuis ce répertoire, sans installation de paquets supplémentaires, lancer les commandes suivantes.

```sh
npm test
npm start
```

Ouvrir http://127.0.0.1:3200/enquete-statistique/ pour le jeu. Pour voir le catalogue et le jeu ensemble, comme sur le domaine, lancer plutôt `npm start` depuis le [dossier des jeux](../README.md). Pour un réseau de classe de confiance, lancer `HOST=0.0.0.0 PORT=3200 npm start`. Préférer HTTPS pour l’accès au presse-papiers et la confidentialité des jetons. Par défaut, les données restent dans `var/sessions.sqlite`. Le chemin est configurable avec `GAME_DB`.

- **Solo**. Ouvrir le premier dossier, copier les relevés dans un tableur, calculer et rendre un verdict. Les dossiers suivants s’ouvrent après la correction. Les décisions sont figées au premier envoi, même en cas de reprise des calculs.
- **Classe**. Dans « Espace enseignant », créer une séance, régler le barème puis communiquer le code de six caractères. Chaque élève rejoint la séance depuis son propre navigateur, y compris après le démarrage. Le nombre d’élèves n’est pas plafonné. Démarrer, ouvrir les dossiers à tour de rôle et utiliser « Détails » pour les corrections et les solutions. Le classement s’actualise toutes les trois secondes. Clore avant le tribunal. Pour un duel, choisir un contradicteur qui plaide le verdict opposé sur les mêmes données.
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

Les nouvelles parties de la version `2026.12.16-4` commencent chaque dossier par une énigme. L’élève lit les données et saisit le nom du test. Le serveur accepte les graphies usuelles, ignore accents et casse, et donne un indice en cas d’erreur. Les essais sont gratuits. Après trois essais infructueux, l’élève peut demander la réponse à la colonelle : la méthode est révélée et le verdict perd 10 points (règle « Méthode révélée » du barème). La fiche de verdict se débloque après identification ou révélation. Le lexique commun, avec ses notions et les fonctions du tableur, reste consultable et la méthode attendue figure dans le rapport. Le premier dossier ne demande toujours aucune p-valeur. Le QCM sur son interprétation utilise un autre registre.

Après le verdict, **Passer l’examen** ouvre le bureau de la colonelle. Les réponses se valident une par une. Le serveur attribue 5 points par réussite et 0 en cas d’erreur. Une réponse validée est définitive, y compris si l’enseignant annule le verdict. Le dossier et le bureau permettent de reprendre un examen ou de relire les corrections. Fermer un dossier suspend les questions restantes, le rouvrir permet de continuer. Clore la séance fige les scores. Le temps de classement s’arrête après les trois verdicts et les quinze réponses ou à la clôture. Les erreurs aux QCM ne comptent pas parmi les erreurs de décision.

Les examens ajoutent au maximum 75 points aux 258 points des dossiers avec le barème initial et la réserve intacte. Les seuils de grade par défaut sont de 0, 55, 110, 165, 220 et 275 points. L’enseignant peut les modifier avant le démarrage. Le classement affiche le suivi des QCM, les détails individuels et le CSV incluent les réponses validées et le nombre d’essais de méthode. Les anciennes parties conservent leurs règles. Créer une nouvelle partie ou une nouvelle séance pour bénéficier de ces activités.

### Modifier la banque

Le fichier de référence utilisé par le jeu est [engine/qcm.json](engine/qcm.json). Les 16 questions du document initial ont été adaptées pour éviter les renvois aux lettres après mélange. Les questions Q17 et Q18 complètent le dossier 3. Pour ajouter une variante, dupliquer un objet avec un identifiant unique, conserver le numéro de dossier (1 à 3) et le groupe visé (1 à 5), modifier les quatre choix distincts, la lettre de la bonne réponse et l’explication. Garder au moins une question par groupe. Dans le dossier 2, les variantes sont Q6/Q7, Q8/Q11 et Q9/Q12, suivies de Q10 et Q13.

Exécuter `npm test` puis reconstruire et redéployer le jeu. Le serveur choisit une variante de chacun des cinq groupes par dossier à la création de la séance et mélange les choix pour chaque élève. Les parties existantes gardent leur tirage, même si la banque change. Les corrigés restent côté serveur jusqu’à la validation, sauf dans la démo autonome. Lors d’une mise à jour, actualiser la date de version dans le pied de page de `public/ui.js` et ajouter une entrée au [CHANGELOG](CHANGELOG.md).

## Modèle et vérifications

Pour tester les 25 interactions dans une séance locale temporaire, exécuter `node tests/explore.js` depuis ce répertoire avec Playwright et Chromium installés dans le dépôt. Le test utilise une base en mémoire, vérifie le carnet après rechargement et simule un poste sans WebGL.

- Le contenu mathématique et le jeu sont séparés.
  - `engine/maths/statistique/` contient les lois de référence (khi deux, Student, normale), les tests usuels et le vocabulaire qui permet de reconnaître le nom d’un test saisi par l’élève. Ce code ne connaît pas le jeu.
  - `engine/cases/` contient un module par dossier : `losses.js`, `batch.js` et `radar.js`. Chacun réunit les paramètres du scénario, dont les seuils α possibles, le tirage et ses contrôles, le corrigé, les champs de la fiche avec leur type de réponse (`fields`), les choix possibles, ce qu’une fiche prouve (`assess`) et la méthode attendue avec ses aides. Seuls les `publicParams` d’un dossier, sans la vérité cachée, partent vers l’interface avec ses données.
  - `engine/game.js` applique les règles du jeu : séances, achats, points et grades. Il convertit en points ce que le dossier dit d’une fiche.
  - `engine/answers.js` définit les types de réponses et leurs règles de correction : nombre à une tolérance près, entier exact, probabilité. `engine/random.js` produit le tirage à graine. Avec `method.js`, ces modules ne supposent aucun domaine mathématique.
  - `engine/method.js` normalise le nom saisi pour l’énigme. `engine/exam.js` et `engine/qcm.json` gèrent les examens. - `engine/service.js` sérialise les écritures concurrentes par comparaison du numéro de révision. `public/access.js` est le seul adaptateur utilisé par l’interface pour la partie. Le serveur ne publie que les fichiers présents dans `public`.
- Chaque élève reçoit une graine par dossier comprenant le code, l’identifiant du joueur, un aléa privé et le numéro du dossier. Les données restent stables après une modification du nom. Pour reproduire un dossier, passer sa graine complète à `generate` dans `engine/cases/index.js`.
- Le seuil de risque α d’un dossier est tiré parmi `params.alphas` avec une graine dérivée (`<graine>/seuil`) : 5 % ou 1 % aux dossiers 1 et 3, toujours 5 % au dossier 2. Celui-ci reste fixe parce que sa ligne « Qualité réelle du lot » dépend de la puissance, qui tombe de 53 à 25 % à 1 % avec 20 mesures : un élève tiré à 1 % perdrait en moyenne une douzaine de points à travail égal. Aux dossiers 1 et 3, le seuil ne change pas l’espérance de points : le tirage du dossier 1 exige un rejet des deux tableaux au seuil choisi, et le dossier 3 garantit une p-valeur inférieure à 1 % ou supérieure à 20 %. Les données ne dépendent du seuil qu’au dossier 1. Un dossier enregistré sans seuil, ouvert avant cette règle, reste à 5 %. `generate(graine, 0.05)` impose un seuil. Le tableau de bord et l’export CSV indiquent le seuil de chaque dossier.
- Dossier 1. Les 400 observations alimentent deux tableaux liés. Pour chaque tableau, la fiche demande le khi deux, les degrés de liberté et la décision au seuil du dossier. Le tirage garantit que le premier tableau rejette l’indépendance à ce seuil. Les p-valeurs servent uniquement au contrôle interne du tirage. Chaque tirage vérifie les effectifs théoriques, les deux rejets et la supériorité du second khi deux. Les tests établissent des associations. L’explication causale vient de la simulation. Les tableaux ne suffisent donc pas à retenir l’accusation.
- Dossier 2. Intervalle bilatéral de Student sur les 20 premières mesures, puis test à droite sur toutes les mesures acquises. Puissance simulée avec moyenne 13 et écart-type 2,5, sur 200 000 réplications par taille : 53,1 %, 68,8 % et 80,0 % au seuil de 5 %, 25,3 %, 40,5 % et 54,7 % au seuil de 1 %, pour 20, 30 et 40 mesures. Le seuil du dossier reste 5 % ; les valeurs à 1 % justifient ce choix. Le test de `tests/game.test.js` vérifie les puissances aux deux seuils, et 92 % pour 60 mesures à 5 %, taille qui sert seulement au contrôle. La dernière taille sert exclusivement au contrôle. Une décision statistiquement cohérente garde ses points de méthode, même si la vérité cachée la contredit. Seul le test final est noté. Choisir la taille avant de tester évite de répéter le test jusqu’au premier résultat significatif, une pratique qui augmente le risque de faux positif. Après le verdict, le rapport compare les p-valeurs des tailles acquises et la puissance théorique estimée, y compris si la p-valeur remonte.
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

Ce tableau vaut au seuil de 5 %, celui du dossier. Pour mémoire, `node tests/bareme.js` affiche aussi le seuil de 1 % : 64,4, 67,3 et 69,6 points pour 20, 30 et 40 mesures, soit une douzaine de points de moins, ce qui exclut de faire varier le seuil de ce dossier. À 5 %, la première tranche rapporte environ 3,2 points en moyenne et la seconde 1 point (2,9 et 2,3 à 1 %), après déduction des coûts. Une tranche n’est donc pas systématiquement bénéfique. Entre 20 et 30 mesures, la p-valeur augmente dans 36,7 % des séries. Ces proportions portent sur le mélange de lots du jeu, environ 75 % de lots non conformes et 25 % de lots conformes. Elles sont distinctes de la puissance calculée pour une moyenne de 13 cm.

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
