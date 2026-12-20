# QCM de compréhension : « L'Enquête de la base »

Questions à intégrer au jeu pour gagner des points en plus des dossiers. Chaque question a une seule bonne réponse et une explication à afficher après la réponse.

## Règles d'intégration dans le jeu

- **Moment.** Les QCM apparaissent sous forme d'**« examen de grade »** dans le bureau de la colonelle, à la fin de chaque dossier : 4 à 5 questions liées aux notions du dossier qui vient d'être joué (voir la colonne « Dossier » de chaque question).
- **Points.** +5 points pour une bonne réponse du premier coup, 0 sinon. Une seule tentative par question. Total possible : 75 points, à prendre en compte dans les seuils de grades (section 8 du cahier des charges).
- **Affichage.** L'ordre des réponses est mélangé pour chaque élève. Après la réponse, le jeu affiche la bonne réponse et l'explication. La colonelle réagit comme pour un verdict (hochement de tête ou « Reprenez votre cours »).
- **Sécurité.** Comme pour les dossiers, la bonne réponse est vérifiée côté serveur et n'est pas envoyée au navigateur avant la réponse (sauf en mode démo).
- **Format.** Les questions sont stockées dans un fichier de données (JSON ou YAML) pour que l'enseignant puisse en ajouter ou en modifier sans toucher au code.

---

## Dossier 1 : test d'indépendance du khi deux

### Q1. Lire une p-valeur

*Dossier 1 · Notion : p-valeur*

Pour le tableau compagnie × pertes, vous obtenez p = 0,03. Quelle phrase est correcte ?

- A. Il y a 3 % de chances que la deuxième compagnie soit innocente.
- B. Il y a 97 % de chances que la deuxième compagnie soit coupable.
- C. Si les pertes étaient indépendantes de la compagnie, on aurait environ 3 % de chances d'observer un écart au moins aussi grand que celui-ci.
- D. Le lien entre compagnie et pertes est faible, puisque p est petite.

**Réponse : C.**
La p-valeur se calcule en supposant l'hypothèse nulle vraie. Elle ne donne pas la probabilité qu'une hypothèse soit vraie (A et B), et elle ne mesure pas la force du lien (D) : avec un grand effectif, un lien faible peut donner une p-valeur très petite.

### Q2. Lien n'est pas cause

*Dossier 1 · Notion : corrélation et causalité*

Le test du tableau compagnie × pertes rejette l'indépendance. Que pouvez-vous affirmer ?

- A. La deuxième compagnie est responsable des pertes.
- B. Il existe un lien statistique entre la compagnie et les pertes, mais le test ne dit pas d'où il vient.
- C. Les pertes et la compagnie sont indépendantes.
- D. Le test s'est trompé, puisque la vraie cause est l'horaire.

**Réponse : B.**
Le khi deux détecte une dépendance, pas une cause. Ici, le lien passe par un facteur caché : la deuxième compagnie assure les gardes au créneau où les pertes sont fréquentes. Le test n'a pas « tort » (D) : le lien existe bien dans les données.

### Q3. Degrés de liberté

*Dossier 1 · Notion : degrés de liberté*

Le tableau croise 4 créneaux horaires et 2 issues (perdu / non perdu). Combien de degrés de liberté a le test d'indépendance ?

- A. 8
- B. 7
- C. 4
- D. 3

**Réponse : D.**
Pour un tableau à r lignes et c colonnes : (r − 1)(c − 1) = (4 − 1)(2 − 1) = 3.

### Q4. Effectif théorique

*Dossier 1 · Notion : effectifs théoriques*

Comment calcule-t-on l'effectif théorique d'une case du tableau de contingence ?

- A. Total de la ligne × total de la colonne ÷ effectif total.
- B. Effectif total ÷ nombre de cases.
- C. Effectif observé de la case × 2.
- D. Total de la ligne ÷ nombre de colonnes.

**Réponse : A.**
C'est l'effectif attendu si les deux variables étaient indépendantes. On vérifie aussi qu'il vaut au moins 5 dans chaque case pour que le test soit valable. B n'est juste que dans le cas particulier où toutes les lignes et colonnes ont le même total.

### Q5. Le facteur caché

*Dossier 1 · Notion : facteur de confusion*

Comment vérifier que la compagnie n'a pas d'effet propre sur les pertes ?

