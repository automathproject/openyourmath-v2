# Journal de conception — Jeu de probabilités (titre à choisir)

Le [contenu des missions](missions.md) décrit ce qui est écrit. Ce journal conserve le pourquoi des choix et le point de reprise. Le [scénario](scenario.md) relie les missions. Les numéros de mission sont ceux de la liste à onze missions, y compris dans les décisions antérieures (D14). Il ne contient aucune donnée personnelle d’élève ni aucun secret de reprise.

## À lire à la reprise

| Repère | État actuel |
|---|---|
| Jeu, dossier et dernière mise à jour | Jeu de probabilités, titre à choisir · `game/renseignement-probabilites/` (nom provisoire) · 22 décembre 2026 |
| Intention pédagogique et preuve attendue | Gamifier le cours de probabilités : variables absolument continues, couples, puis convergences. Preuve : des réponses découpées en étapes vérifiables, sans texte libre, dont chaque distracteur trahit une erreur typique |
| Public, durée et contexte | Élèves officiers, cours ALEA (ESM3/ISD, 22 heures). Le jeu se joue mission par mission, au fil du cours. Durée d’une mission à préciser |
| Phase de l’entretien et dernier point validé | Phase 4, règles et progression. Principe du scénario combiné validé le 22 décembre 2026 (D14). Texte du scénario et missions ajoutées à relire (D15, D16) |
| Périmètre du prototype et éléments exclus | Non défini. Aucun code. Le jeu n’est pas déclaré dans `dev.js`, le catalogue ni les tests |
| Ce qui est déjà réalisé et vérifié | Contenu des onze missions et scénario. Calculs numériques revérifiés le 22 décembre 2026 (voir [Remarques de vérification](#remarques-de-vérification)) |
| Ce qui reste à décider et ce qui en dépend | Voir [Questions ouvertes](#questions-ouvertes). |
| Prochaine action concrète ou question à poser | Valider la salle de veille (D20), les missions ajoutées (D15) et le scénario (D16). Coder la mission 6 (R15) et la 11 (R12), dont les changements sont à trancher |

## Décisions et hypothèses

| ID | Date et phase | Choix et raison | Origine | État | Effets sur les documents, le jeu et les tests |
|---|---|---|---|---|---|
| D01 | 18 déc. · 1 | Jeu de renseignement et de décision : des capteurs donnent des mesures bruitées, le joueur décide selon la précision de son estimation | Demande du concepteur, récapitulatif du 18 déc. | Validé | Thème commun à toutes les missions |
| D02 | 18 déc. · 2 | Construire sur le modèle du jeu de statistique ; le contenu passe avant le scénario | Demande du concepteur, 18 déc. | Validé | Réutiliser le moteur et les composants de `enquete-statistique` |
| D03 | 18 déc. · 3 | Réponses en étapes vérifiables, sans texte libre ; chaque distracteur correspond à une erreur typique | Demande du concepteur, 18 déc. | Validé | Correction automatique, banque de distracteurs commentés |
| D04 | 18 déc. · 3 | Bloc exponentielle : minimum (3 étapes), maximum (4 étapes, 5 distracteurs), contrôle « intégrale de la densité = 1 » | Concepteur, 18 déc. | Validé | Mission 1 |
| D05 | 18 déc. · 3 | Loi mixte dans une mission à part entière, avec l’analogie du feu rouge transposée en point de contrôle | Concepteur, 18 déc. | Validé | Mission 2, étapes à écrire |
| D06 | 18 déc. · 3 | Couples : opposer le carré et le disque ; poser la covariance nulle avant la question d’indépendance | Concepteur, 18 déc. | Validé, disque remplacé par D23 | Mission 4 et son contrôle hors support |
| D07 | 18 déc. · 3 | Tchebychev avec σ = 2 m, ε = 0,5 m, risque 5 % : 320 mesures ; TCL exclu de cette mission, pas encore vu en cours | Concepteur, 18 déc. | Validé | Mission 7 placée avant la mission 9 |
| D08 | 18 déc. · 3 | Bosses glissantes dans la même mission que Tchebychev, avec trois distracteurs validés | Concepteur, 18 déc. | Validé | Mission 7 |
| D09 | 18 déc. · 4 | Choix d’outil Tchebychev / TCL, budget de 400 points, une mesure coûte un point, pénalité de 200 points si le pari rate | Concepteur, 18 déc. | Remplacé par D12 pour la pénalité | Mission 9 |
| D10 | 18 déc. · 3 | Monte Carlo : estimateur donné, difficulté sur le nombre de tirages sans connaître p (50 000) | Concepteur, 18 déc. | Validé | Mission 11 |
| D11 | 22 déc. · 1 | Dossier `game/renseignement-probabilites/`, sur le modèle de `enquete-statistique` | Proposition de l’IA | Hypothèse | Renommer avant toute déclaration dans `dev.js` ou le catalogue, l’identifiant devenant alors stable |
| D12 | 22 déc. · 4 | Pénalité portée de 200 à 600 points, pour que Tchebychev soit préférable face au mauvais capteur (seuil 256) et à l’aveugle (seuil 512). Budget et coût des mesures inchangés | Correction demandée par le concepteur, valeur proposée par l’IA, validée le 22 déc. | Validé, divisé par dix par D27 | Score de mission négatif possible, à déduire du cumul |
| D13 | 22 déc. · 3 | Capteur asymétrique précisé : bruit à pics rares (p = 1/500, risque réel 11,2 % à 64 mesures). Le pari rate si le risque réel dépasse 5 %, quel que soit le tirage | Proposition de l’IA, validée par le concepteur le 22 déc. | Validé | Générateur de la mission 9, simulation affichée au verdict |
| D14 | 22 déc. · 4 | Combiner les trois fils (convoi, capteur menteur, salle de veille) et jouer mission par mission | Demande du concepteur du 22 déc., telle que comprise par l’IA | Validé | [Scénario](scenario.md), résumé autonome par mission, ouverture par l’enseignant |
| D15 | 22 déc. · 3 | Compléter le jeu pour couvrir les chapitres 2 et 3 du cours ALEA : missions 3, 5, 6, 8 et 10 ajoutées, mission 2 écrite, Borel-Cantelli ajouté à la mission 7. Le chapitre 1 reste un prérequis | Complément demandé par le concepteur, contenu proposé par l’IA | Proposé | Anciennes missions 3, 4, 5 et 6 renumérotées 4, 7, 9 et 11 |
| D16 | 22 déc. · 4 | Personne n’a saboté le capteur : la mission 8 montre une moyenne d’espérance infinie (loi adaptée par D25). L’énigme est close avant la mission 9, pour ne pas souffler son choix | Proposition de l’IA | Proposé | Même fin pour tous les joueurs, quel que soit le tirage de la mission 9 |
| D17 | 22 déc. · 7 | Extraire le code partagé dans le [socle commun](../../commun/README.md), importé par tous les jeux | Demande du concepteur du 22 déc. | Validé | [Inventaire](reprise-premier-jeu.md). Images Docker construites depuis `game/` |
| D18 | 22 déc. · 5 | Prototype de la mission 2 en solo, sans 3D ni voix. Étapes ouvertes une à une. Deux essais : tous les points au premier, la moitié au second, puis la réponse est donnée et la partie continue. Une erreur typique reçoit un commentaire qui ne donne pas la réponse | Prototype demandé par le concepteur, règles proposées par l’IA, validées le 22 déc. | Validé | 60 points au total. Barème général à calibrer |
| D19 | 22 déc. · 5 | Mission 1 codée avec deux balises de moyennes 10 et 15 minutes, huit étapes de 10 points. L’hypothèse du maximum est posée à l’envers (quelle découverte rend le produit injustifié ?), pour ne pas répéter celle du minimum | Structure de D04, valeurs et texte des distracteurs proposés par l’IA, validés le 22 déc. | Validé | 80 points. Exercice `Tj5w` |
| D20 | 22 déc. · 5 | Une partie contient tous les dossiers, ouverts depuis une salle de veille, avec le carnet des missions terminées. Une partie déjà commencée accueille les missions ajoutées ensuite | Application de D14, proposition de l’IA | Proposé | En solo, tous les dossiers sont ouverts. Ouverture par l’enseignant à coder |
| D21 | 22 déc. · 5 | Pas de calculatrice complète : le champ de réponse accepte un calcul et en affiche la valeur, sans la juger. Quatre opérations, puissance, ln, exp, racine, arctan, π et e. Ni loi de probabilité, ni intégrale | Question du concepteur, solution proposée par l’IA, acceptée le 22 déc. | Validé | `kit/calcul.js`. Mission 3 : ajouter une touche arctan pour les téléphones. Mission 5 : fournir un extrait de table de la loi normale. Vérifier que la calculatrice est permise à l’examen |
| D22 | 22 déc. · 5 | Mission 4 codée : carré (deux étapes), puis disque (quatre étapes de D06 et une décision). Trois distracteurs ont la bonne conclusion pour une mauvaise raison | Déroulé du disque de D06, reste proposé par l’IA, validé le 22 déc. | Remplacé par D23 pour le disque | 70 points. Exercice `Hc8n`. Nuages de points au bilan |
| D23 | 22 déc. · 3 | Mission 4 : le demi-disque $y\ge 0$ remplace le disque, déjà traité dans le TD (T8Ws). On demande la marginale de $Y$, car celle de $X$ est la même que dans le disque | Demande du concepteur du 22 déc., contenu proposé par l’IA, validé le 22 déc. | Validé | Étapes renommées `demi-…` : les réponses déjà données sur le disque ne sont pas reprises |
| D24 | 22 déc. · 5 | Mission 7 codée : moyenne (trois étapes), 320 mesures, bosses glissantes (deux étapes), deux échos. L’écho du cours est remplacé par un écho à tirage unique ; le balayage $k$ compte $k$ cases ; le risque est « au plus 5 % », donc 320 est la réponse et 321 est accepté | Contenu de D07 et D08, nouvel écho demandé par le concepteur, reste proposé par l’IA, validé le 22 déc. | Validé | 90 points. Exercice `Vt6p`. Au bilan, risque simulé comparé à la borne |
| D25 | 22 déc. · 5 | Mission 3 codée avec un faisceau d’un seul côté : $X=\tan\Theta\ge0$, espérance infinie, décision sur la longueur à surveiller. Mission 8 réécrite en conséquence, pas codée. Fonction et touche `tan` ajoutées au calcul, avec la touche `arctan` | Variante demandée par le concepteur, détail proposé par l’IA, mission 3 validée le 22 déc. | Mission 3 validée, mission 8 : voir D26 | 60 points. Exercice `Qm3f`. Histogramme au bilan |
| D26 | 22 déc. · 5 | Mission 8 codée : hypothèse manquante, espérance plafonnée à 10 km, dérive presque sûre, probabilité d’un saut, décision. La colonelle clôt l’enquête quel que soit le score | Plan de D25, détail proposé par l’IA, validé le 22 déc. | Validé | 60 points. Exercice `Zk4n`. Moyennes cumulées au bilan, en échelle logarithmique |
| D27 | 22 déc. · 5 | Mission 9 codée. Points divisés par dix : 8, 34 ou −26. Le pari n’a qu’un essai et le score cumulé n’a plus de plancher | Échelle choisie par le concepteur, étapes 1, 2 et 4 et textes proposés par l’IA, validés le 22 déc. | Validé | 64 points au plus. Exercice `Rw8d`. Nouveau type d’étape, `pari`, dans le moteur. La correction manuelle d’un score par l’enseignant refuse encore les valeurs négatives |
| D28 | 22 déc. · 5 | Mission 5 codée : convolution de deux exponentielles, somme de deux lois normales par la fonction caractéristique, durée à annoncer | Contenu et textes proposés par l’IA, validés le 22 déc. | Validé | 70 points. Exercice `Lx7s`. Trajets simulés au bilan |
| D29 | 22 déc. · 5 | Mission 10 codée avec 225 caisses, $p=0{,}2$ et 50 remplacements. Étape de décision ajoutée : le stock minimal pour 95 % des cas, 55 caisses | Changement de R16 et décision annoncés au concepteur, qui a demandé de coder ; textes proposés par l’IA, validés le 22 déc. | Validé | 60 points. Exercice `Bq5t`. Probabilités exactes au bilan |

## Remarques de vérification

Relecture du 22 décembre 2026. Les valeurs suivantes ont été recalculées : 320 et 160 mesures et 0,8 (mission 7) ; 64 et 16 mesures (mission 9) ; 50 000, 200 000 et 500 tirages (mission 11). Elles sont exactes. Les remarques ci-dessous sont des propositions de l’IA à arbitrer.

- **R1 — Traitée par D12. Le TCL dominait toujours Tchebychev dans le barème de la mission 9.** Avec 200 points de pénalité, un pari raté laissait 136 points, contre 80 avec Tchebychev. Avec 600 points, il laisse −264 points et le TCL choisi à l’aveugle rapporte 36 points en moyenne.
- **R2 — Traitée par D13. Être asymétrique ne suffit pas à mettre le TCL en défaut.** Avec un bruit exponentiel d’écart type 2 m, le risque réel à 64 mesures est d’environ 4,4 % (simulation de 100 000 séries) : sanctionner ce capteur aurait enseigné une idée fausse. Le capteur à pics rares atteint 11,2 % (calcul exact, confirmé à 11,1 % par simulation de 200 000 séries).
- **R3 — Traitée par D24. Hypothèse de la mission 7.** La variance σ²/n ne demande que la décorrélation des mesures, tandis que la loi exacte de la moyenne demande l’indépendance et un bruit gaussien. Il faut préciser à quelle étape porte la question « hypothèse », pour qu’un distracteur « décorrélation » ne soit pas juste à une étape et faux à l’autre.
- **R4 — Traitée par D24. Contrôle des bosses glissantes.** Le nombre de pics sur les cent premiers tours ne dépend presque pas de la trajectoire : avec des blocs de tailles 1, 2, 3, …, chaque trajectoire en compte 13 ou 14 ; avec des blocs dyadiques 1, 2, 4, …, elle en compte 6 ou 7. Il faut fixer la découpe et dire ce que l’on compare à la simulation. Ce caractère presque déterministe peut d’ailleurs servir l’argument : un pic par bloc, donc une infinité de pics.
- **R5 — Distracteur « Dirac en zéro » de la mission 9.** Le récapitulatif parle de « la limite de la moyenne seule ». La moyenne tend vers μ ; c’est la moyenne centrée qui tend vers zéro. Le contenu des missions écrit « moyenne centrée seule ».
- **R6 — Traitée par D22. Marginale du disque.** Le contenu des missions donne désormais la formule de la marginale de x, (2/π)√(1 − x²) sur [−1, 1], absente du récapitulatif. Validée avec la mission 4, puis remplacée par D23.
- **R7 — Missions ajoutées.** Les valeurs numériques des missions 2, 5 et 10 ont été recalculées. Les lois des missions 2, 5 (partie A), 6 (étapes 2 et 4) et 8 ont été simulées. Pour la mission 8, la proportion de moyennes à plus de 1 km reste entre 0,50 et 0,51 pour 1, 10 et 100 impacts (20 000 séries).
- **R8 — Examens.** Les sujets d’examen ALEA n’ont pas été consultés pour écrire ces missions. Il faut vérifier qu’aucune ne reprend un exercice à venir.

- **R9 — Recouvrement avec les TD et TP.** Le disque de la mission 4 figurait dans le TD (T8Ws), ce que la conception n’avait pas repéré. La mission 6 recoupe aussi le TP1 (Box-Müller, impacts dans un disque). Comparer chaque mission au recueil et aux TP avant de la coder.
- **R10 — Traitée par D24. Mission 7 comparée au cours, au TD et au TP2.** Tchebychev et Borel-Cantelli sont au programme (chapitre 3). Les bosses glissantes n’y figurent pas. En revanche, l’écho de probabilité $1/n$ à tours indépendants est l’exemple même du cours. Proposition : le remplacer par un écho présent au tour $n$ quand $U<1/n$, avec un seul tirage uniforme $U$ pour tous les tours. Mêmes probabilités, somme divergente, mais l’écho disparaît presque sûrement : l’indépendance manque. Retenu par le concepteur le 22 déc.
- **R12 — Recueil relu en entier pour le chapitre 3 (22 déc.).** La recherche par mots-clés de R10 avait manqué l’exercice gl15, « Estimation par inégalité » : sondage, espérance et variance de $S_n/n$, borne $\frac{1}{4n\varepsilon^2}$, taille d’échantillon. Il partage sa méthode avec l’étape 4 de la mission 7, dans un autre contexte. Il recouvre presque toute la **mission 11** (variance $p(1-p)$, majoration par $\frac14$, nombre de tirages). Proposition pour la 11 : la zone tient dans un rectangle qui couvre 10 % du carré, donc $p\le 0{,}1$ et $p(1-p)\le 0{,}09$ : 18 000 tirages suffisent, au lieu de 50 000 avec $\frac14$. À trancher avant de coder la 11.
- **R13 — Traitée par D27. Mission 9 comparée au cours, au TD et au TP2.** alNi, P9tc et g6Rl appliquent le TCL, le TP2 (Q03, Q08, Q10) l’illustre : aucun ne fait choisir entre Tchebychev et le TCL, ni ne montre un capteur à pics rares. Pas de recouvrement gênant. Deux points avant de coder : le cours note $\mathcal N(\mu,\sigma)$ avec l’**écart type**, alors que les missions 5, 9 et 10 écrivent la variance (à énoncer en toutes lettres) ; et la mission 9 vaut jusqu’à 336 points quand les autres en valent 60 à 90. Proposition : un point pour dix mesures, soit 8, 34 ou −26 points, avec un cumul qui peut être négatif.
- **R14 — Mission 5 comparée aux chapitres 1 et 2, lus en entier.** Le TD traite la somme de deux uniformes (R0SQ) et de normales (kkMH, aaap), jamais celle de deux exponentielles. Pas de recouvrement gênant : à coder telle quelle, avec l’écart type en toutes lettres et le quantile 1,645 donné dans l’énoncé.
- **R15 — Mission 6 : la moitié est déjà dans le TD et le TP1.** L’étape 1 (exponentielle par inversion) est XlVt et la Q06 du TP1 ; l’étape 4 (Box-Müller) est C5Fq, la Q09 du TP1 et le cours. Les étapes 2 (loi mixte) et 3 (rayon) sont nouvelles. Proposition : simuler ce que le joueur a rencontré, soit l’attente au barrage (mission 2), l’impact du faisceau (mission 3), la cible dans le demi-disque (mission 4, rayon $\sqrt U$ et angle $\pi V$), sans Box-Müller ni exponentielle seule.
- **R16 — Traitée par D29. Mission 10 : la situation B est ambiguë.** Avec 400 caisses et $p=0{,}1$, le critère du cours pour Poisson ($n\ge30$, $p\le0{,}1$) est aussi rempli : le distracteur « Poisson » ne serait pas faux. Proposition : 225 caisses, $p=0{,}2$, 50 remplacements. L’espérance vaut 45 et l’écart type reste 6, donc les réponses (0,820 avec correction, 0,798 sans) ne changent pas.
- **R11 — Traitée par D25. Missions 3 et 8 comparées au cours, au TD et aux TP.** La loi de Cauchy est dans le cours (chapitre 1), dans le TD (z2ZN : densité, absence d’espérance, fonction de répartition, loi de $\arctan X$) et dans le TP1 (Q07). Le TP2 (Q02) contient déjà la révélation de la mission 8 : la moyenne de Cauchy est encore une Cauchy. Proposition : une colline masque l’ouest, l’angle est uniforme sur $]0,\frac\pi2[$ et $X=d\tan\Theta\ge0$. Alors $F_X(x)=\frac2\pi\arctan\frac xd$, $f_X(x)=\frac{2d}{\pi(d^2+x^2)}$, $P(X\le d)=\frac12$ et $E(X)=+\infty$. En mission 8, la moyenne tend presque sûrement vers $+\infty$ : plus on mesure, plus elle dérive. Retenu par le concepteur le 22 déc.

## Questions ouvertes

| Question utile | Options et recommandation | Conséquence si elle reste ouverte | Qui tranche et quand ? |
|---|---|---|---|
| Garder la variante Monte Carlo (traversée d’une zone à obstacles aléatoires) ? | Garder ou non | Mission 11 incomplète | Concepteur |
| Deuxième question Monte Carlo comparant avec le TCL ? | Oui ou non | Mission 11 incomplète | Concepteur |
| Valider les missions ajoutées et la mission 2 (D15) ? | Relire les valeurs et les distracteurs | Contenu non figé | Concepteur |
| Valider le texte du scénario et sa révélation (D16) ? | Relire les personnages, les répliques et la mission 8 | Pas de prototype scénarisé | Concepteur, phase 4 |
| Durée d’une mission et place dans la séance | En classe, en autonomie ou les deux | Barème et grades non calibrables | Concepteur |
| Titre et identifiant du jeu (D11) | Nom du dossier à confirmer | Aucun, tant que le jeu n’est pas déclaré | Concepteur |

## Validations du concepteur

| Point de validation | Date, décision ou délégation | Réserves et suite convenue |
|---|---|---|
| Objectif et preuve | 18 déc. 2026 | Durée d’une mission à préciser |
| Concept et boucle de jeu | 18 déc. 2026 pour le principe, 22 déc. 2026 pour les trois fils combinés (D14) | Texte du scénario à relire (D16) |
| Référence mathématique et règles | Contenu validé le 18 déc. 2026, sauf les variantes Monte Carlo. Missions 2, 3, 5, 6, 8, 10 et Borel-Cantelli à valider (D15) | Barème et capteur de la mission 9 validés le 22 déc. 2026 (D12, D13) |
| Maquette, usages et périmètre du prototype | Prototype de la mission 2 demandé le 22 déc. 2026 | Règles validées le 22 déc. 2026 (D18). Essai avec des élèves à prévoir |
| Essai du prototype et extension | En attente | — |
| Publication, destination et version | Sans objet | — |

## Documents et essais

- Contenu des missions — [missions.md](missions.md)
- Scénario — [scenario.md](scenario.md)
- Éléments repris du premier jeu — [reprise-premier-jeu.md](reprise-premier-jeu.md)
- Jeu modèle — [L’Enquête de la base](../../enquete-statistique/conception/scenario-et-bareme.md)
- Exercices TeX — mission 1 : [Tj5w](../exercices/dossiers/Tj5w.tex), mission 2 : [bRg7](../exercices/dossiers/bRg7.tex), mission 4 : [Hc8n](../exercices/dossiers/Hc8n.tex), pas encore publiés dans exobase
- Prototype — [mode d’emploi](../README.md#essayer-le-prototype). Aucun essai avec des élèves
