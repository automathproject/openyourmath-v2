# Revue des textes du jeu · 20 décembre 2026

**Document de travail · contient les solutions**

**Suivi.** Les constats prioritaires P1 à P6 sont appliqués le 20 décembre 2026, avec les options recommandées (décisions D11 à D14 du [journal de conception](decisions.md)) : fiche de service chiffrée, σ présenté comme valeur d’étalonnage, choix de taille nommé au débriefing, titre du rapport gradué avec la ligne « Qualité réelle du lot » conservée. Les constats secondaires sont appliqués le même jour (décision D15), sauf le tampon, laissé au bureau. Les voix du caporal et du radio sont régénérées.

Cette revue relit l’ensemble des textes que l’élève voit, et évalue chacun selon deux critères. Le premier est sa place dans l’histoire : qui parle, ce que dit le lieu, ce que l’objet représente. Le second est son effet sur la compréhension du problème mathématique : ce que l’élève peut en déduire, et ce qu’il risque d’en retenir à tort.

Les constats sont classés par priorité. Chacun indique l’endroit du texte, le problème, son effet et une proposition. Les reformulations sont des propositions à valider. Si elles sont retenues, il faudra aussi mettre à jour le [scénario enseignant](scenario-et-bareme.md), qui reprend les mêmes textes, puis régénérer les voix des répliques modifiées (`node tools/voices/generate.js`).

## Textes relus

| Textes | Fichiers |
|---|---|
| Missions et lieux des documents | `public/story.js` |
| Témoignages et objets des quatre décors (25 indices) | `public/clues.js` |
| Pistes facultatives, calculées sur les données de l’élève | `public/hints.js` |
| Contexte, consigne, questions, options, aides sur la méthode, débriefings | `engine/activities/losses.js`, `batch.js`, `radar.js`, `statistics.js` |
| Jauge de puissance et évolution de l’échantillon | `public/sample.js` |
| Fiche de verdict et rapport de la colonelle | `public/views/worksheet.js` |
| Lexique et fonctions du tableur | `public/lexicon.js` |
| Examens de grade (18 questions) | `engine/activities/qcm.json` |
| Barème | `engine/scenario/rules.js` |

## Ce qui fonctionne

- **Une posture d’enquêteur cohérente.** La colonelle installe dès le bureau la logique du test : « Quel résultat vous surprendrait si tout était normal ? ». Les chemises cartonnées font écrire H₀ et H₁ en langage courant (« Pour l’instant, je suppose que… », « Pour me faire changer d’avis… »). La note des archives (« Avez-vous prouvé cela ou simplement manqué de preuves du contraire ? ») prépare la différence entre ne pas rejeter et prouver.
- **Le sergent porte l’erreur typique de chaque dossier.** Il compte des pertes au lieu de taux (dossier 1), s’appuie sur des mesures isolées au lieu de la moyenne (dossier 2), désigne le maximum de six tranches (dossier 3). Chaque fois, un autre personnage lui renvoie la bonne question. C’est le moteur pédagogique le plus efficace du jeu.
- **Des pistes ancrées dans les données de l’élève.** Les pistes reprennent ses propres effectifs, sa taille d’échantillon et son seuil. Elles guident vers le calcul sans donner le résultat.
- **Des débriefings exacts et nuancés.** Par exemple, la borne inférieure d’un intervalle bilatéral à 95 % correspond à un test unilatéral à 2,5 %. Un test bien mené peut se tromper. La p-valeur peut monter quand la puissance augmente. Ne pas rejeter l’uniformité ne la prouve pas.
- **Des QCM qui visent les contresens classiques** : le sens de la p-valeur (Q1, Q15), l’interprétation de l’intervalle de confiance (Q6), association et cause (Q2), le rôle du seuil sur β (Q11).

## Constats prioritaires

### P1 · Dossier 2 · L’écart-type est dit inconnu, mais la jauge l’affiche

**Où.** Consigne (`batch.js:140`) : « L’écart-type de la population est inconnu. » Jauge et tableau d’évolution (`sample.js:16` et `sample.js:41`) : « Puissance estimée… pour μ = 13 cm et σ = 2,5 cm ».

**Problème.** L’élève lit la valeur de σ dans le décor. Un élève attentif peut légitimement se demander pourquoi il n’utilise pas un test z avec σ connu. Le choix du test de Student, au cœur du dossier, perd sa justification.

**Proposition.** Garder la jauge, mais présenter σ comme une hypothèse d’étalonnage, distincte de la dispersion du lot :

> Puissance estimée à 53 % au seuil de 5 %, pour des lots simulés de moyenne 13 cm, avec une dispersion supposée de 2,5 cm pour l’étalonnage. La dispersion de votre lot reste inconnue : estimez-la sur vos mesures.

