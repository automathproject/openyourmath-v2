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
| Ce qui reste à décider et ce qui en dépend | Voir [Questions ouvertes](#questions-ouvertes). Le plancher du score cumulé conditionne la pénalité de la mission 9 |
| Prochaine action concrète ou question à poser | Faire relire le scénario et les missions proposées, puis choisir la mission du prototype jouable. Recommandation : la mission 2, courte et complète |

## Décisions et hypothèses

| ID | Date et phase | Choix et raison | Origine | État | Effets sur les documents, le jeu et les tests |
|---|---|---|---|---|---|
| D01 | 18 déc. · 1 | Jeu de renseignement et de décision : des capteurs donnent des mesures bruitées, le joueur décide selon la précision de son estimation | Demande du concepteur, récapitulatif du 18 déc. | Validé | Thème commun à toutes les missions |
| D02 | 18 déc. · 2 | Construire sur le modèle du jeu de statistique ; le contenu passe avant le scénario | Demande du concepteur, 18 déc. | Validé | Réutiliser le moteur et les composants de `enquete-statistique` |
| D03 | 18 déc. · 3 | Réponses en étapes vérifiables, sans texte libre ; chaque distracteur correspond à une erreur typique | Demande du concepteur, 18 déc. | Validé | Correction automatique, banque de distracteurs commentés |
| D04 | 18 déc. · 3 | Bloc exponentielle : minimum (3 étapes), maximum (4 étapes, 5 distracteurs), contrôle « intégrale de la densité = 1 » | Concepteur, 18 déc. | Validé | Mission 1 |
| D05 | 18 déc. · 3 | Loi mixte dans une mission à part entière, avec l’analogie du feu rouge transposée en point de contrôle | Concepteur, 18 déc. | Validé | Mission 2, étapes à écrire |
| D06 | 18 déc. · 3 | Couples : opposer le carré et le disque ; poser la covariance nulle avant la question d’indépendance | Concepteur, 18 déc. | Validé | Mission 4 et son contrôle hors support |
| D07 | 18 déc. · 3 | Tchebychev avec σ = 2 m, ε = 0,5 m, risque 5 % : 320 mesures ; TCL exclu de cette mission, pas encore vu en cours | Concepteur, 18 déc. | Validé | Mission 7 placée avant la mission 9 |
| D08 | 18 déc. · 3 | Bosses glissantes dans la même mission que Tchebychev, avec trois distracteurs validés | Concepteur, 18 déc. | Validé | Mission 7 |
| D09 | 18 déc. · 4 | Choix d’outil Tchebychev / TCL, budget de 400 points, une mesure coûte un point, pénalité de 200 points si le pari rate | Concepteur, 18 déc. | Remplacé par D12 pour la pénalité | Mission 9 |
| D10 | 18 déc. · 3 | Monte Carlo : estimateur donné, difficulté sur le nombre de tirages sans connaître p (50 000) | Concepteur, 18 déc. | Validé | Mission 11 |
| D11 | 22 déc. · 1 | Dossier `game/renseignement-probabilites/`, sur le modèle de `enquete-statistique` | Proposition de l’IA | Hypothèse | Renommer avant toute déclaration dans `dev.js` ou le catalogue, l’identifiant devenant alors stable |
| D12 | 22 déc. · 4 | Pénalité portée de 200 à 600 points, pour que Tchebychev soit préférable face au mauvais capteur (seuil 256) et à l’aveugle (seuil 512). Budget et coût des mesures inchangés | Correction demandée par le concepteur, valeur proposée par l’IA, validée le 22 déc. | Validé | Score de mission négatif possible, à déduire du cumul |
| D13 | 22 déc. · 3 | Capteur asymétrique précisé : bruit à pics rares (p = 1/500, risque réel 11,2 % à 64 mesures). Le pari rate si le risque réel dépasse 5 %, quel que soit le tirage | Proposition de l’IA, validée par le concepteur le 22 déc. | Validé | Générateur de la mission 9, simulation affichée au verdict |
| D14 | 22 déc. · 4 | Combiner les trois fils (convoi, capteur menteur, salle de veille) et jouer mission par mission | Demande du concepteur du 22 déc., telle que comprise par l’IA | Validé | [Scénario](scenario.md), résumé autonome par mission, ouverture par l’enseignant |
| D15 | 22 déc. · 3 | Compléter le jeu pour couvrir les chapitres 2 et 3 du cours ALEA : missions 3, 5, 6, 8 et 10 ajoutées, mission 2 écrite, Borel-Cantelli ajouté à la mission 7. Le chapitre 1 reste un prérequis | Complément demandé par le concepteur, contenu proposé par l’IA | Proposé | Anciennes missions 3, 4, 5 et 6 renumérotées 4, 7, 9 et 11 |
| D16 | 22 déc. · 4 | Personne n’a saboté le capteur : la mission 8 montre une moyenne sans espérance (loi de Cauchy). L’énigme est close avant la mission 9, pour ne pas souffler son choix | Proposition de l’IA | Proposé | Même fin pour tous les joueurs, quel que soit le tirage de la mission 9 |
| D17 | 22 déc. · 7 | Extraire le code partagé dans le [socle commun](../../commun/README.md), importé par tous les jeux | Demande du concepteur du 22 déc. | Validé | [Inventaire](reprise-premier-jeu.md). Images Docker construites depuis `game/` |

## Remarques de vérification

Relecture du 22 décembre 2026. Les valeurs suivantes ont été recalculées : 320 et 160 mesures et 0,8 (mission 7) ; 64 et 16 mesures (mission 9) ; 50 000, 200 000 et 500 tirages (mission 11). Elles sont exactes. Les remarques ci-dessous sont des propositions de l’IA à arbitrer.

- **R1 — Traitée par D12. Le TCL dominait toujours Tchebychev dans le barème de la mission 9.** Avec 200 points de pénalité, un pari raté laissait 136 points, contre 80 avec Tchebychev. Avec 600 points, il laisse −264 points et le TCL choisi à l’aveugle rapporte 36 points en moyenne.
- **R2 — Traitée par D13. Être asymétrique ne suffit pas à mettre le TCL en défaut.** Avec un bruit exponentiel d’écart type 2 m, le risque réel à 64 mesures est d’environ 4,4 % (simulation de 100 000 séries) : sanctionner ce capteur aurait enseigné une idée fausse. Le capteur à pics rares atteint 11,2 % (calcul exact, confirmé à 11,1 % par simulation de 200 000 séries).
- **R3 — Hypothèse de la mission 7.** La variance σ²/n ne demande que la décorrélation des mesures, tandis que la loi exacte de la moyenne demande l’indépendance et un bruit gaussien. Il faut préciser à quelle étape porte la question « hypothèse », pour qu’un distracteur « décorrélation » ne soit pas juste à une étape et faux à l’autre.
- **R4 — Contrôle des bosses glissantes.** Le nombre de pics sur les cent premiers tours ne dépend presque pas de la trajectoire : avec des blocs de tailles 1, 2, 3, …, chaque trajectoire en compte 13 ou 14 ; avec des blocs dyadiques 1, 2, 4, …, elle en compte 6 ou 7. Il faut fixer la découpe et dire ce que l’on compare à la simulation. Ce caractère presque déterministe peut d’ailleurs servir l’argument : un pic par bloc, donc une infinité de pics.
- **R5 — Distracteur « Dirac en zéro » de la mission 9.** Le récapitulatif parle de « la limite de la moyenne seule ». La moyenne tend vers μ ; c’est la moyenne centrée qui tend vers zéro. Le contenu des missions écrit « moyenne centrée seule ».
- **R6 — Marginale du disque.** Le contenu des missions donne désormais la formule de la marginale de x, (2/π)√(1 − x²) sur [−1, 1], absente du récapitulatif. À valider.
- **R7 — Missions ajoutées.** Les valeurs numériques des missions 2, 5 et 10 ont été recalculées. Les lois des missions 2, 5 (partie A), 6 (étapes 2 et 4) et 8 ont été simulées. Pour la mission 8, la proportion de moyennes à plus de 1 km reste entre 0,50 et 0,51 pour 1, 10 et 100 impacts (20 000 séries).
- **R8 — Examens.** Les sujets d’examen ALEA n’ont pas été consultés pour écrire ces missions. Il faut vérifier qu’aucune ne reprend un exercice à venir.

## Questions ouvertes

| Question utile | Options et recommandation | Conséquence si elle reste ouverte | Qui tranche et quand ? |
|---|---|---|---|
| Plancher du score cumulé | Le premier jeu ne descend jamais sous zéro, mais son calcul accepte un autre plancher. Recommandation : autoriser un cumul négatif, ou garantir au moins 264 points avant la mission 9 | Pénalité de la mission 9 tronquée pour un joueur à faible score | Concepteur, avec le barème général |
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
| Maquette, usages et périmètre du prototype | En attente | — |
| Essai du prototype et extension | En attente | — |
| Publication, destination et version | Sans objet | — |

## Documents et essais

- Contenu des missions — [missions.md](missions.md)
- Scénario — [scenario.md](scenario.md)
- Éléments repris du premier jeu — [reprise-premier-jeu.md](reprise-premier-jeu.md)
- Jeu modèle — [L’Enquête de la base](../../enquete-statistique/conception/scenario-et-bareme.md)
- Exercices TeX, UUID, prototype, essais — aucun pour l’instant
