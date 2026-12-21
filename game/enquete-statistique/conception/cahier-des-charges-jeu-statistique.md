# Cahier des charges : « L'Enquête de la base », jeu de statistique inférentielle

## 1. Contexte et objectif

Un enseignant de statistique souhaite gamifier la fin de son cours pour **8 élèves officiers au maximum**, chacun devant son propre ordinateur. Le jeu fait pratiquer, sous forme d'enquêtes militaires, les notions suivantes :

- intervalle de confiance (théorie de l'estimation) ;
- test sur la moyenne ;
- erreurs de première et de seconde espèce, puissance, choix de la taille d'échantillon (point jugé difficile par les élèves) ;
- test d'adéquation du khi deux (loi uniforme) ;
- test d'indépendance du khi deux.

Principe : chaque élève est un enquêteur. Il reçoit des données **différentes de celles de ses camarades**, fait ses calculs dans un **tableur** (le jeu ne calcule pas à sa place), puis rend son verdict dans le jeu. Il gagne des points, monte en grade, et un classement en direct s'affiche au tableau.

Le jeu doit enseigner un réflexe d'officier : décider avec des données incomplètes, et savoir quand on a assez de preuves pour accuser, ou pour répondre « rien à signaler ».

## 2. Public, contexte d'usage

- 8 joueurs maximum, en simultané, dans une même salle, séance d'environ 1 à 2 heures.
- Un enseignant qui lance la séance, suit l'avancement et anime le débat final.
- Ordinateurs de salle ordinaires (pas de carte graphique dédiée supposée).
- Interface **entièrement en français**.

## 3. Contraintes techniques

- **Application web** jouable dans un navigateur récent, sans installation côté élève.
- Un petit **serveur** (par exemple Node.js avec WebSocket) gère les parties, le classement en direct et la **vérification des réponses côté serveur** (les élèves ne doivent pas pouvoir lire la solution dans le code ou les outils de développement du navigateur).
- Rendu 3D dans le navigateur (par exemple Three.js), style **low poly**, léger : scènes de moins de 50 000 triangles, chargement initial inférieur à 10 secondes sur un réseau de salle.
- Le choix précis de la pile technique est laissé à l'outil de réalisation, tant que ces contraintes sont respectées. Three.js est retenu pour la 3D.
- Fonctionnement attendu en réseau local ou hébergé ; si le serveur est joignable à une adresse, les élèves rejoignent avec un **code de séance**.
- Reconnexion : un élève dont le navigateur se ferme doit pouvoir revenir à sa partie sans perdre ses points.

### Déploiement en deux temps

1. **Essai sur chatgpt.site.** Une première version est publiée sur chatgpt.site pour tester le jeu. Si la plateforme ne permet pas d'exécuter un serveur avec WebSocket, cette version fonctionne en **mode démo** : un seul joueur, génération et vérification dans le navigateur (les solutions y sont donc lisibles), pas de classement partagé. Ce mode démo est acceptable pour l'essai uniquement.
2. **Version de classe sur le VPS de production d'openyourmath.org.** La version complète (serveur, classement en direct, vérification côté serveur, persistance) est déployée sur le même VPS que openyourmath.org, sans le perturber :
   - un **sous-domaine dédié** (par exemple `jeu.openyourmath.org`), derrière le reverse proxy existant, avec HTTPS ;
   - un **processus séparé** (service systemd ou conteneur), sous un **utilisateur système dédié**, dans son propre répertoire, avec son propre port et ses propres données ;
   - **aucune modification** du code, de la base ou de la configuration d'openyourmath.org, à part l'ajout du bloc de reverse proxy pour le sous-domaine ;
   - des **limites de ressources** (mémoire, CPU) pour qu'un problème du jeu ne fasse pas tomber openyourmath.org ;
   - le développement et les tests se font en local ou sur une copie, et **seules des versions testées** sont déployées sur le VPS de production ;
   - une procédure de **déploiement et de retour arrière** documentée dans le README, ainsi qu'une sauvegarde des données de séances.

**Exigence d'architecture.** Pour passer de l'essai à la version de classe sans tout réécrire, la logique du jeu (génération des données, correction, calcul des points) est écrite dans un **module partagé**, indépendant de l'interface et du transport. Ce module tourne dans le navigateur en mode démo et sur le serveur en version de classe. L'interface communique avec lui à travers une seule couche d'accès, que l'on remplace d'un mode à l'autre. Aucune fonction propre à chatgpt.site ne doit être utilisée dans le cœur du jeu.

## 4. Phasage du développement (à respecter)

1. **Phase 1, cœur du jeu sans 3D.** Interface 2D simple et textuelle : dossier, tableaux de données, boutons de copie, formulaire de verdict, calcul des points, grades, classement en direct, tableau de bord enseignant. Le jeu doit être entièrement jouable à ce stade.
2. **Phase 2, habillage 3D.** Les trois lieux et les personnages décrits plus bas, ajoutés par-dessus la phase 1 sans changer les règles.
3. **Phase 3, finitions.** Sons, animations (tampon, tirs, jauge), réglages d'équilibrage.

## 5. Génération des données (exigence centrale)

- Les données de chaque élève et de chaque dossier sont **générées aléatoirement à partir d'une graine** (identifiant de séance + élève + dossier). Deux élèves n'ont jamais les mêmes chiffres, et l'enseignant peut retrouver la solution de n'importe quel élève.
- Le générateur doit **vérifier lui-même** les propriétés statistiques demandées pour chaque dossier (voir plus bas) et régénérer tant qu'elles ne sont pas satisfaites. Les valeurs numériques suggérées sont indicatives : **valider par simulation** (par exemple Monte-Carlo) que les propriétés sont atteintes.
- Les effectifs théoriques des tests du khi deux doivent être **supérieurs ou égaux à 5**.
- Le seuil de risque est partout **5 %**.

## 6. Mécanique commune à tous les dossiers

Pour chaque dossier :

1. La colonelle présente la mission, dans son bureau.
2. L'élève obtient ses données, affichées sous forme de tableaux, avec :
   - un bouton **« Copier »** qui place les données dans le presse-papiers, séparées par des tabulations, avec option de **virgule décimale** pour les tableurs en version française ;
   - un bouton **« Télécharger en CSV »** (séparateur point-virgule, virgule décimale).
3. L'élève calcule dans son tableur (khi deux, intervalle de confiance, statistique de test, p-valeur).
4. Il revient dans le jeu et remplit sa **fiche de verdict** : les valeurs calculées (le jeu les vérifie avec les tolérances de la section 8bis), la décision, et une question d'enquête.
5. Le jeu **corrige**, affiche les points gagnés et perdus, et montre la réaction de la colonelle (voir section 9) avec une courte explication pédagogique.
6. Un élève peut s'y reprendre une fois sur les calculs numériques, avec une pénalité de **5 points** (voir section 8bis), mais le verdict final (accuser ou non) est définitif.

Les dossiers peuvent être joués dans l'ordre 1, 2, 3. L'enseignant peut les déverrouiller un par un.

## 7. Les trois dossiers

### Dossier 1 : les pertes de matériel (test d'indépendance du khi deux)

**Histoire.** Depuis plusieurs semaines, des radios, des jumelles et des batteries disparaissent pendant les exercices de nuit. La colonelle soupçonne la **deuxième compagnie**.

**Données.** Un registre d'environ 400 exercices de nuit (environ 100 par créneau), chacun avec : compagnie (1, 2 ou 3), créneau horaire (22 h–0 h, 0 h–2 h, 2 h–4 h, 4 h–6 h) et issue (matériel perdu ou non). L'élève reçoit deux tableaux de contingence agrégés :

- **Tableau 1 :** compagnie × issue (perdu / non perdu).
- **Tableau 2 :** créneau horaire × issue.

**Structure cachée (facteur de confusion).** La probabilité de perte dépend **uniquement du créneau** : faible la plupart du temps, nettement plus forte entre 2 h et 4 h (relève de garde). La deuxième compagnie est celle qui assure les gardes de nuit : elle est donc sur-représentée dans les créneaux 0 h–2 h et 2 h–4 h. Conséquence attendue :

- le test du tableau 1 rejette l'indépendance (p inférieure à 5 %), la deuxième compagnie semble coupable ;
- le test du tableau 2 rejette l'indépendance **beaucoup plus fortement** (khi deux nettement supérieur, p très petite) ;
- à créneau fixé, la compagnie n'a pas d'effet.

Paramètres de départ suggérés : probabilité de perte de 3 % sauf 30 % sur 2 h–4 h ; la deuxième compagnie assure environ 80 % des exercices des créneaux 0 h–2 h et 2 h–4 h, et environ 20 % des deux autres ; les compagnies 1 et 3 se partagent le reste à parts égales. Avec ces valeurs, le khi deux attendu est d'environ 7 pour le tableau 1 (seuil 5,99 à 2 degrés de liberté, donc rejet seulement dans une partie des tirages) et d'environ 60 pour le tableau 2. Le générateur régénère jusqu'à obtenir p inférieure à 5 % pour le tableau 1. À calibrer par simulation. Attention : avec des confusions plus faibles ou moins d'exercices, le tableau 1 ne rejette presque jamais, et le piège du dossier disparaît.

**Fiche de verdict.**

- Pour chaque tableau : khi deux, degrés de liberté, p-valeur, décision (dépendant ou indépendant).
- Question d'enquête : « Quelle est la vraie cause des pertes ? » (la compagnie / le créneau horaire / le hasard). La bonne réponse est le créneau horaire.
- Verdict final : accuser la deuxième compagnie, ou la disculper.

**Indice narratif.** Le registre mentionne, dans une fiche de service, que la deuxième compagnie assure les gardes de nuit. Le jeune sergent peut lâcher « Curieux, toutes les pertes tombent après minuit » mais se trompe parfois de coupable (voir personnages).

**Notions travaillées.** Tableau de contingence, effectifs théoriques, khi deux, degrés de liberté, p-valeur, corrélation et causalité, facteur de confusion.

### Dossier 2 : Dumont Armement (intervalle de confiance, test sur la moyenne, puissance)

**Histoire.** La société Dumont Armement livre des lots de cartouches d'entraînement. Le cahier des charges impose un **écart moyen au centre de la cible inférieur ou égal à 12 cm à 100 m**. La colonelle dit : « J'ai un doute sur le dernier lot. Le fournisseur jure qu'il est bon, mais le sergent trouve les tirs un peu larges. »

**Données.** L'élève tire des cartouches sur une cible à 100 m. Chaque tir produit un **écart au centre en centimètres**, tiré d'une loi normale tronquée à zéro (écart-type de départ suggéré : 2,5 cm). La valeur réelle du lot est cachée :

- avec une forte probabilité (environ 75 %), le lot est **mauvais** avec une vraie moyenne de **13 cm** ;
- sinon (environ 25 %), le lot est **bon** (vraie moyenne de 11 cm), pour que tirer davantage soit parfois du gaspillage.

**Budget de tirs.**

- 20 tirs gratuits au départ.
- Chaque paquet supplémentaire de 10 tirs coûte des points. Le budget d'enquête est fixé pour permettre **au plus 2 paquets, soit 40 tirs au total**, pas 60. Valeurs de départ suggérées : budget d'enquête de 30 points, 15 points le paquet de 10 tirs.
- Le budget d'enquête est une **réserve distincte du score**, attribuée au début du dossier 2. Les points de cette réserve non dépensés à la fin du dossier sont **ajoutés au score** ; les points dépensés sont perdus. Le score total ne descend jamais sous 0.
- Les tirs supplémentaires sont **déterminés par la graine** : le n-ième tir est toujours le même pour un élève donné. Chaque achat est **enregistré côté serveur** ; recharger la page ne redonne pas les tirs et ne rembourse rien.
- Une **jauge de puissance** se remplit à mesure que l'échantillon grandit. Calibrer par simulation sur un test de Student unilatéral à 5 % pour que la puissance soit d'environ 55 % à 20 tirs, 80 % à 40 tirs et 90 % ou plus à 60 tirs (ordre de grandeur, à vérifier).

**Déroulement.**

1. Avec les 20 tirs gratuits, l'élève calcule un **intervalle de confiance à 95 %** sur la moyenne. Il constate que l'intervalle est large et qu'il ne peut pas conclure avec certitude. Cet intervalle bilatéral sert à explorer ; la décision se prend avec le test unilatéral de l'étape 3. L'explication de fin de dossier rappelle qu'un intervalle bilatéral à 95 % correspond à un test unilatéral à 2,5 %, et non à 5 %.
2. Il décide : trancher tout de suite en acceptant le risque, ou acheter des paquets de tirs.
3. Il fait le **test sur la moyenne** (H0 : la moyenne est inférieure ou égale à 12 cm contre H1 : elle est supérieure) et rend son verdict : **accepter ou refuser le lot**.
4. Le jeu révèle la vérité : lot bon ou mauvais. L'élève voit s'il a commis une **erreur de première espèce** (refuser un bon lot) ou de **seconde espèce** (accepter un mauvais lot).

**Fiche de verdict.** Bornes de l'intervalle de confiance, statistique de test, p-valeur, décision (accepter ou refuser), puis une question d'enquête sur la taille d'échantillon (« Pourquoi 20 tirs ne suffisaient-ils pas à voir la différence ? »).

**Notions travaillées.** Intervalle de confiance et sa largeur selon n, test sur la moyenne, erreurs de première et seconde espèce, puissance, choix de la taille d'échantillon.

### Dossier 3 : les alertes radar (test d'adéquation du khi deux)

**Histoire.** La base reçoit des alertes radar. Le manuel affirme qu'elles sont **réparties uniformément sur les 24 heures**. Le sergent soupçonne qu'une partie sont de **fausses alertes** causées par une interférence à heure fixe ; l'analyste demande d'abord de vérifier le journal entier.

**Données.** Environ 120 alertes, comptées par **6 tranches de 4 heures** (effectif attendu de 20 par tranche sous l'hypothèse uniforme). Deux cas, tirés au hasard pour chaque élève (environ 50/50) :

- **Cas A, interférence réelle.** Une tranche est nettement sur-représentée (par exemple 40 au lieu de 20). Le générateur régénère jusqu'à obtenir **p inférieure à 1 %**.
- **Cas B, simple hasard.** L'allure est uniforme avec un petit pic visible dans une tranche (au moins 1,4 fois l'effectif attendu), mais le test **ne rejette pas** l'hypothèse. Le générateur régénère jusqu'à obtenir **p supérieure à 20 %**.

**Fiche de verdict.** Khi deux, degrés de liberté (5), p-valeur, décision (loi uniforme rejetée ou non), et dans le cas rejeté la **tranche qui contribue le plus** au khi deux. Option de réponse explicite : **« Rien à signaler »**.

**Piège pédagogique.** Dans le cas B, l'élève doit résister à l'envie de voir un coupable partout. Ce dossier contraste avec le dossier 1, où il y avait un facteur caché réel.

**Notions travaillées.** Loi uniforme, effectifs observés et attendus, contribution de chaque classe, décision au seuil de 5 %, savoir ne pas conclure.

## 8. Points, grades et classement

**Barème de départ (paramétrable par l'enseignant).**

| Dossier | Bon verdict | Bonus enquêteur | Pénalité |
|---|---|---|---|
| 1 | 40 (décisions correctes sur les deux tableaux) | 40 (cause identifiée : le créneau horaire) | −30 si la mauvaise compagnie est accusée à tort |
| 2 | 40 (calcul et décision cohérents avec les données de l'élève et son test) | 20 (bonne explication de la taille d'échantillon) + 30 si la décision correspond à la vérité cachée du lot | Coût des paquets de tirs achetés (voir budget) ; −30 si la décision contredit la vérité cachée, qu'il s'agisse d'une erreur de première ou de seconde espèce |
| 3 | 40 (décision correcte) | 40 (tranche identifiée en cas A, ou « rien à signaler » en cas B) | −30 pour une fausse accusation en cas B |

Les calculs numériques corrects sont inclus dans le « bon verdict » ; une reprise de calcul coûte 5 points.

**Grades.** Le score total détermine un grade qui monte, affiché à côté du nom : sous-lieutenant, lieutenant, capitaine, commandant, lieutenant-colonel, colonel. Seuils de départ suggérés : 0, 40, 80, 120, 160, 200 points (paramétrables).

**Classement en direct.** Une page dédiée, projetable au tableau, affiche les 8 élèves avec grade, score et avancement, mise à jour en temps réel sans rechargement.

**Mode tribunal (final).** À la fin de la séance, l'enseignant peut ouvrir un mode où le **mieux classé défend son verdict** devant la classe : le dossier, ses chiffres et sa décision sont affichés à l'écran. Option duel : deux élèves reçoivent le même dossier, l'un accuse, l'autre défend, et la p-valeur « tranche ». Ce moment sert à discuter du seuil, de l'effectif, et de la différence entre corrélation et causalité.

## 8bis. Gestion des parties et des points

Toutes les valeurs ci-dessous sont des valeurs par défaut, réglables par l'enseignant.

### Cycle de vie d'une séance

1. **Création.** L'enseignant crée une séance et obtient un **code** (6 caractères). La séance a trois états : *en attente* (les élèves rejoignent), *en cours*, *terminée*.
2. **Entrée des élèves.** L'élève saisit le code et son **nom** (unique dans la séance, 8 joueurs maximum). Le serveur lui remet un **jeton** conservé dans le navigateur : en cas de fermeture ou de plantage, il retrouve sa partie et ses points avec le même jeton, ou en ressaisissant son nom. Un nom déjà pris par un joueur connecté est refusé.
3. **Arrivées tardives.** Un élève peut rejoindre une séance *en cours*, au dossier actuellement déverrouillé. Les dossiers déjà terminés par les autres lui restent accessibles tant qu'ils sont déverrouillés.
4. **Absents.** Un élève absent n'apparaît pas au classement, ou apparaît à 0 point si l'enseignant l'a ajouté.
5. **Clôture.** À la clôture, les scores sont **figés**, aucun verdict n'est plus accepté, l'enseignant peut exporter le CSV et lancer le mode tribunal. Une séance terminée reste consultable (lecture seule) pendant 30 jours, puis est supprimée.

### Persistance

- L'état de chaque séance (joueurs, graines, achats de tirs, verdicts, points) est **écrit sur disque** à chaque événement (fichier JSON ou base SQLite, au choix de l'outil). Un redémarrage du serveur en pleine séance ne fait perdre aucun point.
- Seules les données de la séance sont conservées. Aucune donnée personnelle autre que le nom saisi.

### Règles de points

- **Définition de « bon verdict ».** Les points de calcul et de décision sont accordés si les valeurs et la décision sont **cohérentes avec les données de l'élève et la bonne méthode de test**. Un élève qui fait tout juste mais tombe sur une erreur de seconde espèce au dossier 2 garde ces points. La vérité cachée du lot ne joue que sur le bonus et la pénalité propres au dossier 2 (voir barème).
- **Tolérances** pour la vérification des valeurs : khi deux ±0,05 ; p-valeur ±0,01 ; bornes d'intervalle de confiance ±0,05 cm ; statistique de test ±0,05 ; degrés de liberté exacts.
- **Reprise de calcul.** Une seule reprise par dossier, **−5 points**. Pas de reprise sur la décision finale.
- **Plancher.** Le score total ne descend jamais sous 0.
- **Classement.** Tri par score décroissant. Égalités départagées par le nombre d'erreurs de décision (le moins d'erreurs gagne), puis par le temps total passé (le moins long gagne).
- **Anti-triche.** Le serveur refuse un second verdict sur le même dossier, limite les envois (par exemple 1 toutes les 3 secondes) et ne transmet jamais les solutions au navigateur avant le verdict.