Autre solution : retirer σ de l’affichage. Mais la mention d’une valeur de planification est elle-même instructive, car c’est ainsi qu’on calcule une puissance en pratique.

### P2 · Dossier 1 · Le « facteur explicatif » attendu n’est pas démontrable avec ce qui est donné

**Où.** Question « Quel facteur explique le mieux les pertes ? » (réponse attendue : le créneau, `losses.js`). Indice du poste de garde (`clues.js:78`) : « Entre minuit et 4 h, plus de la moitié des gardes sont attribuées à la deuxième compagnie. » Piste « Comparer à conditions égales » (`hints.js:15`). QCM Q5, réponse B.

**Problème.** Les deux tableaux ne croisent chacun qu’une variable avec l’issue. Pour préférer le créneau à la compagnie, l’élève doit savoir comment les compagnies se répartissent entre les créneaux. Or le poste de garde ne donne qu’un ordre de grandeur. Sans cette répartition, un élève rigoureux peut répondre « on ne peut pas trancher », et cette option n’existe pas. Un élève moins rigoureux retiendra que le plus grand khi deux désigne la cause, ce qui est faux : le khi deux mesure l’évidence contre l’indépendance, pas la force ni le sens d’un lien causal.

La Q5 et la piste « Comparer à conditions égales » recommandent de comparer les compagnies à créneau égal. Ce calcul est impossible avec les documents fournis, et la piste le reconnaît implicitement.

**La simulation contient pourtant un argument décisif.** La deuxième compagnie assure 80 % des gardes de 0 h à 2 h comme de 2 h à 4 h. Le taux de perte passe pourtant d’environ 3 % à environ 30 % entre ces deux créneaux. À composition égale des équipes, seul le créneau change, et les pertes explosent. Le témoignage du caporal (« J’ai séparé les fiches des deux heures qui précèdent la relève de celles des deux heures qui suivent ») pointe exactement vers cette comparaison, mais sans donner la composition des équipes.

**Proposition.** Rendre la fiche de service chiffrée, au poste de garde :

> Fiche de service : de 22 h à 0 h et de 4 h à 6 h, la deuxième compagnie tient environ 2 gardes sur 10 ; de 0 h à 2 h et de 2 h à 4 h, environ 8 sur 10.

Le raisonnement devient vérifiable de deux façons :

1. **Comparaison naturelle.** Les créneaux 0 h – 2 h et 2 h – 4 h ont la même composition, mais des taux très différents.
2. **Prévision.** Si seul le créneau comptait, le taux de perte de la deuxième compagnie serait la moyenne des taux des créneaux, pondérée par sa part des gardes : (0,2 × 3 % + 0,8 × 3 % + 0,8 × 30 % + 0,2 × 3 %) / (0,2 + 0,8 + 0,8 + 0,2) ≈ 14 %, contre environ 6 % pour les autres compagnies. C’est ce qu’on observe dans le tableau 1 : sur quatre tirages du générateur, 12 à 14 % pour la deuxième compagnie, 1 à 8 % pour les autres.

Reformuler aussi la piste « Comparer à conditions égales » : « Les créneaux 0 h – 2 h et 2 h – 4 h ont presque la même équipe de garde. Comparez leurs taux de perte. Qu’est-ce qui change d’un créneau à l’autre ? » Dans la Q5, préciser que la comparaison à créneau égal demande un tableau croisé compagnie × créneau, ce que le tribunal propose déjà (« Quel tableau supplémentaire permettrait de comparer les compagnies à horaire égal ? »).

### P3 · Dossier 3 · La mission attribue le soupçon à l’analyste, les témoignages au sergent

**Où.** Mission (`story.js:18`) : « Un analyste soupçonne une interférence à heure fixe. » Témoignages : le sergent entoure le maximum ; l’analyste veut d’abord juger la journée entière.

**Problème.** L’élève arrive en croyant que l’analyste défend l’interférence, puis l’entend défendre la prudence. Le conflit entre les deux personnages, qui porte le sens du dossier (localiser avant de décider, ou décider avant de localiser), devient confus. Le scénario enseignant le relève déjà (« Clarifier la répartition des rôles dès la mission »).

**Proposition.**

> Le manuel prévoit autant d’alertes à toute heure. Le sergent soupçonne une interférence à heure fixe. L’analyste demande d’abord de vérifier le journal entier. Avez-vous assez de preuves pour la signaler ?

### P4 · Dossier 2 · La taille de l’échantillon peut être choisie après avoir vu les données

