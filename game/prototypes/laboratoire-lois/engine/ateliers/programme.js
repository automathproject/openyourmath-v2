// Atelier 7, la lecture de programmes Python. Exportées en qcm par tools/exporter-qcm.js.
// Entre `…` : du code. Les fonctions sont celles du notebook (from pylab import *).
import { choix } from "../types.js";

// Huit questions courtes : 5 points chacune.
const question = (reste) => choix({ bareme: (erreurs) => (erreurs ? 2 : 5), ...reste });

export default {
  id: "programme",
  titre: "Lire un programme",
  ouverture: { qui: "Le sergent", texte: "J’ai relu les programmes : aucun message d’erreur. Donc c’est bon, on peut partir, non ?" },
  situation: {
    texte: [
      "Un programme de simulation peut s’exécuter sans message d’erreur et donner un résultat faux. Ici, on n’écrit pas de code : on lit de courts programmes Python, on prévoit leur résultat et on cherche ce qui ne va pas.",
      "On suppose que `from pylab import *` a été exécuté. `rand()` donne un nombre uniforme sur $[0,1[$, et `rand(N)` un tableau de $N$ tirages indépendants. À faire en dernier : ces programmes reprennent les formules des autres ateliers.",
    ],
  },
  etapes: [
    question({
      id: "graine",
      titre: "Fixer la graine",
      question: "Que peut-on affirmer avant même d’exécuter ce programme ?",
      code: `seed(1)
a = rand()
b = rand()
seed(1)
c = rand()`,
      propositions: [
        { texte: "`a` et `c` sont égaux, et `b` est un autre tirage." },
        { texte: "`a`, `b` et `c` sont égaux : la graine fixe la valeur de `rand()`.", message: "La graine fixe le début d’une suite de nombres, pas une valeur unique. Combien de fois `rand()` est-il appelé entre les deux `seed(1)` ?" },
        { texte: "Les trois sont différents : `rand()` donne un nouveau nombre à chaque appel.", message: "C’est vrai tant que l’on avance dans la suite. Que fait le second `seed(1)` ?" },
        { texte: "`b` et `c` sont égaux : `seed(1)` reprend la suite là où elle en était.", message: "`seed(1)` ne poursuit pas la suite en cours. À quel endroit la replace-t-il ?" },
      ],
      correction: {
        texte: "`rand()` parcourt une suite de nombres calculés, et `seed(1)` la remet au début : le premier nombre tiré ensuite est toujours le même. On fixe la graine pour retrouver exactement les mêmes résultats, par exemple en cherchant une erreur. On la fixe une seule fois, au début : dans une boucle, tous les tirages seraient identiques.",
      },
    }),
    question({
      id: "boucle",
      titre: "Compter les succès",
      question: "Dix appels de `Binomiale(50, 0.2)` ont donné $0, 0, 50, 0, 0, 0, 50, 0, 0, 0$. Quelle est l’erreur ?",
      code: `def Binomiale(n, p):
    U = rand()
    K = 0
    for i in range(n):
        if U < p:
            K = K + 1
    return K`,
      propositions: [
        { texte: "`rand()` n’est appelé qu’une fois : les $50$ véhicules partagent le même tirage." },
        { texte: "Le test est à l’envers : il fallait écrire `U > p`.", message: "Avec `U > p`, on obtiendrait encore seulement $0$ ou $50$. Combien de tirages différents ce programme utilise-t-il ?" },
        { texte: "`range(n)` s’arrête à `n - 1` : il manque un véhicule.", message: "`range(n)` va de $0$ à $n-1$ : cela fait bien $n$ tours. Regardez ce qui change d’un tour à l’autre." },
        { texte: "Il n’y a pas d’erreur : c’est la dispersion normale d’une loi binomiale.", message: "La loi $\\mathcal B(50\\,;0{,}2)$ a pour espérance $10$ et pour écart type $2{,}8$. Obtenir $50$ est pratiquement impossible." },
      ],
      correction: {
        texte: "Le tirage est fait avant la boucle : le test donne donc le même résultat aux $50$ tours. La moyenne de nombreux appels vaut pourtant $10$, comme attendu : elle ne révèle pas l’erreur, contrairement à l’histogramme. Il faut un nouveau tirage à chaque tour.",
        python: `def Binomiale(n, p):
    K = 0
    for i in range(n):
        if rand() < p:
            K = K + 1
    return K`,
      },
    }),
    question({
      id: "tableau",
      titre: "Une proportion en une ligne",
      question: "Que contient `p` ?",
      code: "p = mean(rand(10000) < 0.2)",
      propositions: [
        { texte: "La proportion des tirages inférieurs à $0{,}2$ : un nombre proche de $0{,}2$." },
        { texte: "La moyenne des tirages inférieurs à $0{,}2$ : un nombre proche de $0{,}1$.", message: "La comparaison ne garde pas les tirages : elle les remplace par `True` ou `False`. Combien valent-ils dans un calcul ?" },
        { texte: "Le nombre de tirages inférieurs à $0{,}2$ : un nombre proche de $2000$.", message: "C’est ce que donnerait `sum`. Que fait `mean` en plus ?" },
        { texte: "`True` ou `False`, selon le résultat de la comparaison.", message: "`rand(10000)` est un tableau : la comparaison donne $10\\,000$ résultats, un par tirage. Que fait ensuite `mean` ?" },
      ],
      correction: {
        texte: "`rand(10000) < 0.2` est un tableau de `True` et de `False`. Dans un calcul, `True` vaut $1$ et `False` vaut $0$ : la moyenne est donc la proportion de `True`. C’est l’égalité $\\mathrm P(A)=\\mathrm E(\\mathbf 1_A)$, écrite en Python.",
      },
    }),
    question({
      id: "logarithme",
      titre: "Un tirage nul",
      question: "On simule une attente exponentielle de paramètre $2$. `rand()` peut renvoyer $0$, jamais $1$. Quelle ligne donne la bonne loi et toujours un nombre fini ?",
      propositions: [
        { texte: "`T = -log(1 - rand())/2`" },
        { texte: "`T = -log(rand())/2`", message: "La loi est la bonne, mais que se passe-t-il si `rand()` renvoie $0$ ?" },
        { texte: "`T = -log(rand() + 0.001)/2`", message: "Le résultat est toujours fini, mais ce décalage change la loi : aucune attente ne peut plus dépasser $3{,}46$ min." },
        { texte: "`T = log(1 - rand())/2`", message: "Quel est le signe de ce nombre ?" },
      ],
      correction: {
        texte: "`1 - rand()` est dans $]0,1]$ : son logarithme est toujours défini. Cette variable a la même loi que `rand()`, donc l’attente a la bonne loi. Un tirage nul est très rare, mais il donnerait une attente infinie, et la moyenne de tous les tirages serait infinie elle aussi.",
      },
    }),
    question({
      id: "normalisation",
      titre: "Des barres trop hautes",
      question: "On compare des tirages de la loi de Cauchy à leur densité. Avec `density=True`, l’aire totale des barres affichées vaut $1$. Les barres dépassent un peu la courbe, même avec beaucoup plus de tirages. Pourquoi ?",
      code: `X = tan(pi*(rand(100000) - 1/2))
hist(X, bins=80, range=(-20, 20), density=True)
x = linspace(-20, 20, 1000)
plot(x, 1/(pi*(1 + x**2)))`,
      propositions: [
        { texte: "Les tirages hors de $[-20,20]$ sont ignorés : les barres affichées se partagent une aire de $1$, plus grande que l’aire sous la courbe." },
        { texte: "La formule de `X` est fausse : elle donne trop de valeurs proches de $0$.", message: "La formule est la bonne : c’est la solution de $F(x)=U$. Comparez l’aire des barres à l’aire sous la courbe entre $-20$ et $20$." },
        { texte: "Les classes sont trop larges : au sommet, une barre large dépasse toujours la courbe.", message: "C’est l’inverse : une barre a la hauteur moyenne de la densité sur sa classe, donc moins que le sommet. Comparez plutôt les aires." },
        { texte: "C’est le hasard : les écarts disparaîtraient avec un autre tirage.", message: "Des écarts dus au hasard iraient dans les deux sens et diminueraient avec le nombre de tirages. Comparez plutôt les aires." },
      ],
      correction: {
        texte: "Entre $-20$ et $20$, l’aire sous la courbe vaut $0{,}968$, pas $1$ : les barres sont donc trop hautes d’environ $3$ %. On règle le problème en donnant à chaque tirage le poids $\\frac{1}{N\\times\\text{largeur}}$, où $N$ compte tous les tirages, même ceux que l’on n’affiche pas.",
        python: `N = len(X)
largeur = 40/80
poids = ones(N)/(N*largeur)
hist(X, bins=80, range=(-20, 20),
     weights=poids)`,
      },
    }),
    question({
      id: "cumul",
      titre: "Toutes les moyennes d’un coup",
      question: "`X` contient $n$ tirages. On veut tracer les moyennes successives $M_1,\\dots,M_n$, où $M_k$ est la moyenne des $k$ premiers tirages. `cumsum(X)` contient les sommes successives. Quelle ligne convient ?",
      propositions: [
        { texte: "`M = cumsum(X)/arange(1, n + 1)`" },
        { texte: "`M = cumsum(X)/arange(n)`", message: "`arange(n)` va de $0$ à $n-1$. Par quoi la première somme est-elle divisée ?" },
        { texte: "`M = cumsum(X)/n`", message: "Toutes les sommes sont divisées par $n$, même la première. Que doit valoir $M_1$ ?" },
        { texte: "`M = mean(X)`", message: "Cette ligne donne un seul nombre, $M_n$. On veut les $n$ moyennes." },
      ],
      correction: {
        texte: "`arange(1, n + 1)` contient $1,2,\\dots,n$ : la division se fait terme à terme, et la $k$-ième somme est divisée par $k$. En Python, la borne de fin n’est pas comprise, d’où le `n + 1`.",
      },
    }),
    question({
      id: "fonction",
      titre: "Compléter une fonction",
      question: "Cette fonction doit donner une estimation de $\\displaystyle\\int_a^b g(x)\\,\\mathrm dx$ et la demi-largeur de son intervalle de confiance à $95$ %. Quelle est la ligne manquante ?",
      code: `def MonteCarlo(g, a, b, N):
    X = a + (b - a)*rand(N)
    # ligne manquante
    e = 1.96*std(Y, ddof=1)/sqrt(N)
    return mean(Y), e`,
      propositions: [
        { texte: "`Y = (b - a)*g(X)`" },
        { texte: "`Y = g(X)`", message: "`mean(Y)` estime alors la hauteur moyenne de $g$. Essayez avec $g=1$ : que doit renvoyer la fonction ?" },
        { texte: "`Y = g(X)/(b - a)`", message: "Essayez avec $g=1$ : que vaut l’intégrale, et que renvoie la fonction ?" },
        { texte: "`Y = (b - a)*g(rand(N))`", message: "`X` ne sert plus à rien : entre quelles valeurs $g$ est-elle calculée ?" },
      ],
      correction: {
        texte: "`X` est uniforme sur $[a,b]$, de densité $\\frac{1}{b-a}$, donc $\\mathrm E\\big((b-a)\\,g(X)\\big)=\\displaystyle\\int_a^b g(x)\\,\\mathrm dx$. Le facteur $b-a$ doit être dans `Y`, et pas seulement dans la moyenne : la demi-largeur en dépend aussi. Le test $g=1$, qui doit donner exactement $b-a$, est un bon réflexe.",
      },
    }),
    question({
      id: "appels",
      titre: "Deux tirages ou quatre ?",
      question: "Une équipe simule les écarts $X$ et $Y$ d’un largage. Elle appelle `rand(N)` quatre fois, au lieu d’utiliser les mêmes tirages dans les deux formules. Le couple $(X,Y)$ a-t-il la bonne loi : deux lois normales d’écart type $40$, indépendantes ?",
      code: `X = 40*sqrt(-2*log(1-rand(N)))*cos(2*pi*rand(N))
Y = 40*sqrt(-2*log(1-rand(N)))*sin(2*pi*rand(N))`,
      propositions: [
        { texte: "Oui : `X` et `Y` ont chacun la bonne loi, et ils sont indépendants car leurs tirages le sont." },
        { texte: "Non : `X` et `Y` doivent partager leurs tirages pour décrire le même impact.", message: "Un impact est ici un couple d’écarts indépendants. Quelle est la loi de `X` ? Celle de `Y` ? Ont-ils des tirages en commun ?" },
        { texte: "Non : avec quatre tirages au lieu de deux, les écarts sont plus dispersés.", message: "Chaque écart n’utilise toujours que deux tirages, comme dans la méthode de Box-Müller. Quel est son écart type ?" },
        { texte: "Oui, car `rand(N)` renvoie les mêmes nombres à chaque appel.", message: "La réponse est oui, mais pas pour cette raison : `rand(N)` donne de nouveaux tirages à chaque appel." },
      ],
      correction: {
        texte: "Chaque ligne donne une loi normale d’écart type $40$, et les deux lignes n’ont aucun tirage en commun : `X` et `Y` sont indépendants. Le programme est donc juste, mais il fait deux fois trop de tirages. La méthode de Box-Müller obtient les deux écarts avec les mêmes $U$ et $V$, et ils sont quand même indépendants.",
        python: `U = 1 - rand(N)
V = rand(N)
D = 40*sqrt(-2*log(U))
X = D*cos(2*pi*V)
Y = D*sin(2*pi*V)`,
      },
    }),
  ],
  cloture: { qui: "La colonelle", texte: "Un programme qui tourne n’est pas toujours un programme juste. Celui-ci, vous l’avez relu. Nous pouvons partir." },
  bilan: "Dans le notebook du TP : écrivez vous-même la fonction qui simule la loi binomiale, puis celle qui estime une intégrale avec sa demi-largeur. Contrôlez chacune sur un cas dont vous connaissez la réponse.",
};