- A. Refaire le test compagnie × pertes avec un seuil de 1 %.
- B. Comparer les compagnies à créneau horaire égal, par exemple uniquement sur le créneau 2 h–4 h.
- C. Doubler le nombre d'exercices observés.
- D. Interroger le sergent.

**Réponse : B.**
En fixant le facteur caché (le créneau), on compare les compagnies dans les mêmes conditions. Cette comparaison demande un tableau croisé compagnie × créneau. Si les pertes sont alors semblables, le lien observé venait du créneau et non de la compagnie.

---

## Dossier 2 : intervalle de confiance, test sur la moyenne, puissance

### Q6. Interpréter un intervalle de confiance

*Dossier 2 · Notion : intervalle de confiance*

Avec 20 tirs, vous obtenez l'intervalle de confiance à 95 % : [11,2 cm ; 13,8 cm]. Quelle phrase est correcte ?

- A. 95 % des tirs du lot tombent entre 11,2 et 13,8 cm du centre.
- B. La méthode employée donne, dans 95 % des échantillons, un intervalle qui contient la vraie moyenne du lot.
- C. Le lot est conforme, puisque 12 cm est dans l'intervalle.
- D. L'écart moyen de l'échantillon a 95 % de chances d'être dans l'intervalle.

**Réponse : B.**
Le « 95 % » porte sur la méthode, répétée sur de nombreux échantillons. A confond moyenne et tirs individuels. C est un piège : 12 cm dans l'intervalle signifie seulement qu'on ne peut pas conclure. D n'a pas de sens : la moyenne de l'échantillon est toujours au centre de l'intervalle.

### Q7. Taille d'échantillon et largeur

*Dossier 2 · Notion : précision de l'estimation*

Vous passez de 20 à 80 tirs. Toutes choses égales par ailleurs, la largeur de l'intervalle de confiance est environ :

- A. divisée par 4.
- B. divisée par 2.
- C. inchangée.
- D. multipliée par 2.

**Réponse : B.**
La largeur est proportionnelle à 1/√n. Multiplier n par 4 divise la largeur par √4 = 2. Pour diviser la largeur par 4, il faudrait 16 fois plus de tirs.

### Q8. Nommer l'erreur

*Dossier 2 · Notion : erreurs de première et de seconde espèce*

Le lot réel a un écart moyen de 13 cm, mais vous l'acceptez. Quelle erreur avez-vous commise ?

- A. Une erreur de première espèce (α).
- B. Une erreur de seconde espèce (β).
- C. Aucune, si le calcul était juste.
- D. Une erreur de mesure.

**Réponse : B.**
H0 (« le lot est conforme ») était fausse et vous ne l'avez pas rejetée : c'est une erreur de seconde espèce. L'erreur de première espèce serait de refuser un bon lot. On peut commettre une erreur de seconde espèce avec un calcul parfaitement juste (C) : c'est précisément le risque β.

### Q9. Définir la puissance

*Dossier 2 · Notion : puissance*

Dans le dossier Dumont Armement, la puissance du test est :

- A. la probabilité de refuser un lot conforme.
- B. la probabilité d'accepter un lot non conforme.
- C. la probabilité de refuser le lot quand il est réellement non conforme.
- D. la probabilité que la moyenne observée dépasse 12 cm.

**Réponse : C.**
Puissance = 1 − β : la probabilité de détecter un problème qui existe. A est le risque α, B est le risque β.

### Q10. Augmenter la puissance

*Dossier 2 · Notion : facteurs de la puissance*

Lequel de ces changements augmente la puissance du test ?

- A. Passer le seuil de 5 % à 1 %.
- B. Tirer plus de cartouches.
- C. Utiliser une arme moins précise, qui disperse davantage les tirs.
- D. Tester un lot dont l'écart réel est de 12,5 cm au lieu de 13 cm.

**Réponse : B.**
Plus d'observations, c'est une estimation plus précise, donc un écart plus facile à détecter. A, C et D font tous baisser la puissance : seuil plus exigeant, dispersion plus grande, écart à détecter plus petit.

### Q11. Le prix de la prudence

*Dossier 2 · Notion : compromis entre α et β*

La colonelle exige de ne jamais refuser à tort un lot conforme plus d'une fois sur cent : le seuil passe de 5 % à 1 %. Sans tirer plus de cartouches, quelle est la conséquence ?