### Interventions de l'enseignant

- Corriger manuellement le score d'un élève (avec une note), annuler un verdict (l'élève peut alors refaire le dossier), exclure ou renommer un élève, déverrouiller ou reverrouiller un dossier.
- Chaque intervention est **journalisée** (date, élève, valeur avant et après) et visible dans l'export.

## 9. Environnement visuel et sonore (phase 2)

**Style général.** Low poly, simple et lisible, chiffres toujours bien visibles à l'écran. Deux ambiances : la nuit bleutée (bureau et cour), et une lumière dorée de fin d'après-midi (stand de tir).

### 9.0 La base, monde de la patrouille

Décision D01 du [journal de conception](decisions.md). La patrouille se déroule dans une base militaire clôturée d'environ 95 × 75 m. Le joueur y marche d'un lieu à l'autre. Au lieu d'un dossier, l'enquête se joue dans la base même (décision D20) : la caméra glisse des yeux du joueur au cadrage du lieu, où les témoins et objets du dossier sont posés, puis revient aux yeux du joueur à la sortie. Au P.C., il entre dans le bureau de la colonelle (§ 9.1), en fondu.

- **Place d'armes, point de départ.** Mât des couleurs, P.C. et ailes de l'état-major au sud. Lieu du dossier 1 : le sergent près du mât, le caporal et le radio, une caisse ouverte et vide, une guérite et sa fiche de service, deux camions. Le sergent attend au lieu du dossier en cours.
- **Casernements.** Trois bâtiments en brique à deux niveaux, « Compagnie 1, 2, 3 », bordent la place au nord.
- **Parc auto et magasin.** À l'ouest : hangar ouvert, camions bâchés, magasin avec son quai.
- **Stand de tir.** Au nord-ouest, derrière une allée : abri de tir, merlons de terre, allée de 100 m qui sort de la clôture. Lieu du dossier 2 : la caisse Dumont devant l'abri, près de la camionnette du fournisseur, le compteur de mesures, le graphique des écarts sur deux poteaux et la jauge de puissance.
- **Colline radar.** Au nord-est, une route monte vers une station clôturée : antenne tournante, abri technique, groupe électrogène. Lieu du dossier 3 : l'analyste au portail, la console de veille, l'abri technique (bâtiment de veille) et la parabole.
- **Décor sans enjeu.** Poste de garde et barrière à l'entrée est, ordinaire et infirmerie au sud-ouest, terrain de sport et parcours du combattant au sud-est, château d'eau, clôture et miradors, forêt et lumières d'un village au loin.
- **Orientation.** Panneaux indicateurs aux sorties de la place. Les boutons de lieu conduisent le joueur par les allées (D02).
- **Sobriété.** Le décor statique est fusionné par matériau pour limiter les appels de dessin sur les postes de classe.