**Où.** Consigne (`batch.js:140`) : « Calculez l’intervalle… sur les 20 premières mesures. Fixez ensuite la taille finale de votre échantillon avant de calculer la p-valeur. » Compteur de mesures : le second feuillet « repart de la mesure 1 ».

**Problème.** L’élève voit les 20 premières mesures et l’intervalle, puis décide d’acheter ou non, et réutilise ces 20 mesures dans le test final. Si l’élève achète surtout quand le résultat est « presque significatif », le risque réel de première espèce dépasse le seuil annoncé. La consigne « avant de calculer la p-valeur » ne l’empêche pas : l’intervalle contient déjà presque toute l’information. Le tableau d’évolution du débriefing, qui montre la décision à chaque taille, peut même suggérer qu’on aurait pu s’arrêter au bon moment.

**Proposition, au choix.**

- **Garder le mécanisme et le nommer.** Ajouter une phrase au débriefing : « Choisir la taille après avoir regardé les premières mesures modifie le risque réel de première espèce. Dans une vraie procédure de contrôle, la taille se fixe avant le relevé, à partir de la puissance visée. » Le dossier en tire une leçon de plus.
- **Fixer la taille avant le relevé.** L’achat se décide d’après la jauge seule, avant d’ouvrir les relevés, et l’intervalle à 95 % n’est qu’une estimation. C’est plus propre, mais le dossier perd sa tension.

La première solution est la plus légère et la plus formatrice.

### P5 · Dossier 2 · Le rapport sanctionne la chance, et son titre contredit parfois le verdict

**Où.** Barème (`rules.js`) : « Qualité réelle du lot », +30 ou −30. Titre du rapport (`worksheet.js:76`) : « « Bon travail, officier. » » seulement si verdict, calculs et bonus sont justes, sinon « « Reprenez le dossier. » ».

**Problème.** Un élève qui ne rejette pas H₀ à raison perd 30 points si le lot était défectueux. C’est voulu, pour rendre l’erreur de seconde espèce concrète et donner un intérêt à l’achat. Mais le rapport ne dit pas que la décision était juste. Le titre « Reprenez le dossier » s’affiche aussi quand le verdict est correct et que seul le bonus manque (dossiers 2 et 3). L’élève risque de retenir que sa démarche était fausse.

**Proposition.** Un titre qui distingue les cas :

| Situation | Titre proposé |
|---|---|
| Verdict juste, qualité réelle concordante | « Bon travail, officier. » |
| Verdict juste, lot pourtant non conforme | « Décision justifiée. Le lot était pourtant non conforme : c’est le risque de seconde espèce, que des mesures supplémentaires auraient réduit. » |
| Verdict juste, bonus manqué | « Verdict juste. Relisez la dernière question. » |
| Verdict faux | « Reprenez le dossier. » |

Le principe de la ligne « Qualité réelle du lot » est une question de conception (voir Q-R1).

### P6 · Dossier 3 · « Signaler selon la contribution » peut désigner un déficit

**Où.** Question du signalement (`radar.js:156`) : « Quelle tranche signaler selon sa contribution à la statistique ? » QCM Q16 : la plus grande contribution repère un écart « par excès ou par défaut ».

**Problème.** Une interférence ajoute des alertes. Une tranche presque vide peut avoir la plus forte contribution sans rien signaler d’anormal au sens de l’enquête. Le tirage actuel garantit que la plus forte contribution est un excès, donc le barème reste juste. Mais le texte enseigne une règle trop générale, et l’objet « Parabole » (12 contre 28 alertes) prépare justement l’élève à cette nuance.

**Proposition.**

> Quelle tranche signaler ? Retenez la tranche en excès dont la contribution à la statistique est la plus forte.

## Constats secondaires

### Dossier 1 · Les pertes de matériel

- **Le caporal** (`clues.js:60`) : « À 2 h, on change de garde. » Le tableau compte quatre créneaux de deux heures, donc une relève toutes les deux heures. Proposition : « On relève la garde toutes les deux heures. J’ai mis à part les fiches de 0 h à 2 h et celles de 2 h à 4 h : c’est presque la même équipe. » Avec la fiche de service chiffrée (P2), ce témoignage devient la clé du dossier.
- **Le radio** (`clues.js:66`) : « Les équipes se relaient en décalé » est vague. Proposition : « Les compagnies ne gardent pas aux mêmes heures. La fiche de service, au poste de garde, dit qui tient chaque créneau. »
- **Le drapeau** (`clues.js:72`) porte un planning déchiré, ce qui ne correspond pas à l’objet. Proposition : déplacer le texte sur un tableau d’affichage, ou faire dire au drapeau quelque chose de lié à la base.
- **« Plus de la moitié »** sous-estime la réalité simulée (80 %) et revient dans le contexte de la fiche (`losses.js:151`). À aligner sur la fiche chiffrée.
- **Facteur explicatif.** La question « Quel facteur explique le mieux les pertes ? » gagnerait à indiquer sur quoi s’appuyer : « D’après les deux tableaux et la fiche de service, quel facteur explique le mieux les pertes ? » Cela évite la lecture « plus grand khi deux = cause ».

