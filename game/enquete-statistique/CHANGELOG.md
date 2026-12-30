# Historique des versions de L’Enquête de la base

Chaque version correspond à une image `enquete-base:<version>` installée sur le VPS, de la plus récente à la plus ancienne. Le numéro est la date de livraison suivie d’un rang dans la journée. Les images antérieures restent sur le serveur pour un retour arrière (voir [Sauvegarde et retour arrière](README.md#sauvegarde-et-retour-arrière)). Avant de revenir à une version, lire la rubrique **Retour arrière** des versions plus récentes.

Pour une nouvelle version, ajouter une entrée en tête de ce fichier et mettre à jour la date du pied de page dans [public/ui.js](public/ui.js). Garder dans le [README](README.md) la description du fonctionnement actuel. Ce fichier ne garde que ce qui a changé et les précautions de livraison.

## 2026.12.30-1, 30 décembre 2026

**Les dossiers se jouent dans la base.** Plus de décor séparé : la place d’armes, le stand et la station radar de la patrouille accueillent les témoins et objets de chaque dossier. En parlant au sergent, à la caisse Dumont ou à l’analyste, la caméra glisse des yeux du joueur au cadrage du lieu, puis l’écran du dossier s’ouvre sur la même image ; « Base » ramène la caméra aux yeux du joueur. Le bureau de la colonelle s’ouvre en fondu. Le sergent attend au lieu du dossier en cours. Le stand se joue désormais de nuit. Voir la décision D20.

**Une question subsidiaire sur les conditions du test.** Dans chaque fiche de verdict, une question facultative, repliée à côté du seuil, demande de cocher les conditions que le test suppose : +10 points si la sélection est exacte, sans pénalité. L’enseignant peut régler ces points. Le seuil du dossier figure désormais en tête de la fiche et plus dans les consignes ; la consigne du dossier 1 est reformulée. Voir les décisions D21 et D22.

**Des graphiques dans le rapport de la colonelle.** Après le verdict, un graphique répond à la question du dossier : pertes de la deuxième compagnie prévues d’après ses heures de garde (dossier 1), moyenne face au repère de refus et puissance du test (dossier 2), journées sans anomalie rejouées par milliers (dossier 3). Les réponses attendues sont derrière le bouton « Réponses ». Le barème ne change pas. Le graphique du dossier 1 demande une donnée que les parties commencées avant cette version n’ont pas : leur rapport garde sa forme précédente. Voir la décision D27.

**Un décor qui ne saute plus.** Entre 1367 et 1600 px de large environ, la barre du dossier passait sur deux lignes au second relevé, quand l’objectif devient plus long, et décalait le décor de 46 px sous la souris. L’objectif prend désormais la place libre et la barre garde sa hauteur.

**Une 3D plus proche des illustrations.** La base, les trois lieux des dossiers, le bureau de la colonelle et les personnages sont redessinés : bâtiments de brique à toits et lucarnes, sols et murs à matière peinte, forêt, montagnes, ombres, lampadaires et projecteurs. La nuit prend la teinte de chaque lieu : bleue dans la cour, couchant au stand, verte à la station radar. Le sergent ne cache plus la cible au stand ni ne passe derrière le poteau au radar. Sur un poste sans carte graphique, l’image perd en finesse par paliers pour rester fluide. La première ouverture de la base est un peu plus longue. Voir la décision D28.

**Des défis à durée limitée.** Depuis l’accueil, tout joueur peut créer un défi : durée, dossiers, équipes, code et lien au nom choisi. Le classement est visible de tous. On peut réagir et offrir à un autre joueur le nom du test qu’on a trouvé soi-même, sans pénalité pour lui (décision D23). Un défi se joue tous ensemble, au signal de l’organisateur, ou chacun à son heure, jusqu’à 180 jours ; dans ce cas, le temps ne départage pas les joueurs. Il accueille 200 joueurs. Une aide courte est dans la fenêtre du défi. L’organisateur suit l’avancée de chaque joueur, dossier par dossier (décision D26). Il dispose d’un bilan des réponses, complet à la fin, avec deux exports CSV (décision D25). Pour ce bilan, le serveur garde les derniers noms de test proposés et les valeurs d’avant une reprise. Qui ne mémorise pas sa partie reçoit son code de reprise à l’entrée, et le lien du défi permet de reprendre avec ce code.

**Compatibilité.** Le serveur change avec les défis : la base gagne une table `links`, sans conversion des parties existantes. Après un retour arrière, les défis en cours ne sont plus utilisables. Pour le reste, les clés des indices sont les mêmes, les carnets en cours les gardent. Les verdicts déjà rendus gardent leurs points. Le barème gagne trois réglages (`cond1` à `cond3`, 10 points par défaut), que les séances en cours reçoivent avec leur valeur par défaut. Les captures de référence de la base et des décors sont à réenregistrer.

**Retour arrière.** Aucune donnée n’est modifiée. Revenir à l’image 2026.12.21-1 et recharger les onglets suffit.

## 2026.12.21-1, 21 décembre 2026

**Un écran sans défilement sur ordinateur.** Dans un dossier, une barre mince donne le titre, la mission (bouton « Mission »), le joueur et ses points, et deux onglets séparent le **Terrain**, où le décor remplit l’écran, et l’**Analyse**, où les documents et la fiche de verdict sont côte à côte. « Tous les documents » et « Fiche de verdict » mènent à l’onglet Analyse ; l’onglet choisi est gardé au rechargement. Après le verdict, le rapport de la colonelle occupe toute la largeur sur deux colonnes, et les relevés s’ouvrent dans le porte-documents du décor. La base suit la même barre. Le pied de page est masqué sur ces écrans ; « Jeux », dans l’en-tête, reste la sortie vers le catalogue. Voir la décision D18 du [journal de conception](conception/decisions.md).

**Un carnet, un porte-documents et une barre d’outils comme dans un jeu.** Le carnet de chaque dossier regroupe le lieu du dossier et le bureau ; il s’ouvre, comme le porte-documents, dans un panneau latéral qui laisse voir la fiche ou le décor, y compris dans la patrouille. La barre de l’écran donne l’étape en cours (elle ouvre la mission), les onglets Terrain et Fiche, le carnet et le porte-documents, avec une pastille pour les nouveautés. Raccourcis : C carnet, P porte-documents, M mission, F terrain ou fiche. « Analyse » devient « Fiche », « Documents de l’enquête » devient « Porte-documents » et « Tous les documents » disparaît du dessous du décor. Voir la décision D19 et l’[étude de la vue du joueur](conception/etude-vue-joueur.md).

**Compatibilité.** Aucun changement de données, de serveur ni de barème : les parties en cours reprennent telles quelles, avec leurs carnets (les clés restent celles de chaque lieu). À la reprise, les indices déjà relevés comptent une fois comme nouveaux dans la pastille du carnet : la lecture est mémorisée par onglet du navigateur. Les captures de référence de la base et des décors sont à réenregistrer.

**Retour arrière.** Aucune donnée n’est modifiée. Revenir à l’image 2026.12.20-4 et recharger les onglets suffit.

## 2026.12.20-4, 20 décembre 2026

**Première livraison depuis 2026.12.20-1.** Les versions 2026.12.20-2 et 2026.12.20-3, décrites plus bas, n’ont jamais été installées seules : cette version les inclut.

**La base devient un quartier militaire.** La patrouille ne se limite plus à une cour rectangulaire. Le joueur parcourt une base clôturée d’environ 95 × 75 m, de nuit : place d’armes avec son mât et le P.C. flanqué de l’état-major, trois casernements en brique, parc auto avec hangar et camions, magasin et sa caisse ouverte, stand de tir de 100 m entre deux merlons, colline de la station radar, poste de garde et barrière à l’entrée est, ordinaire, infirmerie, terrain de sport, château d’eau, miradors, forêt, étoiles et lumières d’un village au loin. Une patrouille fait des allers-retours dans l’allée nord. Les détenteurs des dossiers sont à leur lieu : le sergent près du mât, la caisse Dumont devant l’abri de tir, l’analyste au portail de la station, en haut de la colline. Voir la décision D01 du [journal de conception](conception/decisions.md).

**Orientation.** Des panneaux indiquent les directions aux sorties de la place. Un bouton de lieu conduit le joueur par les allées, à 7,2 m/s au lieu de 4,5 m/s en marche libre ; chaque poste est atteint en moins de 20 s. Le bandeau d’objectif indique la direction de la prochaine allée et la distance du trajet. Le joueur glisse le long des murs et la caméra suit le relief de la colline.

**Rendu.** Le décor fixe de la base est fusionné par matériau : environ 220 appels de dessin pour toute la base, dont une enseigne par texture, et environ 30 000 triangles hors modèle de la colonelle. Le plan lointain de la patrouille passe à 200 m ; le ciel et l’horizon suivent le joueur. Les décors des dossiers et le bureau sont inchangés.

**Écran de jeu intégré.** Les commandes et les dialogues passent dans la scène (décisions D04 à D07 du [journal de conception](conception/decisions.md)). Dans un décor, les onglets de lieu sont en haut à gauche ; le porte-documents et le plein écran en haut à droite, avec dessous le carnet, la bascule 2D/3D et le son ; « Base » et « Fiche de verdict » en bas à droite, aussi hors plein écran. La réplique d’un personnage ou d’un objet s’ouvre dans un bandeau en bas du décor, avec la piste et la remise du relevé ; elle se ferme avec ✕ ou Échap et laisse la consigne en rappel. Sous le décor ne restent que « Tous les documents » et « Règles du jeu ». Dans la patrouille, un menu « Lieux » ouvre la liste des postes avec leur état (✓, Fermé) : il reste ouvert en 2D et se referme quand le joueur part ou touche la scène ; l’état et l’aide clavier passent dans la scène, l’aide s’effaçant au premier pas. Un seul bouton de son règle l’ambiance, les voix et les effets ; le son reste réglé d’un écran à l’autre et l’ambiance suit le lieu. Sous 700 px de large, le bandeau et les outils repassent sous la scène, l’onglet inactif et le porte-documents se réduisent à leur icône.

**Voix des personnages.** Les répliques sont des fichiers préenregistrés avec Piper, une voix par personnage : la colonelle, le sergent (la même voix dans les trois lieux), le caporal, le radio et l’analyste (décisions D08 à D10). La synthèse du navigateur est abandonnée : sur Linux, elle passait par eSpeak, robotique et identique pour tous. Le radio parle à travers un filtre de poste radio et les voix ont un léger écho au bureau. Sans fichier, le jeu reste silencieux. Les sept fichiers pèsent environ 350 Ko. Le serveur sert désormais les types `.json` et `.mp3`.

**Textes revus.** Les constats prioritaires de la [revue des textes](conception/revue-des-textes.md) sont appliqués (décisions D11 à D14). Dossier 1 : la fiche de service donne la part des gardes de la deuxième compagnie par créneau, et la piste du radio fait comparer deux créneaux de même équipe ; le créneau devient un facteur explicatif démontrable. Dossier 2 : σ = 2,5 cm est présenté comme une hypothèse d’étalonnage de la jauge, et le débriefing explique pourquoi la taille se fixe avant le relevé. Dossier 3 : la mission attribue le soupçon au sergent et la prudence à l’analyste, et le signalement porte sur la tranche en excès. Le rapport de la colonelle ne dit plus « Reprenez le dossier » quand le verdict est juste. Les constats secondaires suivent (décision D15) : répliques du caporal et du radio précisées et revoisées, planning des couleurs au pied du mât, facteur explicatif rattaché aux tableaux et à la fiche de service, lot de cartouches d’entraînement au dossier 2, « Accepter le lot » distingué d’une preuve de conformité, QCM Q12 alignée sur la jauge (53 %), parabole sans matin ni soir, réplique de la colonelle qui nomme les trois affaires et leurs données, message de la colonelle plus explicite sur le seuil, la comparaison et les arrondis, sans donner la règle de décision, lexique complété (valeur critique, contribution au khi deux, facteurs de la puissance). Le scénario enseignant, la banque de QCM et les exercices CJgF, ge3D et jmUz suivent.

**Compatibilité.** Le serveur, les sauvegardes, les carnets, les tirages et le barème sont inchangés. Le serveur sert en plus les types `.json` et `.mp3`. Les clés d’indices ne changent pas : les carnets en cours gardent leurs indices, avec les nouveaux textes. La position dans la base reste locale à la visite. Les captures de référence de la base et des décors sont à réenregistrer. Livrer les nouveaux modules `public/game/layout.js`, `public/engine/graphics/merge.js` et `public/engine/audio/voices.js`, et le répertoire `public/voices/`.

**Retour arrière.** Aucune donnée n’est modifiée. Revenir à l’image 2026.12.20-1 et recharger les onglets suffit.

## 2026.12.20-3, 20 décembre 2026

**Patrouille plus lisible.** L’invite d’interaction apparaît dans la scène, avec la touche E sur ordinateur et sous le pouce droit sur mobile. À portée d’un poste, le réticule devient doré et un halo marque le détenteur. La scène est ramenée entièrement à l’écran dès le premier déplacement. Le joueur s’arrête à 2,4 m d’un personnage ou d’un objet et glisse autour en longeant la façade. Le bandeau d’objectif tient sur une ligne et ne masque plus l’enseigne. Dans la base, l’onglet « Cour de la base » devient « Patrouille », pour ne plus se confondre avec le poste 01.

**Déplacement.** Un appui bref sur une touche ou une flèche tactile fait un petit pas au lieu d’être ignoré. La patrouille s’affiche à la fréquence de l’écran, les autres décors restent à 25 images par seconde. L’angle de vue horizontal vise 100°, borné en portrait et sur un écran très large : sur mobile, le stand et la station radar entrent dans le champ. Un bouton de lieu tourne la caméra en douceur et conduit le joueur jusqu’au poste. Tourner, reculer, se déplacer latéralement ou glisser sur la scène reprend la main.

**Plein écran et porte-documents.** Sur ordinateur, un bouton passe la patrouille ou le décor du dossier en plein écran ; la page entière passe en plein écran, si bien que les rendus et les fenêtres n’en font pas sortir. Les relevés remis par les témoins se rangent dans un porte-documents posé sur le décor, avec leur copie et leur CSV, la jauge et l’achat de mesures du dossier 2 ; les relevés manquants indiquent leur détenteur. Le panneau des documents sous le décor est conservé.

**Bureau de la colonelle dans la base.** Le bureau devient un bâtiment de la cour, le P.C., derrière le point de départ. La colonelle attend devant sa porte, avec son modèle animé. On y entre à pied ou par le bouton de lieu « 00 · Bureau de la colonelle », comme aux postes des dossiers, et « Retour à la cour » remplace les onglets Patrouille et Bureau : le joueur ressort sur le perron, tourné vers la cour. Le P.C. reste toujours ouvert et devient l’objectif proposé une fois les dossiers rendus. Dans un dossier, l’onglet du bureau est conservé.

**En-tête.** L’en-tête affiche le nom du jeu, « L’Enquête de la base », qui ramène à son accueil, à la place de la marque GAME·OPENYOURMATH avec l’écusson du jeu. À sa gauche, le bouton « Jeux », avec la mascotte de la plateforme, quitte le jeu pour le catalogue depuis toutes les pages ; la progression est envoyée au serveur en quittant la page. Pendant une partie, ce bouton ouvre d’abord la fenêtre « Quitter la partie » : elle explique comment reprendre et propose d’afficher le code personnel de reprise, mis en avant sur un poste partagé, où la partie n’est pas mémorisée. Pour l’enseignant, « Quitter la séance » rappelle le code confidentiel de séance. Si les dernières modifications ne sont pas synchronisées, une confirmation est demandée.

**Cour du dossier 1.** Le mât du drapeau passe dans l’intervalle de gauche et les poteaux d’éclairage du fond au-delà des bâtiments extérieurs : ils ne coupent plus les panneaux des compagnies, même quand la caméra se décale.

**Compatibilité.** Le serveur, les sauvegardes, les carnets et le barème sont inchangés. La position dans la cour reste locale à la visite. Les tests navigateur suivent le nouveau libellé de remise et vérifient le compteur du porte-documents ; la règle de portée et l’angle de vue ont leurs tests unitaires. Livrer `public/components/immersive.js` avec les autres modules clients.

**Retour arrière.** Aucune donnée n’est modifiée. Revenir à l’image précédente et recharger les onglets suffit.

## 2026.12.20-2, 20 décembre 2026

**Le décor devient le lieu principal de l’enquête.** La page du dossier affiche directement la cour, le stand ou la station radar, sans fenêtre séparée. Le bureau de la colonelle est un onglet du même décor, dans chaque dossier et dans la base. Le sergent et le caporal remettent les deux registres du dossier 1, le compteur de mesures les relevés du dossier 2 avec la jauge et l’achat, la console le journal radar du dossier 3. « Tous les documents » ouvre tous les relevés sans exploration. Les indices et les pistes restent facultatifs.

**Compatibilité.** Le serveur, le barème, les achats, les règles de classe, les clés des carnets et les sauvegardes sont inchangés. Les relevés ouverts sont conservés dans le stockage de session de l’onglet. Les tests navigateur ouvrent désormais les documents avant un achat et convertissent les positions des cibles à la taille du décor.

**Retour arrière.** Aucune donnée n’est modifiée. Revenir à l’image précédente et recharger les onglets suffit.

## 2026.12.20-1, 20 décembre 2026

**Consolidation.** La plateforme appelle le scénario de l’enquête et les écrans délèguent les commandes à des contrôleurs distincts. Les sauvegardes identifient le jeu, le schéma et le scénario. Les lignes historiques reconnues reçoivent ces champs lors de la prochaine écriture réussie. Le schéma SQLite et les clés locales sont inchangés. Aucun changement de format incompatible ne doit être livré sans conversion testée. L’exemple d’algèbre utilise une base séparée et reste hors de l’image.

**Séances et reprise sans compte.** « Mes parties » conserve plusieurs solos et les accès de classe. Un code personnel, disponible aussi en QR, donne accès aux brouillons, carnets et résultats sur un autre poste. Le pseudonyme seul ne permet plus une reprise après 45 secondes. L’enseignant peut renouveler l’accès d’un élève. Le tableau de bord, les scores et les chronomètres utilisent les modules de plateforme.

**Compatibilité.** La table SQLite et les anciens jetons restent lisibles. Les nouveaux champs sont ajoutés au fil des actions. Les anciennes durées restent inchangées. Livrer le jeu avant le lien du catalogue. Une version antérieure ignore les nouveaux jetons de poste et rétablit la reprise par pseudonyme. Préserver une sauvegarde cohérente et tenir compte des parties créées depuis celle-ci avant tout retour arrière.

**Scènes et interactions.** Les décors sont chargés à la demande depuis le registre des lieux. Le rendu 3D et la liste accessible partagent le carnet et les interactions. Le stand lit la puissance publique de l’activité. Les modules clients sont désormais répartis en sous-dossiers, à livrer avec le serveur qui les indexe. Les clés des carnets et les séances enregistrées restent inchangées.

**Tirages reproductibles.** Les trois activités partagent les fonctions de tirage et de sélection sous contraintes. Pour rejouer une ancienne graine, passer sa valeur complète à `cases[i].generate({ seed })`. Le numéro de dossier est désormais fourni séparément. Les données enregistrées et les tirages de référence restent identiques.

**Activités autonomes et atelier de vérification.** Les trois fiches sont maintenant produites par `engine/activities/` et partagées avec `npm run preview`. Le scénario gère les achats, les récompenses et la configuration des examens. Le registre relie chaque question TeX à ses champs ou à son rôle. Les QCM exportés conservent leurs identifiants.

**Retour arrière.** Le schéma SQLite reste inchangé. Déployer ensemble le serveur et ses ressources publiques. Après un retour à l’ancienne image, recharger les onglets pour retrouver l’interface correspondante.

**Énigmes au format des exercices d’openyourmath, corrigés vérifiables.**

- `exercices/dossiers/` contient les trois dossiers à données fixes, au format des exercices d’openyourmath : `\texte`, puis `\question`, `\indication` (les pistes du jeu) et `\reponse`. Ils remplacent `pedagogie/enonces.md` et `pedagogie/corriges.md`.
- Les corrigés détaillent tout le raisonnement : reconnaissance de la méthode, chaque contribution et somme intermédiaire, valeurs critiques à 5 % et à 1 %, p-valeurs, formules de tableur et ce que vérifie le jeu. Au dossier 1, une explication chiffrée montre que les horaires suffisent à expliquer le registre des compagnies (25,2 pertes attendues, 25 observées). Au dossier 2 s’ajoutent le calcul exact de la puissance (loi de Student non centrale : 53,2, 69,0 et 80,0 %) et le score moyen d’un achat.
- `exercices/qcm/` contient les 18 QCM au format `content/qcm`. Ils sont exportés depuis `engine/activities/qcm.json` par `tools/exporter-qcm.js`.
- `tests/exercices.test.js` relit les données des `.tex` et recalcule chaque résultat sans le moteur, par intégration numérique. Il exige l’accord entre ce recalcul, le moteur et les nombres des corrigés. Il vérifie aussi que les puissances affichées par le jeu sont les puissances exactes arrondies, et que l’export des QCM est à jour.

**Seuil de risque variable aux dossiers 1 et 3 : 5 % ou 1 %.**

- Aux dossiers 1 et 3, chaque élève reçoit son seuil α, tiré avec la même probabilité parmi 5 % et 1 % (`params.alphas`). Le tirage utilise une graine dérivée : les données ne changent pas, sauf au dossier 1, dont le tirage exige que le premier tableau rejette l’indépendance au seuil choisi. Le dossier 3 garantissait déjà une p-valeur inférieure à 1 % ou supérieure à 20 %. Dans les deux dossiers, le seuil ne change donc pas l’espérance de points.
- Le dossier 2 reste à 5 %. Sa ligne « Qualité réelle du lot » dépend de la puissance, qui tomberait de 53, 69 et 80 % à 25, 41 et 55 % à 1 % : un élève tiré à 1 % perdrait en moyenne une douzaine de points à travail égal. Ces puissances à 1 % restent calculées et testées, et `tests/bareme.js` affiche les deux seuils pour justifier ce choix.
- La consigne, les libellés « Décision au seuil de… », la jauge et le tableau de puissance du dossier 2, la correction et les pistes qui citaient 5 % ou 0,05 indiquent le seuil du dossier. Le message du téléphone de la colonelle invite à lire le seuil dans chaque consigne. Le lexique donne les fonctions du tableur avec α.
- Le tableau de bord et l’export CSV indiquent le seuil de chaque dossier. Les dossiers déjà ouverts, sans seuil enregistré, restent à 5 %.
- Les énoncés sur papier restent au seuil de 5 % ; `cases[i].generate({ seed, alpha: 0.05 })` impose ce seuil pour reproduire leurs corrigés.

**Retour arrière.** Une version antérieure corrigerait à 5 % un dossier 1 ou 3 tiré à 1 %. Les décisions attendues n’en changeraient pas, mais la consigne aurait annoncé un autre seuil. Avant un retour arrière, terminer ou clore de préférence les séances ouvertes avec cette version.

**Nouveau nom : enquete-statistique.**

- Le jeu passe de `/enquete/` à `/enquete-statistique/`, API comprise (`/enquete-statistique/api`). Le jeu redirige l’ancien préfixe avec un code 308, qui conserve la méthode : les liens déjà diffusés fonctionnent, et un onglet resté ouvert continue de poster sur `/enquete/api` sans erreur.
- Dans le dépôt, `game/enquete/` devient `game/enquete-statistique/`. L’image du catalogue `enquete.webp` devient `enquete-statistique.webp`.
- Sur le VPS, rien ne change de nom : l’image `enquete-base`, le conteneur, le volume `enquete-base_donnees` et le répertoire `~/enquete-base`. Les clés du navigateur gardent le préfixe `enquete.v1.` : les élèves et les enseignants restent connectés.

**Livraison.** Livrer d’abord la nouvelle image du jeu, puis le Caddyfile, qui envoie `/enquete-statistique` et `/enquete` au jeu. Enfin, livrer le catalogue, dont la fiche pointe vers la nouvelle adresse. Si le Caddyfile passe avant l’image, l’ancien jeu répond 404 sur `/enquete-statistique/` le temps de la livraison.

**Contenu mathématique regroupé par dossier.** Cette partie ne change ni les règles, ni les tirages, ni les textes affichés.

- `engine/maths/statistique/` réunit les lois, les tests et le vocabulaire statistiques, sans rien qui concerne le jeu. Le dossier `maths/` est rangé par domaine pour accueillir d’autres jeux.
- `engine/cases/` contient un module par dossier : paramètres (dont le seuil α), tirage, corrigé, champs avec leur type de réponse, choix possibles et méthode attendue. `engine/statistics.js` disparaît.
- La mécanique ne suppose plus de domaine : `engine/answers.js` définit les types de réponses (nombre à une tolérance près, entier exact, probabilité) au lieu de déduire la tolérance du nom du champ ; `engine/random.js` produit le tirage à graine ; `method.js` reçoit de chaque dossier le vocabulaire de son domaine (graphies du khi deux) et ses aides ciblées. α devient un paramètre public de chaque dossier.
- `grade()` ne fait plus que convertir en points ce que le dossier dit d’une fiche.
- Les valeurs du dossier 2 (limite de 12 cm, lots de 13 cm, σ = 2,5 cm, tailles, puissances) et du dossier 3 (120 alertes, six tranches) ne sont plus recopiées dans l’interface. Le serveur les transmet avec les données du dossier (`params`). Le test Monte-Carlo vérifie maintenant les puissances affichées.
- Vérification : sur 900 tirages et 40 parties de classe jouées de façon déterministe (5 967 requêtes), les réponses du moteur sont identiques à celles de la version 2026.12.18-3. L’équilibrage du dossier 2 et les textes du dossier 2 dans le navigateur le sont aussi.

**Aides complétées.**

- Le lexique distingue « Notions » et « Au tableur ». Il définit en plus l’effectif attendu, la statistique de test, la valeur critique, le quantile, le test unilatéral ou bilatéral et l’écart-type corrigé. La rubrique « Au tableur » donne les fonctions de LibreOffice Calc et d’Excel en français, avec leur nom anglais : moyenne, écart-type corrigé, valeur critique et p-valeur du khi deux, quantile et p-valeurs de Student dans les trois sens, sans indiquer celui du dossier 2.
- Énigme de méthode : après trois essais infructueux, le bouton « Demander la réponse » révèle le test attendu. Le verdict perd alors 10 points, ligne « Méthode révélée » du détail. Cette nouvelle règle `reveal` est réglable dans le barème. Les séances déjà créées prennent la valeur par défaut. Le tableau de bord et l’export CSV indiquent « révélée ».

**Retour arrière.** Sans précaution de format. Une version antérieure laisserait passer au verdict un élève dont la méthode a été révélée, mais sans lui retirer les 10 points.

## 2026.12.18-3, 18 décembre 2026

**Retrait de l’ancienne adresse de l’API.**

- Le serveur n’accepte plus `/api/game`. L’API se trouve uniquement à `/enquete/api`.
- Le bloc jeu.openyourmath.org du [Caddyfile racine](../../Caddyfile) n’envoie plus `/api/game` au jeu. Cette adresse revient au catalogue, qui la refuse.
- Une page ouverte avant la version 2026.12.18-2 et jamais rechargée ne peut plus joindre le serveur. L’actualiser suffit, car les séances et le stockage du navigateur restent compatibles.

**Livraison.** Mettre en service cette image, puis recharger Caddy avec le nouveau bloc. L’ordre est indifférent.

**Retour arrière.** Remettre l’image 2026.12.18-2 sans toucher au Caddyfile. Les pages servies sous `/enquete/` utilisent `/enquete/api`.

## Documentation, 18 décembre 2026, sans nouvelle image

- Les documents de conception (cahier des charges, scénario et barème, banque de QCM d’origine) sont rangés dans [conception/](conception/).
- Ce fichier reprend les notes de version qui figuraient en tête du README.

## 2026.12.18-2, 18 décembre 2026

**Catalogue séparé et préfixe /enquete/.**

- Le catalogue ne fait plus partie de ce serveur. Il vit dans [game/catalogue](../catalogue/) et tourne dans son propre conteneur, `jeu-catalogue`.
- Le jeu sert toutes ses ressources sous `/enquete/` et son API à `/enquete/api`, avec des adresses relatives. `/enquete` et `/` redirigent vers `/enquete/`.
- L’ancienne adresse `/api/game` reste acceptée pour les pages ouvertes avant cette version. Elle est retirée en 2026.12.18-3.
- Le [Caddyfile racine](../../Caddyfile) envoie `/enquete`, `/enquete/*` et `/api/game` au jeu, et le reste du domaine au catalogue.
- Les séances, les jetons et le stockage du navigateur restent compatibles. Le préfixe `enquete.v1.` des clés ne change pas.

**Livraison.** Respecter l’ordre suivant :

1. Mettre en service le catalogue (voir [son déploiement](../README.md#déployer-le-catalogue)). Il n’est pas encore routé, donc ce n’est pas visible.
2. Mettre en service cette version du jeu. Tant que Caddy n’a pas changé, la racine du domaine redirige vers le jeu.
3. Recopier le bloc jeu.openyourmath.org du Caddyfile racine sur le VPS, valider la configuration et recharger Caddy.

**Retour arrière.** Rétablir l’ancien bloc Caddy avant de remettre une image antérieure. Les anciennes images servent leurs ressources à la racine du domaine.

## 2026.12.18-1, 18 décembre 2026

**Prérequis mathématiques dans le catalogue.**

- La fiche du catalogue présente les trois domaines à maîtriser avant de jouer : tests statistiques, théorie des estimateurs et intervalles de confiance.
- Le volet dépliant « Prérequis mathématiques » précise les connaissances attendues et les outils à prévoir, sans révéler les tests à identifier.
- Le même jour, les fiches pédagogiques ont été ajoutées : [fiche](pedagogie/README.md), énoncés et corrigés (remplacés depuis par les [exercices au format openyourmath](exercices/README.md)). Ce sont des documents, ils ne changent pas l’image.

## 2026.12.17-3, 17 décembre 2026

**Séances ouvertes à toute la classe.**

- Le jeu ne fixe plus de plafond au nombre d’élèves par séance (huit auparavant). Les séances existantes acceptent aussi les arrivées au-delà de huit élèves.
- Le compteur enseignant indique le nombre d’inscrits. Chacun garde ses données, ses choix, ses points et son ordre de réponses aux QCM. Le classement reste commun.
- Les nouveaux participants partagent les textes des questions figés dans la séance. Le serveur lit encore les copies individuelles des anciennes parties.
- La capacité effective dépend de la taille des séances et des ressources du serveur. Le stockage utilise toujours une ligne par séance.

**Retour arrière.** Les moteurs antérieurs ne savent pas relire le nouveau format des copies de QCM. Ne pas revenir à une version plus ancienne pour des séances créées ou rejointes à partir de cette version.

## 2026.12.17-2, 17 décembre 2026

**Catalogue GAME·OPENYOURMATH et accès direct.**

- La racine de jeu.openyourmath.org affiche le catalogue des jeux. Le jeu s’ouvre directement à `/enquete/`.
- Le pied de page et la marque de l’accueil du jeu ramènent au catalogue. Rouvrir la fiche dans le même onglet reprend la partie active.
- Le catalogue est alors servi par le serveur du jeu. Le jeu garde ses ressources et son API à la racine du domaine. La version 2026.12.18-2 sépare les deux.
- Sur le site ChatGPT, la page d’accueil et la route du jeu ont chacune leur propre page Vinext.

## 2026.12.17-1, 17 décembre 2026

**Pistes de résolution et reprise enseignant.**

- Les 18 découvertes des dossiers proposent chacune une piste facultative. Les textes sont dans [public/clues.js](public/clues.js).
- Les sept indices du bureau et les aides de la colonelle ont été réécrits.
- La reprise d’une séance sur un autre poste, avec le code de séance et le code confidentiel, est active sur le VPS.
- Les sessions, les scores et les identifiants du carnet restent compatibles. Après la mise à jour, actualiser la page pour voir les nouvelles pistes.
- Le [logo GAME OpenYourMath V2](../logo-game-openyourmath-v2.png) est retenu pour la marque. Le jeu conserve son écusson.

## 2026.12.16-5, 16 décembre 2026

**Consigne d’arrondi.**

- La fiche de chaque dossier demande de ne faire aucun arrondi dans les calculs intermédiaires et de donner les résultats finaux à trois décimales.
- Pour les dossiers 1 et 3, elle précise que les degrés de liberté sont des nombres entiers.

## 2026.12.16-4, 16 décembre 2026

**Énigme de méthode et examens de grade.**

- Chaque dossier commence par une énigme : l’élève saisit le nom du test. Les essais sont gratuits et la fiche de verdict se débloque après identification.
- Après le verdict, l’examen de la colonelle pose cinq QCM par dossier, à 5 points chacun, soit 75 points au plus.
- Les seuils de grade par défaut passent de 0, 40, 80, 120, 160 et 200 points à 0, 55, 110, 165, 220 et 275 points, pour tenir compte des examens.
- Les parties créées avant cette version conservent leurs règles. Le fonctionnement est décrit dans [Énigme de méthode et examens de grade](README.md#énigme-de-méthode-et-examens-de-grade).

## 2026.12.16-3, 16 décembre 2026

**Indices à découvrir dans les lieux.**

- Les consignes ne livrent plus les indices. Il faut explorer la cour, le stand ou la station radar, et interroger les personnages, pour les retrouver.
- Les objets du bureau (plan, chemises, téléphone, archives, tampon, lampe) donnent des rappels de méthode.
- Le carnet de chaque lieu conserve les indices découverts. Un élément composé de plusieurs pièces compte pour une seule découverte.
- Le bouton « Explorer en 2D » propose les mêmes découvertes avec des boutons accessibles au clavier, y compris sans WebGL.

## 2026.12.16-2, 16 décembre 2026

**Équilibrage du dossier 2.**

- Les nouvelles parties disposent de 8 points de réserve et chaque tranche de 10 mesures coûte 4 points.
- Le barème des parties existantes reste enregistré avec la séance. L’enseignant peut régler ces valeurs avant le démarrage.
- Les simulations sont présentées dans [Équilibrage du dossier 2](README.md#équilibrage-du-dossier-2).

## 2026.12.16-1, 16 décembre 2026

**Première installation sur le VPS.**

- Trois dossiers d’enquête : test d’indépendance du khi deux, intervalle de confiance et test sur la moyenne avec choix de la taille d’échantillon, test d’adéquation à la loi uniforme.
- Données propres à chaque élève, générées à partir d’une graine, et vérification des réponses côté serveur.
- Modes solo et classe, avec un tableau de bord enseignant, un classement actualisé toutes les trois secondes, un duel avec contradicteur et un export CSV.
- Lieux en 3D avec Three.js, chargés à la demande.
- Conteneur `enquete-base` séparé d’openyourmath.org, avec son volume SQLite, dans `~/enquete-base` sur le VPS. La configuration initiale du proxy est conservée dans `~/enquete-base/deploy/backups/Caddyfile.before-2026.12.16-1`.