### 9.1 Le bureau de la colonelle (hub du jeu)

- **Pièce :** rectangulaire, sobre, presque sombre ; murs gris-vert usés, parquet qui brille légèrement.
- **Lumière :** lampe de bureau à abat-jour vert projetant un seul cercle de lumière sur la table ; lueur bleutée venant de la fenêtre.
- **Mobilier et objets :** grande table en bois sombre au centre, où arrivent les dossiers sous forme de chemises cartonnées ; sur la table un encrier, un tampon officiel, une pile de chemises, un petit chevalet au nom de la colonelle, un téléphone noir à l'ancienne ; la colonelle derrière la table, debout ou assise droite ; au mur du fond un drapeau et une grande carte de la base avec des épingles de couleur pour les incidents ; une armoire métallique d'archives que l'on débloque au fil des niveaux ; une fenêtre donnant sur la cour de nuit ; à gauche un tableau d'affichage où apparaissent les tableaux de données et le verdict.
- **Sons :** pendule qui tictaque, bottes de sentinelle dehors, grésillement de radio de temps en temps ; le téléphone sonne pour annoncer un nouveau dossier ; le tampon claque, net, quand l'élève rend son verdict.
- **Rôle :** l'élève y reçoit sa mission et y rend ses verdicts.

### 9.2 La cour de la base, la nuit (dossiers 1 et 3)