- A. Le risque d'accepter un mauvais lot augmente.
- B. Le risque d'accepter un mauvais lot diminue.
- C. Les deux risques diminuent.
- D. Rien ne change pour le risque d'accepter un mauvais lot.

**Réponse : A.**
À taille d'échantillon fixée, baisser α fait monter β. Le seul moyen de réduire les deux à la fois est d'augmenter le nombre de tirs.

### Q12. Puissance en pratique

*Dossier 2 · Notion : puissance*

Avec 20 tirs, la puissance du test pour un lot à 13 cm est d'environ 55 %. Si 100 enquêteurs testaient chacun un lot à 13 cm avec 20 tirs, combien l'accepteraient à tort, environ ?

- A. 5
- B. 45
- C. 55
- D. 95

**Réponse : B.**
β = 1 − puissance ≈ 45 %. Environ 45 enquêteurs sur 100 laisseraient passer ce mauvais lot. C'est pourquoi 20 tirs ne suffisent pas.

### Q13. Pourquoi un test unilatéral

*Dossier 2 · Notion : choix de l'hypothèse alternative*

Pourquoi le test du dossier 2 est-il unilatéral (H1 : moyenne > 12 cm) ?

- A. Parce que l'échantillon est petit.
- B. Parce que seul un écart trop grand pose problème : un lot plus précis que la norme n'est pas un défaut.
- C. Parce que l'écart au centre ne peut pas être négatif.
- D. Parce que le test unilatéral est toujours plus fiable.

**Réponse : B.**
Le choix unilatéral ou bilatéral vient de la question posée, pas des données. On le fixe avant de regarder les résultats.

---

## Dossier 3 : test d'adéquation du khi deux

### Q14. Degrés de liberté en adéquation

*Dossier 3 · Notion : degrés de liberté*

Les alertes sont comptées sur 6 tranches de 4 heures, et l'on teste une loi uniforme entièrement fixée à l'avance. Combien de degrés de liberté ?

- A. 6
- B. 5
- C. 4
- D. 3

**Réponse : B.**
Nombre de classes − 1 = 5. On retirerait un degré de plus par paramètre estimé à partir des données, mais ici la loi uniforme n'a aucun paramètre à estimer.

### Q15. Ne pas rejeter n'est pas prouver

*Dossier 3 · Notion : interprétation d'un non-rejet*

Le test d'adéquation donne p = 0,45. Quelle conclusion est correcte ?

- A. Les alertes suivent une loi uniforme : c'est prouvé.
- B. Il y a 45 % de chances que la loi soit uniforme.
- C. Les données sont compatibles avec une loi uniforme ; on ne la rejette pas, mais on ne l'a pas démontrée.
- D. Il y a forcément une interférence, puisque une tranche dépasse les autres.

**Réponse : C.**
Ne pas rejeter H0, ce n'est pas la démontrer : on n'a simplement pas de preuve suffisante contre elle. Le petit pic d'une tranche peut s'expliquer par le hasard (D). Rapport : « rien à signaler ».

### Q16. Trouver la tranche suspecte

*Dossier 3 · Notion : contributions au khi deux*

La loi uniforme est rejetée. Comment repérer la tranche horaire la plus suspecte ?

- A. Celle qui a le plus petit effectif observé.
- B. Celle dont la contribution (O − E)² / E est la plus grande.
- C. Celle qui est au milieu de la nuit.
- D. Celle qui a l'effectif théorique le plus grand.

**Réponse : B.**
Le khi deux est la somme des contributions de chaque classe. La plus grande contribution désigne la classe qui s'écarte le plus de la loi théorique, que ce soit par excès ou par défaut. Ici, avec une interférence, ce sera une tranche en excès.

---

## Récapitulatif des notions couvertes

| Notion | Questions |
|---|---|
| p-valeur et interprétation d'un test | Q1, Q15 |
| Corrélation, causalité, facteur caché | Q2, Q5 |
| Degrés de liberté | Q3, Q14 |
| Effectifs théoriques et contributions | Q4, Q16 |
| Intervalle de confiance | Q6, Q7 |
| Erreurs de première et de seconde espèce | Q8, Q11 |
| Puissance | Q9, Q10, Q12 |
| Hypothèses unilatérale et bilatérale | Q13 |
