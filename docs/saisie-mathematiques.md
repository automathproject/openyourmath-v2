# Saisie et vérification de réponses mathématiques

Un étudiant écrit sa réponse comme sur une copie, le site la lit et dit si elle
est juste. Le moteur sert aux exercices et aux jeux. Deux
prototypes l'utilisent : la page `/prototype/questions` (18 questions, aucun lien
n'y mène, non indexée) et le jeu local
[Laboratoire des lois](../game/prototypes/laboratoire-lois/README.md). Les
exercices et les jeux publiés ne changent pas.

Le choix des questions et la suite sont dans le
[plan des exercices interactifs](plan-exercices-interactifs.md).

## Essayer une vérification

```js
import { verifier } from '$lib/maths/verifier.js';

verifier({ type: 'nombre', valeur: '\\frac{4\\sqrt6}{3}', forme: 'exacte' }, '\\frac{8}{\\sqrt6}');
// { statut: 'juste', message: '' }
```

| Statut | Sens | Compter une erreur ? |
|---|---|---|
| `juste` | La réponse convient | |
| `faux` | Elle ne convient pas. Le message reprend l'erreur prévue par l'auteur, s'il y en a une | Oui |
| `forme` | La valeur est bonne, pas l'écriture demandée : fraction non simplifiée, valeur approchée | Non |
| `illisible` | Saisie vide, incomplète ou ambiguë. Le message dit quoi corriger | Non |

## Types de réponse

Une réponse attendue est un objet JSON : `type`, `valeur` en LaTeX, puis les
options du type.

| `type` | Accepte | Options |
|---|---|---|
| `nombre` | Toute écriture de la même valeur | `forme` : `exacte`, `irreductible`. `tolerance` : écart absolu. `complexe` |
| `expression` | Toute expression égale en tout point | `variables`, `forme` : `developpee`, `factorisee`. `complexe` |
| `primitive` | L'expression à une constante près, avec ou sans « + C » | `variables` |
| `equation` | L'équation à un facteur non nul près | `variables` |
| `ensemble` | Intervalles, réunions, `ℝ∖{1}`, `ℝ₊*`, ensembles finis de réels | |
| `liste` | Ensemble fini, dans un ordre quelconque | `complexe` |
| `vecteur` | `(a ; b ; c)` ou une colonne | `direction` : à un facteur près |
| `matrice` | Une matrice de même taille | `variables` |
| `famille` | Solution générale d'une équation différentielle linéaire, avec les constantes et la base choisies par l'étudiant | `valeur` : solution particulière. `base` : solutions homogènes. `variables` |

- **`variables`** : `'x'`, `['x', 'y']`, ou un domaine par lettre :
  `{ x: [1, 6], n: { entier: true, min: 0, max: 12 } }`. Sans domaine, `x` parcourt
  [−3 ; 3]. Le préciser dès que l'expression n'est pas définie partout.
- **`pieges`** : `[{ valeur, message }]`, des réponses fausses typiques. Le
  message s'affiche quand l'étudiant tombe dessus.
- **Réponse ouverte** (« donner un exemple de… ») : `type: 'libre'` dans une
  question, avec une fonction `controle`. Voir `exemple-matrices` dans
  [questions.js](../src/lib/server/prototype/questions.js).

## Comment la réponse est jugée