### Dossier 2 · Dumont Armement

- **Ce que livre Dumont** n’est jamais dit. « L’écart moyen au centre à 100 m » se comprend mieux avec l’objet : « un lot de munitions », et « l’écart des impacts au centre de la cible ». Proposition pour la mission : « Le contrat d’un lot de munitions fixe à 12 cm l’écart moyen maximal des impacts au centre de la cible, à 100 m. »
- **La loi normale d’une distance.** Un écart au centre est positif ; la loi normale est ici une approximation, acceptable vu la moyenne et la dispersion. Une incise dans le contexte suffit : « supposées suivre approximativement une même loi normale ».
- **« Accepter le lot »** est une décision de gestion, pas une conclusion statistique. Le débriefing pourrait le rappeler : « Accepter le lot, c’est ne pas avoir de preuve suffisante de dépassement ; ce n’est pas prouver sa conformité. » Cela rejoint le vocabulaire du dossier 3 (« Ne pas rejeter la loi uniforme »).
- **QCM Q12** suppose une puissance de 55 % pour 20 mesures, alors que la jauge affiche 53 %. Aligner sur 53 % ou situer la question dans un autre lot, pour éviter que l’élève croie à une erreur.

### Dossier 3 · Les alertes radar

- **Des décisions toujours conformes à la réalité.** Le tirage garantit p > 20 % pour une journée ordinaire et p < 1 % pour une anomalie. Le bon verdict coïncide donc toujours avec la vérité simulée, et le débriefing n’a jamais à parler d’erreur. C’est cohérent pour un dossier centré sur « décider avant de localiser », et le dossier 2 couvre les erreurs. À garder en connaissance de cause.
- **La parabole** (« 12 alertes le matin et 28 le soir ») parle de matin et de soir alors que les tranches font quatre heures. Proposition : « 12 alertes dans une tranche et 28 dans une autre, pour 20 attendues dans chacune ».

### Bureau de la colonelle

- **Le tampon** (« La reprise permet de corriger les nombres, mais les décisions restent enregistrées ») énonce une règle de l’interface plutôt qu’un indice. Il peut rester, car il évite des surprises, mais il appartient davantage aux règles du jeu.
- **Le téléphone** recommande de comparer la p-valeur au seuil avant de l’arrondir, alors que le dossier 1 ne demande que la statistique et la valeur critique. C’est cohérent, puisque le conseil porte sur l’ensemble des dossiers, mais on peut ajouter « ou la statistique à la valeur critique ».

### Lexique et fiches

- **Valeur critique.** La définition (« seuil que la statistique ne dépasse qu’avec une probabilité α ») vaut pour un test unilatéral à droite, comme le khi deux. Préciser « pour un test à droite » évite une confusion avec l’intervalle de Student, où l’on partage α.
- **Entrées manquantes utiles.** « Contribution au khi deux » (utilisée dans le dossier 3 et la Q16) et « Puissance et taille d’échantillon » (le dossier 2 en dépend).
- **Précision.** « Résultats finaux à 3 décimales » est demandé partout, alors que la tolérance de correction est de 0,05 pour les statistiques et 0,01 pour les p-valeurs. C’est cohérent, et rassurant pour l’élève.

## Questions pour le concepteur

| Question | Options et recommandation |
|---|---|
| Q-R1. La ligne « Qualité réelle du lot » (±30) doit-elle rester ? | La garder, avec le titre de rapport distinct de P5 (recommandé : elle donne un sens à l’achat de mesures), réduire son poids, ou la transformer en simple information sans points. |
| Q-R2. Pour le dossier 1, la fiche de service devient-elle chiffrée ? | Chiffres dans le texte du poste de garde (recommandé, sans changer le barème), troisième tableau compagnie × créneau remis par le radio, ou statu quo avec une option « Les données ne permettent pas de trancher ». |
| Q-R3. Pour le dossier 2, comment traiter le choix de la taille après avoir vu les mesures ? | Le nommer dans le débriefing (recommandé), ou fixer la taille avant le relevé. |
| Q-R4. Faut-il appliquer les reformulations secondaires en même temps que les prioritaires ? | Oui, en une version, avec régénération des voix et mise à jour du scénario enseignant (recommandé), ou par dossier. |
