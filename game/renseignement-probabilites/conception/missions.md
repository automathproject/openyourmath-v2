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
| 2. Loi mixte | Fonction de répartition, saut, espérance | 2.I.6 Espérance et 2.II.2 | Proposée |
| 3. Changement de variable | Méthode de la fonction de répartition, loi de Cauchy | 2.II.5 Loi de Cauchy | Proposée |
| 4. Cible localisée | Densité d’un couple, marginales, covariance, indépendance | 2.III.7 Indépendance | Validée |
| 5. Somme | Convolution, fonction caractéristique, loi normale et table | 2.III.10 Fonction caractéristique | Proposée |
| 6. Simulation | Inversion, uniforme dans un disque, Box-Müller | 3.III Simulation de lois | Proposée |
| 7. Tchebychev et bosses glissantes | Convergences en probabilité et presque sûre, Borel-Cantelli | 3.I.3 Types de convergence | Validée, sauf Borel-Cantelli, proposé |
| 8. Grands nombres | Loi des grands nombres et son hypothèse | 3.I.6 Loi des grands nombres | Proposée |
| 9. Tchebychev ou TCL | Convergence en loi, choix de l’outil | 3.I.5 Théorème central limite | Validée |
| 10. Approximations | Binomiale vers Poisson ou normale, correction de continuité | 3.I.4 et 3.I.5 | Proposée |
| 11. Monte Carlo | Nombre de tirages sans connaître $p$ | 3.II Monte Carlo | Validée, variantes à trancher |

La mission 1 n’utilise que l’indépendance d’événements pour le minimum et le maximum : elle peut donc précéder les couples.

<a id="mission-exponentielle"></a>

## 1. Bloc exponentielle

Le bloc est terminé. Il part de la loi exponentielle, vue comme le temps d’attente d’un signal. Il traite le minimum et le maximum de capteurs indépendants, puis l’identification du capteur.

| Question | Étapes | Distracteurs |
|---|---|---|
| Minimum | 1. Quantité · 2. Hypothèse d’indépendance · 3. Expression | Validés |
| Maximum | Les trois mêmes étapes, puis 4. Densité par dérivation du produit | Cinq, dont l’intégration au lieu de la dérivation |

**Contrôle automatique complémentaire.** L’intégrale de la densité doit valoir un.

<a id="mission-loi-mixte"></a>

## 2. Loi mixte et fonction de répartition

Cette mission distincte, intégrée au jeu, porte sur la fonction de répartition et ses propriétés, avec une loi mixte : ni absolument continue ni discrète.

- **Contexte retenu.** L’analogie du feu rouge, transposée en point de contrôle ou barrage militaire.
- **Modèle.** L’attente est nulle si la voie est libre ; sinon elle suit une loi continue.

**Valeurs proposées.** La voie est libre avec la probabilité 0,4. Sinon, l’attente suit une loi exponentielle de moyenne 10 minutes.

$$
F(t) = \begin{cases} 0 & \text{si } t < 0 \\ 1 - 0{,}6\,e^{-t/10} & \text{si } t \ge 0 \end{cases}
$$

| Étape | Réponse | Distracteurs et erreur typique |
|---|---|---|
| 1. $P(T = 0)$ | 0,4, le saut de $F$ en 0 | 0 : « une probabilité ponctuelle est toujours nulle » |
| 2. Expression de $F$ pour $t \ge 0$ | $1 - 0{,}6\,e^{-t/10}$ | $1 - e^{-t/10}$ : voie libre oubliée · $0{,}6\,(1 - e^{-t/10})$ : le saut manque et la limite vaut 0,6 |
| 3. Nature de la loi | Ni discrète ni absolument continue | À densité $0{,}06\,e^{-t/10}$ : son intégrale vaut 0,6 et non 1 |
| 4. Attente moyenne | 6 minutes | 10 : voie libre oubliée · 4 : poids inversés |
| 5. Décision : marge suffisante dans 95 % des cas | $10\ln 12 \approx 24{,}8$ minutes | $10\ln 20 \approx 30{,}0$ : voie libre oubliée |

**Contrôle automatique.** $F$ est croissante, nulle avant 0, vaut 0,4 en 0 et tend vers 1.

<a id="mission-changement"></a>