1. **Lecture.** `lecture.js` corrige les écritures courantes (virgule décimale,
   `sh`, `ln(x)` tapé en lettres), refuse ce qui est ambigu, puis confie
   l'analyse au module `latex-syntax` de
   [Compute Engine](https://epsil.dev/compute-engine/).
2. **Comparaison.** `evaluer.js` calcule les deux expressions en 30 points,
   toujours les mêmes. Les rationnels sont calculés exactement : `2^50 − 1` n'est
   pas confondu avec `2^50`.
3. **Forme.** `formes.js` relit l'écriture de l'étudiant si une forme est demandée.

Les intervalles français (`]0 ; 1[`), que l'analyseur ne connaît pas, sont lus par
`ensembles.js`.

### Pourquoi pas le moteur complet de Compute Engine

Essais du 29 décembre 2026, version 0.238.0 :

| | Moteur complet | Module `latex-syntax` |
|---|---|---|
| Taille compressée | 2,3 Mo | 184 Ko |
| `9^{9^{9^9}}` | Bloque 7 s, malgré une limite de 300 ms | Lu, puis refusé aussitôt |
| `cosh²x − sinh²x = 1` | Égalité non établie | Reconnue par notre comparaison |
| `[0 ; 1[` | Erreur de lecture | Lu par `ensembles.js` |

L'analyseur a lui aussi des cas qui explosent : barres `|` répétées, parenthèses
non refermées, erreurs au fond de fonctions emboîtées. `lecture.js` les écarte
avant l'analyse et traite chaque parenthèse séparément. **Avant de changer la
version de la bibliothèque, relancer les tests**, dont « répond vite à une saisie
hostile ». Les versions sont fixées sans `^` : la bibliothèque publie plusieurs
fois par semaine.

### Limites connues

- L'égalité est testée en des points, pas démontrée. Deux expressions différentes
  mais égales à 10⁻¹⁰ près sur tout le domaine passeraient pour égales.
- Une réponse qui recopie l'énoncé peut être juste si l'énoncé s'écrit avec les
  notations admises. Demander alors une `forme`. Intégrales, sommes et limites
  non calculées sont refusées.
- `factorisee` ne contrôle que les polynômes d'une variable.
- Pas encore pris en charge : unités, congruences (`x ≡ 2 [3]`), développements
  limités avec `o(xⁿ)`, solutions paramétrées (`kπ, k ∈ ℤ`), systèmes.

## Le champ de saisie

[ChampMaths.svelte](../src/lib/components/maths/ChampMaths.svelte) affiche un champ
[MathLive](https://mathlive.io), chargé à la demande (environ 220 Ko compressés).
L'option `saisie` règle son clavier virtuel, qui s'ouvre au toucher :

| Option | Effet |
|---|---|
| `touches` | Groupes de touches : `calcul`, `fonctions`, `complexe`, `ensemble`, `liste`, `couple` |
| `lettres` | Lettres de la question : `['x', 'n']` |
| `lignes`, `colonnes` | Matrice à remplir |
| `coordonnees` | Couple ou triplet à remplir |

Si MathLive ne se charge pas, un champ de texte le remplace : le moteur lit
aussi `4*sqrt(6)/3`.

## Brancher un exercice du site

`question.js` décrit une question (énoncé, champs, étapes) et sépare ce qui est
public de ce qui reste sur le serveur :

- `questionPublique(question)` : à envoyer au navigateur ;
- `juger(question, reponses)` : verdict, corrigé si la réponse est juste, énoncé
  de l'étape suivante ;
- `QuestionInteractive.svelte` : affiche la question et appelle le serveur.

Le modèle est [la route du prototype](../src/routes/api/prototype/reponse/+server.js).
Dans une page d'exercice, le corrigé est déjà public : vérifier sur le serveur
garde la page légère, sans rien cacher.

**À décider avant de brancher la banque** : où écrire la réponse attendue. La
proposition est une commande dans la source `.tex`, sur le modèle des QCM :

```latex
\saisie{nombre}{\frac{4\sqrt6}{3}}[forme=exacte]
```

Elle toucherait exobase, son contrôle des sources et `parse-latex.js`.

## Brancher un jeu

Un jeu tourne sans installation de paquets. Une commande réunit le moteur en un
fichier de 650 Ko (190 Ko compressés) :

```bash
pnpm build:maths:jeu game/<jeu>/engine/vendor
```

Le champ se déclare ensuite comme les autres types du socle :

```js
import { saisie } from './vendor/maths.min.js';

activity({
  fields: { f: saisie({ type: 'expression', variables: 'x' }) },
  solve: ({ a }) => ({ numbers: { f: `${3 * a}x^2` }, choices: {} }),
  // …
});
```

Une saisie illisible ou à reprendre lève une erreur rédigée pour le joueur : le
socle refuse l'action sans compter de tentative. Un
[test](../tests/build/maths-questions.test.js) le vérifie avec le vrai `activity()`.

Avec `--saisie`, la commande ajoute `champ.js` et MathLive, à placer dans le
`public/` du jeu. Le [Laboratoire des lois](../game/prototypes/laboratoire-lois/public/saisie.js)
montre comment monter le champ, avec un champ de texte en secours. Pour un jeu
bâti sur `activity()`, reste à faire : `readFields` du socle convertit tout champ
en nombre et ne lit pas un `math-field`.

Pour tracer ou simuler ce que l'élève a écrit, `compiler` transforme la saisie en
fonction :

```js
import { compiler } from './vendor/maths.min.js';

const f = compiler('2\\sqrt{n}(M-0{,}5)', ['M', 'n']);
f.en(0.7, 9); // 1,2 ; NaN si la formule n'a pas de valeur en ce point
f.contient('n'); // true
```

## Tests

```bash
npx vitest run tests/build/maths-
npx playwright test questions-interactives
```

Les tests d'interface tapent les réponses touche par touche : ils couvrent ce que
MathLive fait de la frappe, pas seulement ce que le moteur en comprend.