Intention d'ambiance des premiers décors. Depuis D20, la cour est la place d'armes de la base (§ 9.0).

- **Ambiance :** trois heures du matin, tout est bleu nuit, longues ombres.
- **Espace :** grand rectangle de béton entouré de bâtiments bas en brique.
- **Lumière :** quatre projecteurs sur des mâts balaient le sol, leurs faisceaux se croisent au centre.
- **Éléments :** un mât avec un drapeau qui claque dans le vent au centre ; à gauche trois camions kaki alignés, bâche fermée ; à droite le poste de garde (petite cabine vitrée à lampe jaune avec une sentinelle) ; sur les murs des panneaux blancs « Compagnie un », « Compagnie deux », « Compagnie trois » pour que l'élève voie d'où vient chaque donnée ; près des camions une caisse ouverte et vide, scène de la disparition du matériel.
- **Sons :** pas lourds sur le béton, vrombissement des projecteurs, chien qui aboie au loin, voix du jeune sergent qui chuchote un indice de temps en temps.

### 9.3 Le stand de tir (dossier 2, Dumont Armement)

Intention d'ambiance des premiers décors. Depuis D20, le stand est celui de la base (§ 9.0) et se joue de nuit, comme toute la base, tant que Q1 n'est pas tranchée.

- **Ambiance :** longue allée à ciel ouvert, fin d'après-midi, lumière dorée qui rase le sol.
- **Éléments :** au premier plan un poste de tir en bois avec une table, une boîte de cartouches « Dumont Armement » et un petit écran affichant le budget de points et le nombre de tirs ; à 100 mètres une grande cible en papier à cercles concentriques, où **chaque tir laisse un impact noir qui s'accumule** (l'élève voit le nuage s'élargir ou se resserrer) ; sur le côté la **jauge de puissance**, grand cadran vertical qui se remplit à chaque série de dix tirs pendant que le compteur de points descend.
- **Sons :** détonation sèche à chaque tir, écho qui roule au loin, le sergent qui commente « Un peu large, mon colonel… ».

