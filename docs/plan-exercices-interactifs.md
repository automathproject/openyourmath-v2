# Plan des exercices interactifs

Quels exercices de la banque se prêtent à une réponse saisie, et dans quel ordre
les préparer. Le moteur est décrit dans
[Saisie et vérification](saisie-mathematiques.md).

## Ce que contient la banque

Comptage automatique du 30 décembre 2026, sur les 4 656 exercices corrigés, soit
11 721 questions. Une question est dite « calculable » si elle demande un résultat
(calculer, résoudre, déterminer…) et ne demande pas de démonstration. C'est une
estimation par mots-clés, pas une relecture.

- **3 179 questions calculables** (27 %).
- **1 157 d'entre elles ont un corrigé court** (moins de 250 caractères) : les
  premières à préparer.

| Chapitre | Calculables | Corrigé court | Types de réponse |
|---|---|---|---|
| Nombres complexes | 348 | 155 | `nombre`, `liste` |
| Probabilités, discrètes et continues | 474 | 146 | `nombre`, `expression` |
| Fonctions de plusieurs variables | 154 | 66 | `expression`, `vecteur` |
| Polynômes, fractions rationnelles | 132 | 72 | `expression` factorisée ou développée |
| Matrices | 114 | 31 | `matrice` |
| Déterminants, systèmes linéaires | 103 | 22 | `expression`, `vecteur` |
| Arithmétique dans ℤ | 100 | 50 | `nombre`, `liste`, congruences à ajouter |
| Calcul d'intégrales | 93 | 43 | `nombre`, `primitive` |
| Séries numériques et entières | 166 | 75 | `nombre`, `expression`, `ensemble` |
| Équations différentielles | 71 | 36 | `famille` |

## Le prototype

`/prototype/questions` : 18 questions, choisies pour couvrir chaque type au moins
une fois plutôt que pour former une séance.

| Question | Exercice | Ce qu'elle met à l'épreuve |
|---|---|---|
| Inéquation | `zL1k` | Réunion d'intervalles, sens des crochets, deux pièges |
| Complémentaire | `dPvd` | Ensemble fini, ordre libre |
| Équation dans ℂ | `MFeO` | Liste de complexes |
| Factoriser sur ℝ | `4F25` | `X⁶+1` : une factorisation partielle est reconnue comme telle |
| Reste d'une division | `20t3` | Grands coefficients, calcul exact |
| Équation matricielle | `e3Me` | Matrice à remplir |
| Construire un exemple | `wXFc` | Réponse ouverte : une infinité de bonnes réponses |
| Équation d'un plan | `ol5R` | Équation à un facteur près |
| Droite et plan | `xYXS` | Coordonnées |
| Distance à un plan | `qkvG` | Valeur exacte, valeur approchée signalée |
| Limite | `6FkT` | Valeur exacte, pièges |
| Primitive | `1rM9` | À une constante près |
| Dérivée n-ième | `sF1U` | Deux variables, dont une entière |
| Équation différentielle | `Mou2` | Solution générale, constantes libres |
| Sommes binomiales | `QXqT` | Deux champs jugés séparément |
| Trois ampoules | `CtEt` | Fraction irréductible |
| Loi de Poisson | `0uu5` | Tolérance |
| Le coffre de l'arpenteuse | `Pe9u`, `AS6p` | Énigme : chaque réponse ouvre l'étape suivante |

### Erreur trouvée dans la banque

`xYXS` (exo7 5506) : la correction donnait λ = 12 et le point (14, −9, 7). Ce point
n'est pas dans le plan : 14 − 27 − 35 + 2 = −46. L'équation −22 − 2λ = 0 donne
λ = −11 et le point (−9, 14, 7), utilisé par le prototype. Corrigé dans exobase le
30 décembre 2026 ; le site suivra à la prochaine synchronisation.

## Étapes proposées

1. **Essayer le prototype avec quelques étudiants**, sur téléphone surtout. Noter
   ce qu'ils n'arrivent pas à taper et les messages qu'ils ne comprennent pas.
2. **Fixer le format source** : la commande `\saisie` proposée dans la
   documentation, à valider dans exobase.
3. **Première série : 40 à 60 questions**, en L1, dans quatre chapitres que le
   moteur couvre déjà bien : nombres complexes, polynômes, calcul d'intégrales,
   équations différentielles.
4. **Probabilités**, premier réservoir de la banque, avec les pièges classiques
   (événement contraire, tirage avec ou sans remise).
5. **Nouveaux types selon les besoins** : congruences pour l'arithmétique,
   développements limités avec `o(xⁿ)`, solutions `kπ` pour la trigonométrie.
6. **Énigmes et jeux**, une fois la saisie éprouvée.

## Préparer une question

- Recalculer la réponse sans recopier le corrigé : `xYXS` montre pourquoi.
- Poser une seule question par champ, et dire la forme attendue dans l'énoncé.
- Écrire un ou deux pièges à partir d'erreurs réelles. Leur message désigne
  l'erreur sans donner la réponse.
- Laisser de côté les démonstrations, les discussions selon un paramètre et les
  réponses dont l'écriture n'est pas unique (« donner un équivalent »).
