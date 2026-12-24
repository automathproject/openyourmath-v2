# Jeu de probabilités — Contenu des missions

**Document de travail enseignant · 18 décembre 2026, versé au dépôt le 22 décembre 2026 · Contient les solutions**

Ce document part du récapitulatif du 18 décembre 2026. Il a été complété le 22 décembre pour couvrir le programme du cours ALEA, « Modélisation et simulation de l’aléatoire » (ESM3/ISD). L’histoire est dans le [scénario](scenario.md) ; les arbitrages, les questions ouvertes et les remarques de vérification sont dans le [journal de conception](decisions.md). Le nom du dossier `renseignement-probabilites` est provisoire.

**Numérotation.** Le passage à onze missions décale les anciennes : 3 → 4, 4 → 7, 5 → 9 et 6 → 11.

[Principes](#principes) · [1. Exponentielle](#mission-exponentielle) · [2. Loi mixte](#mission-loi-mixte) · [3. Changement de variable](#mission-changement) · [4. Cible localisée](#mission-cible) · [5. Somme](#mission-somme) · [6. Simulation](#mission-simulation) · [7. Tchebychev et bosses glissantes](#mission-tchebychev) · [8. Grands nombres](#mission-lgn) · [9. Tchebychev ou TCL](#mission-tcl) · [10. Approximations](#mission-approximations) · [11. Monte Carlo](#mission-monte-carlo) · [Suite](#suite)

<a id="principes"></a>

## Principes du jeu

Le jeu gamifie le cours de probabilités des élèves officiers. C’est un jeu de renseignement et de décision : des capteurs donnent des mesures bruitées et le joueur décide selon la précision de son estimation.

- Il est construit sur le modèle de [L’Enquête de la base](../../enquete-statistique/conception/scenario-et-bareme.md), le jeu du cours de statistique.
- Le contenu passe avant le scénario.
- Les réponses sont découpées en étapes vérifiables, sans texte libre, pour un contrôle automatique.
- La qualité des distracteurs est essentielle : chaque distracteur correspond à une erreur typique.

### Correspondance avec le cours ALEA

Les missions suivent les chapitres 2 et 3 du polycopié. Le chapitre 1 (tribus, probabilités conditionnelles, variables discrètes, fonction génératrice) sert de prérequis.

| Mission | Notions travaillées | À ouvrir après (polycopié) | État |
|---|---|---|---|
| 1. Exponentielle | Densité, minimum et maximum, identification du capteur | 2.II.2 Loi exponentielle | Terminée |
| 2. Loi mixte | Fonction de répartition, saut, espérance | 2.I.6 Espérance et 2.II.2 | Validée |
| 3. Changement de variable | Méthode de la fonction de répartition, espérance infinie | 2.II.5, variante de la loi de Cauchy | Validée |
| 4. Cible localisée | Densité d’un couple, marginales, covariance, indépendance | 2.III.7 Indépendance | Validée |
| 5. Somme | Convolution, fonction caractéristique, loi normale et table | 2.III.10 Fonction caractéristique | Validée |
| 6. Simulation | Inversion avec saut, loi à densité, uniforme dans un demi-disque, indépendance des tirages | 3.III Simulation de lois | Validée |
| 7. Tchebychev et bosses glissantes | Convergences en probabilité et presque sûre, Borel-Cantelli | 3.I.3 Types de convergence | Validée |
| 8. Grands nombres | Loi des grands nombres et son hypothèse | 3.I.6 Loi des grands nombres | Validée |
| 9. Tchebychev ou TCL | Convergence en loi, choix de l’outil | 3.I.5 Théorème central limite | Validée |
| 10. Approximations | Binomiale vers Poisson ou normale, correction de continuité | 3.I.4 et 3.I.5 | Validée |
| 11. Monte Carlo | Nombre de tirages sans connaître $p$ | 3.II Monte Carlo | Validée |

La mission 1 n’utilise que l’indépendance d’événements pour le minimum et le maximum : elle peut donc précéder les couples.

<a id="mission-exponentielle"></a>

## 1. Bloc exponentielle

Le bloc est terminé et codé. Il part de la loi exponentielle, vue comme le temps d’attente d’un signal. Il traite le minimum et le maximum de capteurs indépendants, puis l’identification du capteur.

| Question | Étapes | Distracteurs |
|---|---|---|
| Minimum | 1. Quantité · 2. Hypothèse d’indépendance · 3. Expression | Validés |
| Maximum | Les trois mêmes étapes, puis 4. Densité par dérivation du produit | Cinq, dont l’intégration au lieu de la dérivation |

**Contrôle automatique complémentaire.** L’intégrale de la densité doit valoir un.

**Valeurs et distracteurs codés, validés le 22 décembre 2026 (D19).** Deux balises indépendantes, d’attentes exponentielles $T_A$ (moyenne 10 minutes) et $T_B$ (moyenne 15 minutes) ; $U$ est leur minimum et $V$ leur maximum. Le texte exact des distracteurs validés le 18 décembre n’était pas dans le récapitulatif : ceux-ci ont été rédigés le 22 décembre. Les commentaires complets sont dans [balises.js](../engine/missions/balises.js).

| Étape | Réponse | Distracteurs et erreur typique |
|---|---|---|
| 1. Minimum, quantité | $\mathrm{P}(U>t)$, par une intersection | $\mathrm{P}(U\le t)$ par une intersection : événement du maximum · réunion au lieu d’intersection · $\mathrm{P}(U=t)$, toujours nulle |
| 2. Minimum, hypothèse | Indépendance | Même loi · événements incompatibles · absence de mémoire |
| 3. Minimum, expression | $1-e^{-t/6}$ | $1-e^{-t/25}$ : moyennes additionnées · $e^{-t/6}$ : complémentaire oublié · produit des fonctions de répartition : loi du maximum |
| 4. Maximum, quantité | $\mathrm{P}(V\le t)$, par une intersection | $\mathrm{P}(V>t)$ par une intersection : méthode du minimum · réunion · loi de $T_A+T_B$, l’erreur du sergent |
| 5. Maximum, expression | $(1-e^{-t/10})(1-e^{-t/15})$ | $1-e^{-t/6}$ : loi du minimum · somme, de limite 2 · complémentaire |
| 6. Lecture sur le graphe | 38 minutes, à une minute près : $F_V(t)=0{,}9$ sur la plus basse de quatre courbes sans légende | 34,5 : courbe de B, 90 % pour chacune · 23 : courbe de A · 13,8 : courbe de $U$ · 25 : moyennes additionnées · 19 : moyenne de $V$ |
| 7. Densité du maximum | $\frac{1}{10}e^{-t/10}(1-e^{-t/15})+\frac{1}{15}e^{-t/15}(1-e^{-t/10})$ | Produit des dérivées (intégrale 0,04) · somme des densités (2) · intégration au lieu de la dérivation · dérivée intérieure oubliée (13) · densité du minimum (1, donc le contrôle seul ne suffit pas) |
| 8. Identification | $\mathrm{P}(T_A<T_B)=0{,}6$ | 0,5 : équiprobabilité · 0,4 : moyennes comparées au lieu des taux |

<a id="mission-loi-mixte"></a>

## 2. Loi mixte et fonction de répartition

Cette mission distincte, intégrée au jeu, porte sur la fonction de répartition et ses propriétés, avec une loi mixte : ni absolument continue ni discrète.

- **Contexte retenu.** L’analogie du feu rouge, transposée en point de contrôle ou barrage militaire.
- **Modèle.** L’attente est nulle si la voie est libre ; sinon elle suit une loi continue.

**Valeurs.** La voie est libre avec la probabilité 0,4. Sinon, l’attente suit une loi exponentielle de moyenne 10 minutes.

$$
F(t) = \begin{cases} 0 & \text{si } t < 0 \\ 1 - 0{,}6\,e^{-t/10} & \text{si } t \ge 0 \end{cases}
$$

| Étape | Réponse | Distracteurs et erreur typique |
|---|---|---|
| 1. $\mathrm{P}(T = 0)$ | 0,4, le saut de $F$ en 0 | 0 : « une probabilité ponctuelle est toujours nulle » |
| 2. Expression de $F$ pour $t \ge 0$ | $1 - 0{,}6\,e^{-t/10}$ | $1 - e^{-t/10}$ : probabilité conditionnelle sachant la voie fermée · $0{,}6\,(1 - e^{-t/10})$ : le saut manque et la limite vaut 0,6 |
| 3. Nature de la loi | Ni discrète ni absolument continue | À densité $0{,}06\,e^{-t/10}$ : son intégrale vaut 0,6 et non 1 |
| 4. $\int_0^{+\infty}\mathbf{1}_{\{T>t\}}\,dt$, une issue $\omega$ fixée | $T(\omega)$ | 1 : hauteur prise pour l’aire · $\mathrm{P}(T>t)$ : espérance et intégrale confondues · $+\infty$ |
| 5. Formule de l’espérance, par Fubini-Tonelli | $\int_0^{+\infty}(1-F(t))\,dt$ | $\int F$ : complémentaire oublié · $1-\int F$ : complémentaire hors de l’intégrale · $\int t\,(1-F)$ : facteur de la formule à densité (60) |
| 6. Attente moyenne, avec cette formule | 6 minutes | 10 : espérance conditionnelle sachant la voie fermée · 4 : poids inversés |
| 7. Décision : marge suffisante dans 95 % des cas | $10\ln 12 \approx 24{,}85$, soit 24,9 minutes par excès (24,8 accepté) | $10\ln 20 \approx 30{,}0$ : calcul conditionnel sachant la voie fermée |

**Contrôle automatique.** $F$ est croissante, nulle avant 0, vaut 0,4 en 0 et tend vers 1.

<a id="mission-changement"></a>

## 3. Le faisceau : changement de variable

Un émetteur tournant est placé à 1 km d’une route rectiligne. Une colline arrête les éclairs vers l’ouest. L’angle $\Theta$ est uniforme sur $\left]0, \frac{\pi}{2}\right[$ et l’éclair touche la route à la distance $X = \tan\Theta$ du point le plus proche, en kilomètres.

**Pourquoi un seul côté.** Avec les deux côtés, $X$ suit la loi de Cauchy, déjà traitée dans le cours, le TD (z2ZN) et le TP1 (Q07). Ici, réciter ses formules est une erreur repérable.

**Étapes codées, validées le 22 décembre 2026 (D25).** Cinq étapes, puis une sixième ajoutée le 24 décembre (D65) : 70 points. Les commentaires complets sont dans [faisceau.js](../engine/missions/faisceau.js), l’énoncé et le corrigé dans `Qm3f.tex`.

| Étape | Points | Réponse | Distracteurs et erreur typique |
|---|---:|---|---|
| 1. Fonction de répartition | 10 | $\frac2\pi\arctan x$ | $\frac12+\frac1\pi\arctan x$ : Cauchy récitée · $\frac1\pi\arctan x$ : longueur de l’intervalle · $\frac2\pi\tan x$ : inverse oubliée |
| 2. Densité | 10 | $\frac{2}{\pi(1+x^2)}$ | $\frac2\pi$ : l’erreur du sergent, intégrale infinie · $\frac2\pi(1+x^2)$ : dérivée de la tangente · $\frac{1}{\pi(1+x^2)}$ : Cauchy, intégrale $\frac12$ |
| 3. $\mathrm{P}(X\le 1)$ | 10 | 0,5 | 0,25 : ouest compté · 0,637 : densité constante · 0,318 : densité prise pour une probabilité · 0,785 : angle · 1 |
| 4. Espérance de $X$ | 10 | $+\infty$ | 1 km : $\tan(\mathrm{E}(\Theta))$ · 1 km : médiane · $+\infty$ car $X$ n’est pas bornée : bonne valeur, mauvaise raison · finie : intégrale crue convergente |
| 5. Décision : longueur à surveiller pour voir 90 % des éclairs | 20 | $\tan(0{,}45\pi)\approx 6{,}3$ km | 3,08 : Cauchy · 1,8 : impacts réguliers · 1,41 : angle · 1,26 : facteur $\frac2\pi$ oublié · 0,9 : proportion · 0,025 : calculatrice en degrés |
| 6. Halte : où garer le convoi (D65) | −11 à 10 | de 2,5 à 4 km | « le plus loin possible » : 3 points · 1 km, la médiane : −2 |

**Contrôle automatique.** L’intégrale de la densité redonne la fonction de répartition ; au bilan, un histogramme simulé est comparé à la densité.

### Où faire halte (D65, codée et validée le 24 décembre 2026)

**L’idée de départ ne tient pas.** Le joueur devait placer un guetteur, qui voit la route à 1 km de chaque côté. Les éclairs sont de plus en plus rares en s’éloignant : le meilleur poste est toujours à 1 km de $O$, où il voit 70 % des éclairs, contre 30 % à 2 km et 14 % à 3 km. Un second guetteur se place juste après le premier, à 3 km. Une fois la densité connue, il n’y a plus rien à décider. C’est le défaut des lieux retirés de la mission 9.

**Ce qui tient : placer le convoi.** Il doit éviter les éclairs, et deux raisons s’opposent. Près de $O$, il risque d’être éclairé ; loin de $O$, il perd du temps.

**Ce que lit le joueur.** « Le convoi doit s’arrêter sur la route, à l’est de $O$. Pendant la halte, l’émetteur envoie un seul éclair. S’il tombe à moins de 500 m du convoi, le convoi est repéré. À quelle distance de $O$ garez-vous le convoi ? » La règle des points est écrite juste au-dessus de la route. Le sergent se trompe : « Garons-nous le plus loin possible. Là-bas, on ne risque rien. »

**Ce que fait le joueur.** Il fait glisser le convoi le long de la route, dans la vallée en 3D ou sur le dessin, ou il tape la distance : de 0 à 8 km, par pas de 500 m. Il valide une seule fois. L’écran affiche la distance et les points perdus en route, mais pas le risque : c’est à lui de le calculer. Il peut aussi l’estimer avec les éclairs de « Essayer sur place ».

**Points.** On part de 20. Chaque kilomètre coûte 2 points. Chaque tranche de 10 % de risque en coûte 6. On arrondit à l’entier.

| Distance de $O$, en km | 0 | 0,5 | 1 | 2 | 3 | 4 | 6 | 8 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Risque d’être repéré | 30 % | 50 % | 33 % | 13 % | 7 % | 4 % | 2 % | 1 % |
| Points | 2 | −11 | −2 | 8 | **10** | **10** | 7 | 3 |

- Le meilleur choix rapporte 10 points, de 2,5 à 4 km : le joueur n’a pas à viser un point exact.
- « Le plus loin possible » rapporte 3 points, et la médiane, 1 km, en coûte 2.
- Un choix compte comme juste, pour le bonus et l’écran enseignant, s’il rapporte au moins 9 points : de 2,5 à 5 km.
- Les points dépendent du risque choisi, pas du tirage : on ne perd rien par malchance, comme à la mission 9 (D27).

**Le calcul.** À la distance $g$, le risque vaut $\mathrm{P}(g-0{,}5\le X\le g+0{,}5)=F(g+0{,}5)-F(g-0{,}5)$. À 3 km : $F(3{,}5)-F(2{,}5)\approx 0{,}823-0{,}758=0{,}065$, donc $20-6-3{,}9\approx 10$ points. Piège : en $O$, la moitié ouest de la zone est derrière la colline, donc $F(-0{,}5)=0$ et le risque est de 30 %, moins qu’à 500 m, où il atteint 50 %.

**Ce que cela apporte.** Les cinq étapes actuelles ne font calculer que des $F(x)$. Celle-ci fait utiliser la probabilité d’un intervalle, puis comparer deux coûts.

**Correction.** Le convoi reste à la place choisie, 200 éclairs tombent, ceux qui l’auraient repéré s’allument. Une courbe montre les points selon la distance, avec le choix du joueur et le sommet.

**Place dans la mission.** Sixième étape, après les cinq autres, inchangées. La mission passe de 60 à 70 points et demande environ 3 minutes de plus. Une partie où la mission était finie la retrouve ouverte sur cette étape.

**En 3D.** La caméra recule pour montrer 8 km de la vraie route, avec ses bornes ; les lieux 4 et 5 s’effacent. L’échelle suit la distance ouest-est, donc le virage après 7 km paraît un peu long. L’énoncé et le corrigé sont la dernière question de `Qm3f.tex`.

<a id="mission-cible"></a>

## 4. Cible localisée : couples de variables

Deux capteurs donnent chacun une coordonnée de la cible. La mission oppose une zone carrée à un demi-disque, pour que la densité d’un couple ne soit plus confondue avec un produit de marginales. Le demi-disque remplace le disque, déjà traité dans le recueil de TD (exercice T8Ws : densité du couple et loi de $X$).

| Zone | Densité du couple | Marginales | Covariance | Indépendance |
|---|---|---|---|---|
| Carré $[-1,1]^2$ | $\frac14$ | uniformes, égales à $\frac12$ | nulle | oui |
| Demi-disque $x^2+y^2\le 1$, $y\ge 0$ | $\frac2\pi$ | $f_X(x)=\frac2\pi\sqrt{1-x^2}$ sur $[-1,1]$, $f_Y(y)=\frac4\pi\sqrt{1-y^2}$ sur $[0,1]$ | nulle | non |

**Pourquoi demander la marginale de $Y$.** Celle de $X$ est la même que dans le disque du TD. Celle de $Y$ change, et les deux variables n’ont plus la même loi.

**Covariance avant indépendance.** Elle est posée d’abord pour piéger la confusion entre décorrélé et indépendant. Seule la symétrie ouest-est la rend nulle : $\mathrm{E}(Y)=\frac{4}{3\pi}$ n’est pas nulle.

**Étapes codées, validées le 22 décembre 2026 (D23).** Sept étapes de 10 points. Les commentaires complets sont dans [cible.js](../engine/missions/cible.js).

| Étape | Réponse | Distracteurs et erreur typique |
|---|---|---|
| 1. Carré, densité du couple | $\frac14$ | 1 : aire oubliée · $\frac12$ : densité d’une seule coordonnée · 4 : aire |
| 2. Carré, indépendance | Oui, le couple est partout le produit des marginales | Oui, car uniforme : bonne conclusion, mauvaise raison · même loi · même cible |
| 3. Demi-disque, densité du couple | $\frac2\pi$ | $\frac1\pi$ : disque entier · $\frac\pi2$ : aire · $\frac14$ : carré · $\frac12$ : moitié du carré |
| 4. Demi-disque, marginale de $Y$ | $\frac4\pi\sqrt{1-y^2}$ | 1 : supposée uniforme · $\frac2\pi\sqrt{1-y^2}$ : moitié ouest oubliée (intégrale $\frac12$) · $2\sqrt{1-y^2}$ : densité oubliée ($\frac\pi2$) · $\frac2\pi$ : pas d’intégration |
| 5. Demi-disque, covariance | Nulle, par symétrie ouest-est | Nulle, car indépendantes : bonne valeur, mauvaise raison · positive, car $\mathrm{E}(Y)>0$ · négative |
| 6. Demi-disque, question clé | Non : le produit est positif là où la densité du couple est nulle (exemple en correction : $(0{,}8\,;0{,}8)$, 0,292) | Oui, covariance nulle : l’erreur du sergent · oui, car uniforme · non, car lois différentes : bonne conclusion, mauvaise raison |
| 7. Décision : on mesure $X=0{,}8$, jusqu’où chercher $Y$ ? | 0,6 km | 1 : information ignorée · 0,2 : contrainte linéaire · 0,36 : racine oubliée |

**Contrôle automatique.** Un point hors du support, et un point proche d’un coin nord du carré où le produit des marginales est positif alors que la densité du couple est nulle.

<a id="mission-somme"></a>

## 5. L’heure de départ : somme de variables

**Codée, validée le 22 décembre 2026 (D28).** Six étapes, 70 points. Les commentaires complets sont dans [depart.js](../engine/missions/depart.js), l’énoncé et le corrigé dans `Lx7s.tex`.

**Partie A, convolution.** Deux barrages imposent des attentes indépendantes $X$ et $Y$, exponentielles de moyenne 10 minutes. On pose $S = X + Y$ et $\lambda = \frac{1}{10}$.

| Étape | Points | Réponse | Distracteurs et erreur typique |
|---|---:|---|---|
| 1. Bornes de la convolution | 10 | De 0 à $t$ | de 0 à $+\infty$ · de $t$ à $+\infty$ · de $-t$ à $t$ : support oublié |
| 2. Densité de $S$ | 10 | $\lambda^2 t\,e^{-\lambda t}$ | $\lambda^2 e^{-\lambda t}$ : intégration oubliée · $2\lambda e^{-2\lambda t}$ : minimum · $\frac{\lambda}{2} e^{-\lambda t/2}$ : même moyenne, l’erreur du sergent |
| 3. $\mathrm{P}(S > 20)$ | 10 | $3e^{-2} \approx 0{,}406$ | 0,018 : chaque attente dépasse 20 · 0,368 : exponentielle de moyenne 20 · 0,594 : contraire · 0,135 et 0,271 : terme oublié · 0,5 : moyenne prise pour médiane |

**Partie B, fonction caractéristique et décision.** Les deux étapes de route ont des durées normales indépendantes : espérance 40 et écart type 3, espérance 30 et écart type 4.

| Étape | Points | Réponse | Distracteurs et erreur typique |
|---|---:|---|---|
| 4. Fonction caractéristique de $T_1+T_2$ | 10 | $\varphi_1\varphi_2$, par indépendance | $\varphi_1\varphi_2$, car normales : mauvaise raison · $\varphi_1+\varphi_2$ : vaut 2 en 0 · en $\frac t2$ : moyenne |
| 5. Loi de la durée de route | 10 | Normale, espérance 70, écart type 5 | écart type 7 : l’erreur du sergent · écart type 25 : variance · « on ne peut pas savoir » : indépendance oubliée |
| 6. Décision : durée à annoncer pour 5 % de retards | 20 | $70 + 1{,}645 \times 5 \approx 78{,}2$ minutes | 79,8 : quantile bilatéral · 76,4 : quantile à 90 % · 81,5 : écart type 7 · 111,1 : variance · 71,6 : écart type oublié · 61,8 : mauvais côté · 70 : moyenne |

L’étape 6 donne trois valeurs de la table normale ; le joueur choisit la bonne.

**Contrôle automatique.** Comparaison des deux lois avec une simulation ; au bilan, 1 000 trajets simulés face à la densité normale.

<a id="mission-simulation"></a>

## 6. Le simulateur : simulation de lois

**Codée, validée le 22 décembre 2026 (D30).** Cinq étapes, 60 points. Les commentaires complets sont dans [simulateur.js](../engine/missions/simulateur.js), l’énoncé et le corrigé dans `Nw2k.tex`.

Le joueur dispose de variables $U$ et $V$ indépendantes, uniformes sur $]0, 1[$. Il simule trois lois déjà rencontrées : l’attente de la mission 2, l’impact de la mission 3 et la cible de la mission 4.

| Étape | Points | Réponse | Distracteurs et erreur typique |
|---|---:|---|---|
| 1. Attente au barrage | 20 | 0 si $U \le 0{,}4$, sinon $-10\ln\dfrac{1 - U}{0{,}6}$ | sans condition : attentes négatives · $-10\ln(1 - U)$ si $U > 0{,}4$ : toute attente dépasse 5 minutes · $1-0{,}6\,e^{-U/10}$ : $F$ au lieu de son inverse |
| 2. Impact du faisceau | 10 | $\tan\left(\frac{\pi U}{2}\right)$ | $\frac2\pi\arctan U$ : $F$ au lieu de son inverse · $\tan U$ : angle limité à 1 radian · $\frac{\pi U}{2}$ : l’angle, pas l’impact |
| 3. Cible à moins de 500 m du centre | 10 | 0,25 | 0,5 : moitié du rayon · 0,125 : disque entier · 0,393 : aire non divisée · 0,75 : contraire |
| 4. Distance au centre, avec l’angle $\pi V$ | 10 | $\sqrt U$, car $\mathrm{P}(R \le r) = r^2$ | $U$ : l’erreur du sergent · $U^2$ : $F$ au lieu de son inverse · $2U$ : densité prise pour une formule |
| 5. Même $U$ pour le rayon et l’angle | 10 | Points sur une même courbe | uniformes, car chacun a la bonne loi : marginales et couple confondus · entassés au centre · hors de la zone |

$\sqrt{1-U}$ et $-10\ln\frac{U}{0{,}6}$ pour $U<0{,}6$ sont aussi justes : ne jamais les ajouter comme distracteurs.

**Nuage de la formule choisie.** Aux étapes 1, 2 et 4, une mauvaise réponse affiche 500 tirages de la formule essayée, face à la loi voulue. Une fois l’étape finie, la bonne formule s’affiche aussi.

**Contrôle automatique.** Les tests comparent chaque formule à la loi voulue sur 20 000 tirages : seule la bonne convient.

<a id="mission-tchebychev"></a>

## 7. Convergence en probabilité avec Tchebychev

Mission validée. Le théorème central limite en est exclu, car il n’a pas encore été vu en cours à ce stade.

**Modèle.** Chaque mesure est la vraie valeur plus un bruit. Les mesures sont indépendantes, de même loi et de variance connue. Valeurs du jeu : $\sigma = 2$ m, $\varepsilon = 0{,}5$ m, risque de 5 %.

**Moyenne de $n$ mesures (trois étapes : espérance, variance, hypothèse)**

- Variance : $\dfrac{\sigma^2}{n}$.
- Loi de la moyenne : la condition est l’indépendance et un bruit gaussien ; la décorrélation seule ne suffit pas.
- Distracteurs sur la variance : $\sigma^2$, $\dfrac{\sigma^2}{\sqrt n}$, $n\sigma^2$, $\dfrac{\sigma}{n}$.

**Question de décision.** Combien de mesures pour que la probabilité d’un écart supérieur à $\varepsilon$ passe sous 5 % ?

$$
n > \frac{20\,\sigma^2}{\varepsilon^2} = \frac{20 \times 4}{1/4} = 320
$$

| Distracteur numérique | Erreur typique | Valeur |
|---|---|---:|
| Oubli du carré sur $\varepsilon$ | $\dfrac{20\,\sigma^2}{\varepsilon}$ | 160 |
| Inégalité inversée | un vingtième au lieu de vingt : moins d’une mesure, gardé comme piège de cohérence | 0,8 |

**Tension de jeu.** Tchebychev est sûr mais pessimiste. La simulation converge bien plus vite, et chaque mesure coûte.

### Bosses glissantes : convergence presque sûre

Ce contre-exemple est placé dans la même mission, avec le même capteur et la même décision. Il fait sentir qu’une suite peut converger en probabilité sans converger presque sûrement.

**Signal.** À chaque tour, le capteur renvoie un pic de plus en plus étroit qui se décale jusqu’à faire le tour de la plage, puis on recommence plus fin.

1. La probabilité d’un pic au tour $n$ tend vers zéro : vrai, c’est la convergence en probabilité.
2. Pour une trajectoire donnée, le pic revient une infinité de fois : la trajectoire ne converge pas vers zéro.

**Distracteurs de la question sur une trajectoire (validés)**

- La probabilité du pic tend vers zéro, donc chaque trajectoire converge.
- Le pic ne revient qu’un nombre fini de fois, parce qu’il devient plus rare.
- La trajectoire converge vers zéro sauf sur un ensemble de probabilité nulle : c’est la définition de la convergence presque sûre, appliquée à tort, car ici aucune trajectoire ne converge.

**Contrôle automatique.** Le nombre de pics sur les cent premiers tours, comparé à la simulation.

### Complément : Borel-Cantelli et deux échos

| Écho | Réponse | Erreur typique visée |
|---|---|---|
| Probabilité $\frac{1}{n^2}$ au tour $n$, indépendance inconnue | Il disparaît presque sûrement : la somme converge | « Il faut l’indépendance » : seule la seconde partie du lemme la demande |
| Présent au tour $n$ quand $R<\frac1n$, avec un seul tirage uniforme $R$ | Il disparaît presque sûrement, dès que $\frac1n\le R$ | « La somme diverge, donc il revient » : les tours ne sont pas indépendants |

Le second écho remplace celui de probabilité $\frac1n$ à tours indépendants, qui est l’exemple même du cours.

### Étapes codées, validées le 22 décembre 2026 (D24)

Huit étapes, 90 points. Les commentaires complets sont dans [pont.js](../engine/missions/pont.js), l’énoncé et le corrigé dans `Vt6p.tex`.

| Étape | Points | Réponse | Distracteurs |
|---|---:|---|---|
| 1. Espérance de $M_n$ | 10 | $d$ | $\frac dn$ · $nd$ · dépend des mesures |
| 2. Variance de $M_n$ | 10 | $\frac{\sigma^2}{n}$ | les quatre validés ci-dessus |
| 3. Condition pour que $M_n$ soit exactement normale | 10 | Bruits indépendants et normaux | décorrélés et normaux · indépendants de même loi · espérance nulle et variance connue |
| 4. Nombre de mesures avec Tchebychev | 20 | 320 (321 accepté) | 160 et 80 : carrés oubliés · 16 : risque oublié · 0,8 ou 1 : inégalité inversée |
| 5. Bosses, convergence en probabilité | 10 | Oui, $\mathrm{P}(E_n=1)=\frac1k$ | oui, l’écho finit par éviter le pont · non, probabilité positive · non, somme divergente |
| 6. Bosses, trajectoire | 10 | Non, un passage par balayage | les trois validés ci-dessus |
| 7. Écho $\frac{1}{n^2}$ | 10 | Oui, la somme converge | oui, le terme tend vers 0 · il faut l’indépendance · non |
| 8. Écho $R<\frac1n$ | 10 | Il disparaît presque sûrement | il revient, la somme diverge · il disparaît, car $\frac1n\to0$ · on ne peut rien dire |

**Découpage des bosses.** Le balayage $k$ compte $k$ cases, donc $k$ tours. Sur les cent premiers tours, le pont est touché 13 ou 14 fois.

<a id="mission-lgn"></a>

## 8. Le capteur menteur : loi des grands nombres

**Codée, validée le 22 décembre 2026 (D26).** Cinq étapes, 60 points : 20 pour l’étape 2, 10 pour les autres. Les commentaires complets sont dans [menteur.js](../engine/missions/menteur.js), l’énoncé et le corrigé dans `Zk4n.tex`. L’équipe fait la moyenne $\bar X_n$ des impacts de la mission 3, indépendants et de même loi que $X=\tan\Theta$, pour savoir où poster une patrouille. Plus elle mesure, plus la moyenne s’éloigne. L’énoncé rappelle $\mathrm{P}(X\le x)=\frac2\pi\arctan x$.

| Étape | Réponse | Distracteurs et erreur typique |
|---|---|---|
| 1. Hypothèse de la loi des grands nombres qui manque | Une espérance finie | L’indépendance · la même loi · un bruit gaussien, qui n’est jamais exigé |
| 2. $\mathrm{E}(\min(X,10))$ | $\frac1\pi\ln 101+10\left(1-\frac2\pi\arctan 10\right)\approx 2{,}10$ km | 1,47 : éclairs au-delà de 10 km oubliés · 0,63 : ceux en deçà oubliés · 3,57 et 2,94 : facteur 2 de trop dans la primitive · 1 : médiane · 10 : le plafond |
| 3. Vers quoi tend $\bar X_n$ ? | $+\infty$ presque sûrement : elle dépasse à terme $\mathrm{E}(\min(X,A))$, pour tout $A$ | 1 km, la médiane · 2,10 km : le plafond 10 pris pour la vérité · elle oscille sans dériver |
| 4. Probabilité qu’un éclair au moins sur cent tombe au-delà de 100 km | $1-\left(\frac2\pi\arctan 100\right)^{100}\approx 0{,}47$ | 0,006 : un seul éclair · 0,64 : probabilités additionnées · 0,53 : événement contraire |
| 5. Décision | Renoncer à la moyenne, garder une proportion d’éclairs vus | Débrancher l’appareil, qui fonctionne · multiplier les mesures par cent, ce qui aggrave la dérive · écarter les éclairs au-delà de 10 km : résultat fixé par le seuil choisi |

L’étape 4 explique les sauts : un seul éclair au-delà de 100 km ajoute plus de 1 km à une moyenne de cent mesures. Tchebychev ne s’applique pas non plus, faute de variance.

**Au verdict.** Deux courbes de moyennes cumulées s’affichent : celle d’un capteur gaussien se stabilise, celle des impacts monte par sauts. L’axe des mesures est logarithmique, jusqu’à 100 000 : sur une échelle ordinaire, la courbe paraît souvent se stabiliser. La médiane, elle, se stabilise à 1 km.

**Contrôle automatique.** Médiane simulée des moyennes : environ 3,8 km pour 100 mesures, 5,3 pour 1 000 et 6,7 pour 10 000.

<a id="mission-tcl"></a>

## 9. Convergence en loi : choisir entre Tchebychev et le théorème central limite

Le joueur choisit son outil face à la même décision, et ce choix détermine ses points : 320 mesures sûres avec Tchebychev, ou 64 mesures avec le théorème central limite, avec un risque si la moyenne de 64 mesures est encore loin d’une loi gaussienne.

**Question 1, loi limite.** $\sqrt n\,(\bar X_n - \mu)$ converge en loi vers $\mathcal N(0, \sigma^2)$.
Distracteurs : variance $\sigma^2/n$ ; variance qui tend vers l’infini ; Dirac en zéro, qui est la limite de la moyenne centrée seule.

**Question 2, intervalle de confiance.** Avec $\sigma = 2$ et un écart de 0,5, la condition $\dfrac{2\sigma}{\sqrt n} < 0{,}5$ donne 64 mesures.
Distracteur : oublier le facteur deux, ce qui donne 16 mesures.

**Deux capteurs, une chance sur deux chacun.** Tous deux ont un bruit centré d’écart type 2 m, annoncé au joueur. Dans un défi, tous les joueurs reçoivent le même capteur (D67) : la chance ne les départage pas.

| Capteur | Loi du bruit | Risque réel d’un écart supérieur à 0,5 m avec 64 mesures |
|---|---|---:|
| Gaussien | $\mathcal N(0, 4)$ | 4,6 % : la promesse des 5 % est tenue |
| À pics rares, franchement asymétrique | $c\,(B - p) + G$, avec $B$ de Bernoulli de paramètre $p = \frac{1}{500}$, $G$ gaussien d’écart type 0,5 m indépendant de $B$, et $c \approx 43{,}3$ m | 11,2 % : la promesse n’est pas tenue |

**Essayer avant de choisir (D64).** Le joueur mesure une cible placée à 100 m exactement, autant de fois qu’il veut jusqu’à dix, pour 1 point par mesure. Il compare les erreurs à l’écart type annoncé de 2 m. Des mesures très resserrées signalent que la variance vient d’ailleurs, de pics rares encore invisibles. L’écran montre l’allure des deux sortes d’appareils ; relier chaque sorte au bon choix reste au joueur.

**Quand le pari rate.** Le pari rate si le risque réel du capteur dépasse 5 % avec 64 mesures, donc avec le capteur à pics rares. La sanction porte sur le choix de l’outil et non sur la chance du tirage. Au verdict, une simulation de nombreuses séries de 64 mesures montre ce risque au joueur.

**Barème, divisé par dix le 22 décembre 2026 (D27).** Un point pour dix mesures économisées sur 400, moins 60 points si le pari rate, arrondi à l’entier. L’équilibre de D12 est conservé.

| Choix | Mesures | Capteur gaussien | Capteur à pics rares | Moyenne sans essai |
|---|---:|---:|---:|---:|
| Tchebychev | 320 | 8 | 8 | **8** |
| Théorème central limite | 64 | 34 | **−26** | **4** |

Le score peut être négatif, y compris le cumul : sinon la pénalité disparaîtrait pour qui commence par cette mission.

### Étapes codées, validées le 22 décembre 2026 (D27)

Quatre étapes. Les commentaires complets sont dans [appareil.js](../engine/missions/appareil.js), l’énoncé et le corrigé dans `Rw8d.tex`.

| Étape | Points | Réponse | Distracteurs |
|---|---:|---|---|
| 1. Limite en loi de $\sqrt n\,(M_n-d)$ | 10 | Loi normale centrée, de variance $\sigma^2$ | variance $\frac{\sigma^2}{n}$ · constante 0 · variance infinie |
| 2. Nombre de mesures, deux écarts types | 10 | 64 (65 et 62 acceptés) | 16 : facteur 2 oublié · 32 : facteur 2 non élevé au carré · 8 : $\sqrt n$ · 320 : Tchebychev |
| 3. Pari, après des essais payants | 8, 34 ou −26, moins 1 par essai | Dépend du capteur ; un seul essai | — |
| 4. Le TCL garantit-il 5 % à 64 mesures ? | 10 | Non, il ne dit pas à partir de quel $n$ l’approximation est bonne | oui, car $64>30$ · oui, hypothèses vérifiées · non, réservé aux bruits normaux : mauvaise raison |

**Combien d’essais prendre.** Gain moyen de l’étape 3, essais payés, pour un joueur qui prend 64 mesures quand l’écart type observé est compris entre 1 et 4 m, et 320 sinon (20 000 parties simulées, vérifié par `tests/appareil.test.js`) :

| Essais | 0 | 1 | 2 | 3 | 4 | 5 | 10 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Gain moyen | 8 | 13,5 | 15,6 | **16,1** | 15,8 | 15,2 | 10,9 |

Le prix des essais se retire du gain, mais pas du jugement : le bilan de la mission dépend des réponses seules.

Le maximum affiché est 64, mais un joueur qui reçoit le capteur à pics rares ne peut dépasser 38. Un essai retire 1 point à ces maximums.

<a id="mission-approximations"></a>

## 10. L’état du matériel : approximations

**Codée, validée le 22 décembre 2026 (D29).** Cinq étapes, 60 points. Les commentaires complets sont dans [materiel.js](../engine/missions/materiel.js), l’énoncé et le corrigé dans `Bq5t.tex`.

**Situation A, événement rare.** 500 balises tombent en panne indépendamment, avec la probabilité 0,004 chacune.

**Situation B, grand effectif.** 225 caisses sont abîmées indépendamment, avec la probabilité 0,2 chacune. Le critère du cours pour la loi de Poisson ($p\le 0{,}1$) n’est pas rempli.

| Étape | Points | Réponse | Distracteurs et erreur typique |
|---|---:|---|---|
| 1. A : loi approchée | 10 | Poisson de paramètre 2 | paramètre 0,004 : $p$ au lieu de $np$ · normale : l’erreur du sergent · exponentielle : durée |
| 2. A : probabilité d’aucune panne | 10 | $e^{-2} \approx 0{,}135$ (exacte 0,135) | 0,996 : une seule balise · 0,865 : contraire · 0,271 : une panne · 0 |
| 3. B : loi approchée | 10 | Normale, espérance 45, écart type 6 | écart type 36 : variance · Poisson 45 : pas un événement rare · variance 45 : celle de Poisson |
| 4. B : probabilité que 50 caisses suffisent | 10 | $\Phi\!\left(\frac{50{,}5 - 45}{6}\right) \approx 0{,}820$ (exacte 0,821) | 0,797 : correction oubliée · 0,560 : variance · 0,18 : contraire · 0,773 : correction inversée |
| 5. Décision : stock minimal pour 95 % des cas | 20 | 55 (exact : 0,941 avec 54, 0,957 avec 55) | 54 : arrondi vers le bas · 57 : quantile bilatéral · 53 : quantile à 90 % · 47 : écart type oublié · 45 : moyenne · 104 et 105 : variance |

**Contrôle automatique.** Comparaison avec la probabilité binomiale exacte, dans les tests et au bilan.

<a id="mission-monte-carlo"></a>

## 11. Le croissant : Monte Carlo

**Codée, validée le 22 décembre 2026 (D31).** Cinq étapes, 60 points. Les commentaires complets sont dans [croissant.js](../engine/missions/croissant.js), l’énoncé et le corrigé dans `Mc9d.tex`.

Le joueur estime la probabilité $p$ qu’un point uniforme sur un terrain de 1 km de côté tombe dans une zone au bord irrégulier. L’estimateur est donné, car le demander serait trop facile. La difficulté est de fixer le nombre de tirages sans connaître $p$. La carte aide : la zone tient dans un rectangle de 500 m sur 200 m, donc $p\le 0{,}1$.

| Étape | Points | Réponse | Distracteurs et erreur typique |
|---|---:|---|---|
| 1. Variance d’une indicatrice | 10 | $p(1-p)$ | $p$ : carré de l’espérance oublié · $\sqrt{p(1-p)}$ : écart type · $\frac{p(1-p)}{n}$ : variance de la moyenne |
| 2. Meilleure majoration | 10 | 0,09, par croissance sur $[0,\frac12]$ | 0,09 car $1-p\le 0{,}9$ : bonne conclusion, mauvaise raison · $\frac14$ : carte ignorée · aucune, car $p$ est inconnu |
| 3. Décision : nombre de tirages | 20 | $\frac{20\times 0{,}09}{0{,}01^2}=18\,000$ (18 001 accepté) | 50 000 : $\frac14$ · 20 000 : 0,1 · 200 000 : 1 · 60 000 : écart type · 500 : l’erreur du sergent · 180 : carré oublié · 900 et 45 : risque oublié ou inversé · 3 400 à 3 600 : TCL |
| 4. Lecture du résultat simulé | 10 | $p$ à moins de 0,01, sauf série malchanceuse, au plus 5 sur 100 | certain : risque oublié · égalité par la loi des grands nombres · 5 % des points mal classés |
| 5. Précision dix fois plus fine | 10 | 100 fois plus de tirages | 10 · $\sqrt{10}$ · 1 |

**Retournement de tension.** Ici, tirer est quasi gratuit : la prudence de Tchebychev ne coûte rien, contrairement aux capteurs des missions 7 et 9.

**Contrôle automatique.** Les tests vérifient que la zone tient dans le rectangle, comparent son aire (0,034) à un quadrillage et contrôlent la précision sur 100 séries.

**Écartés, sur proposition de l’IA.** La traversée d’une zone à obstacles aléatoires, car la mission 8 montre déjà l’effet d’un événement rare sur une moyenne. La comparaison avec le théorème central limite, car c’est le sujet de la mission 9.

<a id="suite"></a>

## Points ouverts et suite

Les onze missions sont écrites et reliées par le [scénario](scenario.md). Le suivi détaillé est dans le [journal de conception](decisions.md#questions-ouvertes).

- [x] Les onze missions sont validées.
- [x] Scénario validé (D16).
- [ ] Vérifier qu’aucune mission ne reprend un exercice d’examen à venir.
- [x] Variantes Monte Carlo écartées (D31).