## 3. Le faisceau : changement de variable

Un émetteur tournant est placé à $d = 1$ km d’une route rectiligne. L’angle $\Theta$ de chaque éclair qui atteint la route est uniforme sur $\left]-\frac{\pi}{2}, \frac{\pi}{2}\right[$. L’impact a pour abscisse $X = d\tan\Theta$, mesurée depuis le pied de la perpendiculaire.

| Étape | Réponse | Distracteurs et erreur typique |
|---|---|---|
| 1. Fonction de répartition | $F_X(x) = \dfrac12 + \dfrac1\pi\arctan\dfrac{x}{d}$ | $\dfrac1\pi\arctan\dfrac{x}{d}$ : borne inférieure oubliée, $F$ devient négative |
| 2. Densité | $f_X(x) = \dfrac{d}{\pi\,(d^2 + x^2)}$ | $\dfrac1\pi$ : dérivée oubliée, l’intégrale est infinie · $\dfrac1\pi\left(1 + \dfrac{x^2}{d^2}\right)$ : multiplier par la dérivée de la tangente au lieu de diviser |
| 3. $P(\lvert X\rvert \le d)$ | $\dfrac12$ | $\dfrac14$ : un seul côté compté · 1 : confusion entre $d$ et le bord du support |
| 4. Espérance de $X$ | Elle n’existe pas : $\lvert x\rvert f_X(x)$ n’est pas intégrable | 0 par symétrie : 0 est la médiane, pas l’espérance · $+\infty$ : seule $E(\lvert X\rvert)$ est infinie |

**Contrôle automatique.** L’intégrale de la densité vaut un, puis comparaison avec un histogramme simulé.

<a id="mission-cible"></a>

## 4. Cible localisée : couples de variables

Deux capteurs donnent chacun une coordonnée de la cible. La mission oppose une zone carrée à une zone en disque, pour que la densité d’un couple ne soit plus confondue avec un produit de marginales.

| Zone | Densité du couple | Marginales | Indépendance |
|---|---|---|---|
| Carré | uniforme | uniformes | oui |
| Disque unité | $1/\pi$ sur le disque | non uniformes | non |

**Déroulé de la mission du disque (validé)**

1. Densité du couple : $\dfrac{1}{\pi}$ sur le disque unité.
2. Marginale de $x$ : $f_X(x) = \dfrac{2}{\pi}\sqrt{1 - x^2}$ sur $[-1, 1]$.
3. Covariance : zéro par symétrie. Elle est posée avant l’indépendance pour piéger la confusion entre décorrélé et indépendant.
4. Question clé : la densité du couple est-elle le produit des marginales ?

**Contrôle automatique.** Un point hors du support. Pour le disque, un point près du bord où le produit des marginales est positif alors que la densité du couple est nulle.

<a id="mission-somme"></a>

## 5. L’heure de départ : somme de variables

**Partie A, convolution.** Deux barrages imposent des attentes indépendantes $X$ et $Y$, exponentielles de moyenne 10 minutes. On pose $S = X + Y$ et $\lambda = \frac{1}{10}$.

| Étape | Réponse | Distracteurs et erreur typique |
|---|---|---|
| 1. Bornes de la convolution | $x$ de 0 à $t$ | De 0 à $+\infty$ : support de $f_Y(t - x)$ oublié, l’intégrale diverge |
| 2. Densité de $S$ | $\lambda^2 t\,e^{-\lambda t}$ pour $t \ge 0$ | $\lambda^2 e^{-\lambda t}$ : intégration oubliée · $2\lambda e^{-2\lambda t}$ : c’est la densité du minimum · $\frac{\lambda}{2} e^{-\lambda t/2}$ : même moyenne, mais la somme n’est pas exponentielle |
| 3. $P(S > 20)$ | $3e^{-2} \approx 0{,}406$ | $e^{-4} \approx 0{,}018$ : minimum · $e^{-1} \approx 0{,}368$ : exponentielle de moyenne 20 |

**Partie B, fonction caractéristique et décision.** Les deux étapes de route durent, en minutes, $T_1 \sim \mathcal N(40, 3^2)$ et $T_2 \sim \mathcal N(30, 4^2)$, indépendantes.

| Étape | Réponse | Distracteurs et erreur typique |
|---|---|---|
| 4. $\varphi_{T_1 + T_2}$ | $\varphi_{T_1}\,\varphi_{T_2}$, par indépendance | $\varphi_{T_1} + \varphi_{T_2}$ : vaut 2 en 0 au lieu de 1 |
| 5. Loi de la durée totale | $\mathcal N(70, 5^2)$ | Écart type 7 : écarts types additionnés · écart type 25 : variance prise pour l’écart type |
| 6. Décision : durée à annoncer pour un risque de retard de 5 % | $70 + 1{,}645 \times 5 \approx 78{,}2$ minutes | 79,8 : quantile bilatéral 1,96 · 81,5 : écart type 7 · 111,1 : écart type 25 |

**Contrôle automatique.** Intégrale de la densité égale à un ; $\varphi(0) = 1$ ; comparaison avec une simulation.

<a id="mission-simulation"></a>

## 6. Le simulateur : simulation de lois

Le joueur dispose de variables $U$ et $V$ indépendantes, uniformes sur $]0, 1[$. Il choisit la formule de tirage de chaque élément du trajet.

| Étape | Réponse | Distracteurs et erreur typique |
|---|---|---|
| 1. Attente exponentielle de moyenne 10 | $-10\ln(1 - U)$ | $-\frac{1}{10}\ln(1 - U)$ : paramètre inversé · $1 - e^{-U/10}$ : appliquer $F$ au lieu de son inverse |
| 2. Attente au barrage de la mission 2 | 0 si $U \le 0{,}4$, sinon $-10\ln\dfrac{1 - U}{0{,}6}$ | $-10\ln\dfrac{1 - U}{0{,}6}$ sans condition : attentes négatives · $-10\ln(1 - U)$ si $U > 0{,}4$ : toute attente dépasse 5 minutes |
| 3. Rayon d’un point uniforme dans le disque unité, avec un angle uniforme | $\sqrt U$, car $P(R \le r) = r^2$ | $U$ : la moitié des points tombe dans le quart central de la surface · $U^2$ : fonction de répartition au lieu de son inverse |
| 4. Bruit gaussien centré réduit (Box-Müller) | $\sqrt{-2\ln U}\,\cos(2\pi V)$ | $\sqrt{-2\ln U}\,\cos(2\pi U)$ : même tirage utilisé deux fois · $-2\ln U\,\cos(2\pi V)$ : racine oubliée |

$-10\ln U$ est aussi une réponse juste à l’étape 1, car $U$ et $1 - U$ ont la même loi. Il faut l’accepter ou ne pas la proposer, mais jamais la compter comme un distracteur.

**Contrôle automatique.** Le nuage obtenu avec la formule choisie s’affiche sur la loi attendue. Un mauvais rayon produit un amas visible au centre.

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

### Complément proposé : Borel-Cantelli

Deux échos parasites peuvent apparaître au tour $n \ge 1$. Le joueur dit, pour chacun, s’il finit par disparaître presque sûrement.

| Écho | Réponse | Distracteur et erreur typique |
|---|---|---|
| Probabilité $\frac{1}{n^2}$ au tour $n$ | Il disparaît : la somme converge, sans hypothèse d’indépendance | « Il faut l’indépendance » : elle n’est requise que pour la réciproque |
| Probabilité $\frac1n$ au tour $n$, tours indépendants | Il revient une infinité de fois : la somme diverge | « Il disparaît, car $\frac1n$ tend vers 0 » : confusion entre terme et somme |

Pour les bosses glissantes, la somme diverge aussi, mais les tours ne sont pas indépendants. Le lemme ne conclut pas ; c’est l’argument « un pic par balayage » qui donne la réponse.

<a id="mission-lgn"></a>

## 8. Le capteur menteur : loi des grands nombres

On reprend l’émetteur de la mission 3, dont la position $x_0$ le long de la route est inconnue. Les impacts $X_1, \dots, X_n$ sont indépendants et de même loi que $x_0 + d\tan\Theta$, avec $d = 1$ km. L’équipe estime $x_0$ par leur moyenne. L’énoncé rappelle la densité et la fonction caractéristique $\varphi(t) = e^{i x_0 t - d\lvert t\rvert}$.

| Étape | Réponse | Distracteurs et erreur typique |
|---|---|---|
| 1. Hypothèse de la loi des grands nombres qui manque | L’existence de l’espérance | L’indépendance · la même loi · un bruit gaussien, qui n’est jamais exigé |
| 2. Fonction caractéristique de $\bar X_n$ | $\varphi\!\left(\frac tn\right)^n = e^{i x_0 t - d\lvert t\rvert}$ | $e^{i x_0 t - d\lvert t\rvert/n}$ : puissance $n$ oubliée sur le bruit · $e^{i n x_0 t - n d\lvert t\rvert}$ : c’est celle de la somme |
| 3. $P(\lvert\bar X_{100} - x_0\rvert > 1\text{ km})$ | $\dfrac12$, comme pour un seul impact | $\dfrac{1}{200}$ : risque divisé par $n$ · 0 : loi des grands nombres appliquée à tort |
| 4. Décision | Renoncer à la moyenne | Débrancher l’appareil, qui fonctionne · multiplier les mesures par cent, sans effet |

Tchebychev ne s’applique pas non plus, faute de variance.

**Au verdict.** Deux courbes de moyennes cumulées s’affichent : celle d’un capteur gaussien se stabilise, celle des impacts continue de sauter. La médiane des impacts se stabilise vers $x_0$ : la colonelle peut la montrer, sans la demander, car elle sort du programme.

**Contrôle automatique.** Proportion simulée de moyennes à plus de 1 km de $x_0$, pour $n = 1$, 10 et 100 : elle reste proche de 0,5.

<a id="mission-tcl"></a>

## 9. Convergence en loi : choisir entre Tchebychev et le théorème central limite

Le joueur choisit son outil face à la même décision, et ce choix détermine ses points : 320 mesures sûres avec Tchebychev, ou 64 mesures avec le théorème central limite, avec un risque si la moyenne de 64 mesures est encore loin d’une loi gaussienne.

**Question 1, loi limite.** $\sqrt n\,(\bar X_n - \mu)$ converge en loi vers $\mathcal N(0, \sigma^2)$.
Distracteurs : variance $\sigma^2/n$ ; variance qui tend vers l’infini ; Dirac en zéro, qui est la limite de la moyenne centrée seule.

**Question 2, intervalle de confiance.** Avec $\sigma = 2$ et un écart de 0,5, la condition $\dfrac{2\sigma}{\sqrt n} < 0{,}5$ donne 64 mesures.
Distracteur : oublier le facteur deux, ce qui donne 16 mesures.

**Deux capteurs, une chance sur deux chacun.** Tous deux ont un bruit centré d’écart type 2 m, annoncé au joueur.

| Capteur | Loi du bruit | Risque réel d’un écart supérieur à 0,5 m avec 64 mesures |
|---|---|---:|
| Gaussien | $\mathcal N(0, 4)$ | 4,6 % : la promesse des 5 % est tenue |
| À pics rares, franchement asymétrique | $c\,(B - p) + G$, avec $B$ de Bernoulli de paramètre $p = \frac{1}{500}$, $G$ gaussien d’écart type 0,5 m indépendant de $B$, et $c \approx 43{,}3$ m | 11,2 % : la promesse n’est pas tenue |

**Indice avant de choisir.** Dix mesures de test, gratuites. Le joueur compare leur dispersion à l’écart type annoncé de 2 m. Des mesures très resserrées (écart type empirique proche de 0,5 m) signalent que la variance vient d’ailleurs, de pics rares encore invisibles. Une mesure à plus de 40 m des autres révèle un pic. L’indice laisse un doute : environ 1,3 % des capteurs gaussiens donnent un écart type empirique inférieur à 1 m.

**Quand le pari rate.** Le pari rate si le risque réel du capteur dépasse 5 % avec 64 mesures, donc avec le capteur à pics rares. La sanction porte sur le choix de l’outil et non sur la chance du tirage. Au verdict, une simulation de nombreuses séries de 64 mesures montre ce risque au joueur.

**Barème.** Budget de départ de 400 points ; une mesure coûte un point ; pénalité de 600 points si le pari rate.

| Choix | Mesures | Capteur gaussien | Capteur à pics rares | Moyenne sans lire l’indice |
|---|---:|---:|---:|---:|
| Tchebychev | 320 | 80 | 80 | **80** |
| Théorème central limite | 64 | 336 | 336 − 600 = **−264** | **36** |

Le bon outil dépend donc du capteur, et parier à l’aveugle rapporte moins que la prudence. Un joueur qui choisit le théorème central limite seulement si l’écart type empirique est compris entre 1 et 4 m obtient environ 206 points en moyenne.

**Condition d’application.** Le score de la mission doit pouvoir être négatif et se déduire du cumul. Si on le ramenait à zéro, parier à l’aveugle rapporterait 168 points en moyenne et l’enjeu disparaîtrait.

<a id="mission-approximations"></a>

## 10. L’état du matériel : approximations

**Situation A, événement rare.** 500 balises tombent en panne indépendamment, avec la probabilité 0,004 chacune.

**Situation B, grand effectif.** 400 caisses sont endommagées indépendamment, avec la probabilité 0,1 chacune. On peut remplacer 45 caisses.

| Étape | Réponse | Distracteurs et erreur typique |
|---|---|---|
| 1. A : loi approchée | $\mathcal P(2)$ | $\mathcal P(0{,}004)$ : $p$ au lieu de $np$ · $\mathcal N(2, 1{,}99)$ : « beaucoup d’essais, donc loi normale », alors que $np$ est trop petit |
| 2. A : probabilité d’aucune panne | $e^{-2} \approx 0{,}135$ (valeur exacte 0,135) | $e^{-0{,}004} \approx 0{,}996$ · $1 - e^{-2} \approx 0{,}865$ : événement contraire |
| 3. B : loi approchée | $\mathcal N(40, 36)$ | $\mathcal N(40, 40)$ : variance de la loi de Poisson |
| 4. B : décision, probabilité que 45 remplacements suffisent | $\Phi\!\left(\frac{45{,}5 - 40}{6}\right) \approx 0{,}820$ (valeur exacte 0,821) | 0,798 : correction de continuité oubliée · 0,561 : division par la variance |

**Contrôle automatique.** Comparaison avec la probabilité binomiale exacte.

<a id="mission-monte-carlo"></a>

## 11. Monte Carlo

Le joueur estime la probabilité qu’une cible, uniforme dans le carré, tombe dans une zone tordue (un croissant), en comptant la proportion de tirages qui y tombent. 50 000 tirages suffisent pour une précision de 0,01 avec un risque de 5 %.

L’estimateur est donné, car le demander serait trop facile. La difficulté est de fixer le nombre de tirages sans connaître $p$.

1. Variance d’une indicatrice : $p(1 - p)$.
2. Majoration : $p(1 - p) \le \dfrac14$.
3. Tchebychev : $n > \dfrac{20 \times \frac14}{\varepsilon^2}$.

$$
n > \frac{20 \times \tfrac14}{(0{,}01)^2} = 50\,000
$$

| Distracteur | Valeur |
|---|---:|
| Laisser $p$ dans la formule | incalculable |
| Prendre 1 au lieu de $\frac14$ | 200 000 |
| Oublier le carré sur $\varepsilon$ | 500 |

**Retournement de tension.** Ici, tirer est quasi gratuit : la prudence de Tchebychev ne coûte rien, contrairement aux capteurs de la mission précédente.

**Variante proposée, non tranchée.** Estimer le temps de traversée d’une zone où des obstacles apparaissent au hasard. Une traversée très longue est rare mais pèse lourd : un joueur trop confiant s’arrête trop tôt.

<a id="suite"></a>

## Points ouverts et suite

Les onze missions sont écrites et reliées par le [scénario](scenario.md). Le suivi détaillé est dans le [journal de conception](decisions.md#questions-ouvertes).

- [ ] Relire et valider les missions proposées : 2, 3, 5, 6, 8, 10 et le complément Borel-Cantelli de la 7.
- [ ] Relire et valider le scénario.
- [ ] Vérifier qu’aucune mission ne reprend un exercice d’examen à venir.
- [ ] Variante Monte Carlo (traversée d’une zone à obstacles aléatoires) : la garder ou non.
- [ ] Deuxième question Monte Carlo comparant avec le théorème central limite : oui ou non.