### 9.4 Personnages

- **La colonelle :** sévère, parle peu. Elle sert de retour pédagogique. Verdict juste : elle hoche la tête, sobre. Verdict raté : elle reste de marbre et dit seulement « Reprenez le dossier ».
- **Le sergent :** jeune, zélé et bavard. Il lâche des indices (« Curieux, toutes les pertes tombent après minuit ») et peut se tromper de coupable au début, ce qui oblige l'élève à vérifier avec le khi deux plutôt que de le croire.
- **Suspects et témoins :** un seul modèle de soldat décliné en trois ou quatre uniformes, la compagnie se reconnaissant à la couleur du béret, chacun avec une petite réplique (par exemple un caporal nerveux qui jure qu'il dormait, un radio très sûr de lui qui accuse tout le monde).

## 10. Interface et ergonomie

- Une seule langue : le français, avec vocabulaire statistique du cours (khi deux, degrés de liberté, p-valeur, intervalle de confiance, risque de première espèce, puissance).
- Navigation simple : bureau (hub), dossier en cours, fiche de verdict, classement.
- Aide : un lexique accessible à tout moment, sans donner la méthode complète.
- Lisibilité : bon contraste, tailles de police confortables pour une salle de classe, jeu entièrement utilisable au clavier et à la souris.

## 11. Tableau de bord enseignant

Les règles détaillées (séance, persistance, interventions) sont en section 8bis ; cette section liste les écrans attendus.

- Création d'une séance avec **code d'accès** pour les élèves.
- Vue en direct de chaque élève : dossier en cours, points, erreurs.
- Déverrouillage manuel des dossiers.
- Accès à la **solution** de chaque élève (valeurs correctes, graine).
- Réglage du barème, du budget de tirs, des seuils de grades.
- Lancement du **mode tribunal**.
- Export des résultats de la séance (CSV).

## 12. Critères d'acceptation

- Huit élèves peuvent jouer en même temps et le classement se met à jour en direct.
- Deux élèves n'ont jamais les mêmes données, mais chaque jeu de données respecte les propriétés statistiques du dossier (vérifiées automatiquement).
- Les boutons « Copier » et « Télécharger en CSV » produisent des données qui se collent correctement dans Excel ou LibreOffice en version française.
- Dossier 1 : les deux tests rejettent l'indépendance, le tableau 2 donne un khi deux plus grand que le tableau 1, et la solution attendue est « le créneau horaire ».
- Dossier 2 : la puissance observée par simulation est cohérente avec la jauge (environ 55 %, 80 %, 90 % ou plus pour 20, 40, 60 tirs).
- Dossier 3 : le cas A rejette (p inférieure à 1 %), le cas B ne rejette pas (p supérieure à 20 %) avec un pic visible.
- La vérification des réponses se fait côté serveur et la solution n'est pas lisible côté élève.
- Après un redémarrage du serveur en pleine séance, tous les scores et les achats de tirs sont intacts.
- Un élève qui recharge la page retrouve exactement ses données et son budget de tirs ; il ne peut ni rejouer un verdict ni récupérer des points dépensés.
- Deux élèves à égalité de score sont départagés selon la règle de la section 8bis.
- La phase 1 est entièrement jouable sans la 3D.
- Le même module de logique du jeu fonctionne en mode démo (navigateur seul) et en version de classe (serveur).
- Le déploiement sur le VPS ne modifie ni ne ralentit openyourmath.org, et un retour arrière à la version précédente du jeu est possible en une commande.

## 13. Points à préciser plus tard

- Valeurs exactes de points, de pénalités et de seuils de grades après un essai avec de vrais élèves.
- Réglage fin des paramètres de génération après simulation.
- Dossiers supplémentaires (par exemple un fournisseur plus louche, dont les lots varient d'une livraison à l'autre).
- Habillage sonore final et animations.
