// src/lib/server/prototype/questions.js
// Prototype : questions interactives tirées de la banque. Les énoncés sont
// adaptés d'exercices existants, cités par leur identifiant ; les exercices
// d'origine ne changent pas. Chaque réponse a été recalculée.
// Le choix des exercices est expliqué dans docs/plan-exercices-interactifs.md.

const entier = { entier: true, min: 1, max: 12 };
const deux = [
  [0, 0],
  [0, 0],
];
const produit = (A, B) =>
  deux.map((ligne, i) =>
    ligne.map((_, j) => A[i][0] * B[0][j] + A[i][1] * B[1][j]),
  );
const nulle = (M) => M.every((ligne) => ligne.every((x) => Math.abs(x) < 1e-9));

export const THEMES = [
  "Ensembles et nombres",
  "Algèbre",
  "Géométrie",
  "Analyse",
  "Probabilités",
  "Énigme",
];

const simple = ({ enonce, champs, controle, solution, ...reste }) => ({
  ...reste,
  etapes: [{ enonce, champs, controle, solution }],
});

export const QUESTIONS = [
  simple({
    id: "inequation",
    theme: "Ensembles et nombres",
    titre: "Résoudre une inéquation",
    format: "Réunion d’intervalles",
    source: { uuid: "zL1k", auteur: "Antoine Crouzet" },
    enonce:
      "Résoudre dans $\\mathbb{R}$ l’inéquation $\\dfrac{(x+1)(x-2)}{2x+1} > 0$.",
    champs: [
      {
        id: "s",
        avant: "$\\mathcal{S} =$",
        libelle: "Ensemble des solutions",
        saisie: { touches: ["ensemble"] },
        attendu: {
          type: "ensemble",
          valeur: "]-1;-\\frac12[\\cup]2;+\\infty[",
          pieges: [
            {
              valeur: "]-\\infty;-1[\\cup]-\\frac12;2[",
              message:
                "Vous avez résolu l’inéquation contraire. Reprenez les signes du tableau.",
            },
            {
              valeur: "]-\\infty;-1[\\cup]2;+\\infty[",
              message:
                "C’est le signe du numérateur seul. Tenez compte de $2x+1$.",
            },
          ],
        },
      },
    ],
    solution:
      "Tableau de signes sur $\\mathbb{R}\\setminus\\{-\\frac12\\}$ : $\\mathcal{S} = \\left]-1\\,;-\\frac12\\right[\\cup\\left]2\\,;+\\infty\\right[$.",
  }),
  simple({
    id: "complementaire",
    theme: "Ensembles et nombres",
    titre: "Complémentaire",
    format: "Ensemble fini",
    source: { uuid: "dPvd", auteur: "Antoine Crouzet" },
    enonce:
      "Soient $A = \\{1\\,;2\\,;3\\,;4\\,;5\\,;6\\,;7\\}$ et $D = \\{3\\,;6\\}$. Déterminer le complémentaire de $D$ dans $A$.",
    champs: [
      {
        id: "s",
        avant: "$\\overline{D} =$",
        libelle: "Complémentaire de D",
        saisie: { touches: ["liste"] },
        attendu: { type: "liste", valeur: "\\{1;2;4;5;7\\}" },
      },
    ],
    solution:
      "On retire de $A$ les éléments de $D$ : $\\overline{D} = \\{1\\,;2\\,;4\\,;5\\,;7\\}$.",
  }),
  simple({
    id: "equation-complexe",
    theme: "Ensembles et nombres",
    titre: "Équation du second degré dans C",
    format: "Nombres complexes, sans ordre",
    source: { uuid: "MFeO", auteur: "Eliane Cousquer" },
    enonce: "Résoudre dans $\\mathbb{C}$ l’équation $z^2-(11-5i)z+24-27i=0$.",
    champs: [
      {
        id: "s",
        avant: "$\\mathcal{S} =$",
        libelle: "Ensemble des solutions",
        saisie: { touches: ["liste", "complexe"] },
        attendu: { type: "liste", valeur: "\\{5-2i;6-3i\\}", complexe: true },
      },
    ],
    solution: "$\\Delta = -2i = (1-i)^2$, d’où $z_1 = 5-2i$ et $z_2 = 6-3i$.",
  }),
  simple({
    id: "factorisation",
    theme: "Algèbre",
    titre: "Factoriser sur R",
    format: "Forme factorisée contrôlée",
    source: { uuid: "4F25", auteur: "Franz Ridde" },
    enonce:
      "Factoriser $X^6+1$ en produit de facteurs irréductibles de $\\mathbb{R}[X]$.",
    champs: [
      {
        id: "p",
        avant: "$X^6+1 =$",
        libelle: "Forme factorisée",
        saisie: { touches: ["calcul"], lettres: ["X"] },
        attendu: {
          type: "expression",
          valeur: "X^6+1",
          variables: "X",
          forme: "factorisee",
        },
      },
    ],
    solution:
      "$X^6+1 = (X^2+1)(X^2+\\sqrt3X+1)(X^2-\\sqrt3X+1)$, chaque facteur ayant un discriminant strictement négatif.",
  }),
  simple({
    id: "reste",
    theme: "Algèbre",
    titre: "Reste d’une division euclidienne",
    format: "Polynôme à grands coefficients",
    source: { uuid: "20t3", auteur: "Michel Quercia" },
    enonce:
      "Quel est le reste de la division euclidienne de $X^{50}$ par $X^2-3X+2$ ?",
    champs: [
      {
        id: "r",
        avant: "$R(X) =$",
        libelle: "Reste",
        saisie: { touches: ["calcul"], lettres: ["X"] },
        attendu: {
          type: "expression",
          valeur: "(2^{50}-1)X+2-2^{50}",
          variables: "X",
        },
      },
    ],
    solution:
      "Le reste $aX+b$ vaut $1$ en $1$ et $2^{50}$ en $2$ : $R(X) = (2^{50}-1)X+2-2^{50}$.",
  }),
  simple({
    id: "equation-matricielle",
    theme: "Algèbre",
    titre: "Équation matricielle",
    format: "Matrice à remplir",
    source: { uuid: "e3Me" },
    enonce:
      "Soient $A = \\begin{pmatrix} 2 & -1 \\\\ -1 & 4 \\end{pmatrix}$ et $AB = \\begin{pmatrix} 12 & 5 & -6 \\\\ 1 & 1 & 10 \\end{pmatrix}$. Déterminer $B$.",
    champs: [
      {
        id: "b",
        avant: "$B =$",
        libelle: "Matrice B",
        saisie: { touches: ["calcul"], lignes: 2, colonnes: 3 },
        attendu: {
          type: "matrice",
          valeur: "\\begin{pmatrix}7&3&-2\\\\2&1&2\\end{pmatrix}",
        },
      },
    ],
    solution:
      "$A^{-1} = \\dfrac17\\begin{pmatrix} 4 & 1 \\\\ 1 & 2 \\end{pmatrix}$, donc $B = A^{-1}(AB) = \\begin{pmatrix} 7 & 3 & -2 \\\\ 2 & 1 & 2 \\end{pmatrix}$.",
  }),
  simple({
    id: "exemple-matrices",
    theme: "Algèbre",
    titre: "Construire un exemple",
    format: "Réponse ouverte",
    source: { uuid: "wXFc", auteur: "Pierre-Yves Legall" },
    enonce:
      "Donner deux matrices $A$ et $B$ de $\\mathcal{M}_2(\\mathbb{R})$ telles que $AB = 0$ et $BA \\neq 0$.",
    champs: ["A", "B"].map((nom) => ({
      id: nom,
      avant: `$${nom} =$`,
      libelle: `Matrice ${nom}`,
      saisie: { touches: ["calcul"], lignes: 2, colonnes: 2 },
      attendu: { type: "libre", lignes: 2, colonnes: 2 },
    })),
    controle({ A, B }) {
      const ecrire = (M) =>
        `\\begin{pmatrix}${M.map((l) => l.map((x) => String(Math.round(x * 1000) / 1000).replace(".", "{,}")).join("&")).join("\\\\")}\\end{pmatrix}`;
      if (!nulle(produit(A, B)))
        return `Avec vos matrices, $AB = ${ecrire(produit(A, B))}$.`;
      return nulle(produit(B, A))
        ? "On a bien $AB = 0$, mais $BA$ est nulle aussi."
        : null;
    },
    solution:
      "Par exemple $A = \\begin{pmatrix} 0 & 1 \\\\ 0 & 0 \\end{pmatrix}$ et $B = \\begin{pmatrix} 1 & 0 \\\\ 0 & 0 \\end{pmatrix}$. Il y en a une infinité d’autres.",
  }),
  simple({
    id: "plan",
    theme: "Géométrie",
    titre: "Équation d’un plan",
    format: "Équation, à un facteur près",
    source: { uuid: "ol5R", auteur: "Isabelle Liousse" },
    enonce:
      "Donner une équation cartésienne du plan passant par $A(1,1,1)$, $B(2,0,1)$ et $C(-1,2,4)$.",
    champs: [
      {
        id: "p",
        avant: "$(ABC) :$",
        libelle: "Équation du plan",
        saisie: { touches: ["calcul"], lettres: ["x", "y", "z"] },
        attendu: {
          type: "equation",
          valeur: "3x+3y+z-7=0",
          variables: ["x", "y", "z"],
        },
      },
    ],
    solution: "$3x+3y+z-7 = 0$, ou toute équation proportionnelle.",
  }),
  simple({
    id: "intersection",
    theme: "Géométrie",
    titre: "Intersection d’une droite et d’un plan",
    format: "Coordonnées",
    // La correction de la banque donne λ = 12 et (14, −9, 7), qui n'est pas dans le plan.
    source: { uuid: "xYXS", auteur: "Jean-Louis Rouget" },
    enonce:
      "Déterminer le point commun à la droite $\\begin{cases} x = 2+\\lambda \\\\ y = 3-\\lambda \\\\ z = 7 \\end{cases}$ et au plan $x+3y-5z+2 = 0$.",
    champs: [
      {
        id: "m",
        avant: "$M$",
        libelle: "Coordonnées du point",
        saisie: { touches: ["calcul", "couple"], coordonnees: 3 },
        attendu: { type: "vecteur", valeur: "(-9;14;7)" },
      },
    ],
    solution:
      "$(2+\\lambda)+3(3-\\lambda)-35+2 = -22-2\\lambda$ s’annule pour $\\lambda = -11$ : $M(-9\\,;14\\,;7)$.",
  }),
  simple({
    id: "distance",
    theme: "Géométrie",
    titre: "Distance d’un point à un plan",
    format: "Valeur exacte",
    source: { uuid: "qkvG", auteur: "Isabelle Liousse" },
    enonce:
      "Calculer la distance du point $A(1,0,2)$ au plan $2x+y+z+4 = 0$. Donner la valeur exacte.",
    champs: [
      {
        id: "d",
        avant: "$d =$",
        libelle: "Distance",
        saisie: { touches: ["calcul"] },
        attendu: {
          type: "nombre",
          valeur: "\\frac{4\\sqrt6}{3}",
          forme: "exacte",
          pieges: [
            {
              valeur: "8",
              message:
                "N’oubliez pas de diviser par la norme du vecteur normal.",
            },
            {
              valeur: "\\frac86",
              message: "La norme du vecteur normal est une racine carrée.",
            },
          ],
        },
      },
    ],
    solution:
      "$d = \\dfrac{|2+0+2+4|}{\\sqrt{2^2+1^2+1^2}} = \\dfrac{8}{\\sqrt6} = \\dfrac{4\\sqrt6}{3}$.",
  }),
  simple({
    id: "limite",
    theme: "Analyse",
    titre: "Limite d’une puissance",
    format: "Valeur exacte",
    source: { uuid: "6FkT", auteur: "Franz Ridde" },
    enonce:
      "Calculer $\\displaystyle\\lim_{x\\to0}\\,\\bigl(\\ln(e+x)\\bigr)^{\\frac1x}$.",
    champs: [
      {
        id: "l",
        avant: "$\\ell =$",
        libelle: "Limite",
        saisie: { touches: ["calcul"] },
        attendu: {
          type: "nombre",
          valeur: "e^{1/e}",
          forme: "exacte",
          pieges: [
            {
              valeur: "1",
              message:
                "$1^\\infty$ est une forme indéterminée : passez au logarithme.",
            },
            {
              valeur: "\\frac1e",
              message:
                "C’est la limite du logarithme. Il reste à revenir à l’expression.",
            },
          ],
        },
      },
    ],
    solution:
      "$\\dfrac1x\\ln\\bigl(\\ln(e+x)\\bigr) = \\dfrac1x\\ln\\bigl(1+\\ln(1+\\tfrac xe)\\bigr) \\to \\dfrac1e$, donc $\\ell = e^{1/e}$.",
  }),
  simple({
    id: "primitive",
    theme: "Analyse",
    titre: "Une primitive",
    format: "À une constante près",
    source: { uuid: "1rM9", auteur: "Michel Quercia" },
    enonce:
      "Donner une primitive de $f(x) = \\dfrac{1}{x^2+x-1}$ sur $]1\\,;+\\infty[$.",
    champs: [
      {
        id: "f",
        avant: "$F(x) =$",
        libelle: "Primitive",
        saisie: { touches: ["calcul"], lettres: ["x"] },
        attendu: {
          type: "primitive",
          valeur:
            "\\frac{1}{\\sqrt5}\\ln\\left|\\frac{\\sqrt5-2x-1}{\\sqrt5+2x+1}\\right|",
          variables: { x: [1.1, 6] },
        },
      },
    ],
    solution:
      "$F(x) = \\dfrac{1}{\\sqrt5}\\ln\\left|\\dfrac{2x+1-\\sqrt5}{2x+1+\\sqrt5}\\right|$, en décomposant $f$ en éléments simples.",
  }),
  simple({
    id: "derivee-nieme",
    theme: "Analyse",
    titre: "Dérivée n-ième",
    format: "Expression en n et x",
    source: { uuid: "sF1U", auteur: "Michel Quercia" },
    enonce:
      "Soit $f(x) = e^{x\\sqrt3}\\sin x$. Calculer $f^{(n)}(x)$ pour $n \\in \\mathbb{N}$.",
    champs: [
      {
        id: "f",
        avant: "$f^{(n)}(x) =$",
        libelle: "Dérivée n-ième",
        saisie: { touches: ["calcul", "fonctions"], lettres: ["n", "x"] },
        attendu: {
          type: "expression",
          valeur: "2^ne^{x\\sqrt3}\\sin(x+n\\frac{\\pi}{6})",
          variables: { x: [-2, 2], n: { ...entier, min: 0 } },
        },
      },
    ],
    solution:
      "$f(x) = \\operatorname{Im}\\bigl(e^{(\\sqrt3+i)x}\\bigr)$ et $\\sqrt3+i = 2e^{i\\pi/6}$, donc $f^{(n)}(x) = 2^n e^{x\\sqrt3}\\sin\\bigl(x+n\\frac\\pi6\\bigr)$.",
  }),
  simple({
    id: "equation-differentielle",
    theme: "Analyse",
    titre: "Équation différentielle",
    format: "Toutes les solutions",
    source: { uuid: "Mou2", auteur: "Arnaud Bodin" },
    enonce:
      "Donner toutes les solutions réelles de $4y^{\\prime\\prime}+4y^{\\prime}+5y = \\sin(x)\\,e^{-x/2}$. Nommez vos constantes $A$ et $B$.",
    champs: [
      {
        id: "y",
        avant: "$y(x) =$",
        libelle: "Solution générale",
        saisie: { touches: ["calcul", "fonctions"], lettres: ["x", "A", "B"] },
        attendu: {
          type: "famille",
          valeur: "-\\frac{x}{8}e^{-x/2}\\cos(x)",
          base: ["e^{-x/2}\\cos(x)", "e^{-x/2}\\sin(x)"],
          variables: { x: [-3, 3] },
        },
      },
    ],
    solution:
      "$y(x) = e^{-x/2}\\Bigl(A\\cos x + B\\sin x - \\dfrac{x}{8}\\cos x\\Bigr)$, avec $A, B \\in \\mathbb{R}$.",
  }),
  simple({
    id: "sommes",
    theme: "Probabilités",
    titre: "Sommes de coefficients binomiaux",
    format: "Deux champs",
    source: { uuid: "QXqT", auteur: "Michel Quercia" },
    enonce: "Soit $n \\in \\mathbb{N}^*$. Calculer les deux sommes.",
    champs: [
      {
        id: "a",
        avant: "$\\displaystyle\\sum_{k=0}^n k\\binom nk =$",
        libelle: "Première somme",
        saisie: { touches: ["calcul"], lettres: ["n"] },
        attendu: {
          type: "expression",
          valeur: "n2^{n-1}",
          variables: { n: entier },
          pieges: [
            {
              valeur: "n2^n",
              message: "Vérifiez avec $n = 1$ : la somme vaut $1$.",
            },
          ],
        },
      },
      {
        id: "b",
        avant: "$\\displaystyle\\sum_{k=0}^n \\frac{1}{k+1}\\binom nk =$",
        libelle: "Seconde somme",
        saisie: { touches: ["calcul"], lettres: ["n"] },
        attendu: {
          type: "expression",
          valeur: "\\frac{2^{n+1}-1}{n+1}",
          variables: { n: entier },
          pieges: [
            {
              valeur: "\\frac{2^{n+1}}{n+1}",
              message:
                "En intégrant $(1+x)^n$ entre $0$ et $1$, n’oubliez pas la borne $0$.",
            },
          ],
        },
      },
    ],
    solution:
      "On dérive puis on intègre $(1+x)^n$ : $n2^{n-1}$ et $\\dfrac{2^{n+1}-1}{n+1}$.",
  }),
  simple({
    id: "ampoules",
    theme: "Probabilités",
    titre: "Trois ampoules",
    format: "Fraction irréductible",
    source: { uuid: "CtEt", auteur: "Martine Quinio" },
    enonce:
      "On prend au hasard, en même temps, trois ampoules dans un lot de $15$ dont $5$ sont défectueuses. Quelle est la probabilité qu’au moins une soit défectueuse ? Donner une fraction irréductible.",
    champs: [
      {
        id: "p",
        avant: "$P =$",
        libelle: "Probabilité",
        saisie: { touches: ["calcul"] },
        attendu: {
          type: "nombre",
          valeur: "\\frac{67}{91}",
          forme: "irreductible",
          pieges: [
            {
              valeur: "\\frac{24}{91}",
              message: "C’est la probabilité de l’événement contraire.",
            },
            {
              valeur: "1-(\\frac23)^3",
              message:
                "C’est un tirage avec remise. Ici, les trois ampoules sont prises en même temps.",
            },
          ],
        },
      },
    ],
    solution:
      "$P = 1-\\dfrac{\\binom{10}{3}}{\\binom{15}{3}} = 1-\\dfrac{120}{455} = \\dfrac{67}{91}$.",
  }),
  simple({
    id: "poisson",
    theme: "Probabilités",
    titre: "Loi de Poisson",
    format: "Valeur approchée ou calcul",
    source: { uuid: "0uu5", auteur: "Martine Quinio" },
    enonce:
      "Dans une population, une personne sur $80$ en moyenne mesure plus de $1{,}90$ m. À l’aide d’une loi de Poisson, calculer la probabilité qu’il y en ait au moins une parmi $100$ personnes. Donner le résultat à $10^{-3}$ près, ou le calcul exact.",
    champs: [
      {
        id: "p",
        avant: "$P \\approx$",
        libelle: "Probabilité",
        saisie: { touches: ["calcul"] },
        attendu: {
          type: "nombre",
          valeur: "1-e^{-5/4}",
          tolerance: 0.001,
          pieges: [
            {
              valeur: "e^{-5/4}",
              message: "C’est la probabilité qu’il n’y en ait aucune.",
            },
          ],
        },
      },
    ],
    solution:
      "Le paramètre est $\\frac{100}{80} = \\frac54$, donc $P = 1-e^{-5/4} \\approx 0{,}713$.",
  }),
  {
    id: "coffre",
    theme: "Énigme",
    titre: "Le coffre de l’arpenteuse",
    format: "Trois étapes enchaînées",
    source: { uuid: "Pe9u", auteur: "Damien Mégy", autres: ["AS6p"] },
    etapes: [
      {
        enonce:
          "Sur le couvercle, un triangle rectangle est gravé. Son hypoténuse mesure $13$ cm et son aire $30$ cm². Quelles sont les longueurs des deux autres côtés, en cm ?",
        champs: [
          {
            id: "cotes",
            avant: "$\\{a\\,;b\\} =$",
            libelle: "Longueurs des côtés",
            saisie: { touches: ["liste"] },
            attendu: { type: "liste", valeur: "\\{5;12\\}" },
          },
        ],
        solution:
          "$a^2+b^2 = 169$ et $ab = 60$, donc $(a+b)^2 = 289$ et $(a-b)^2 = 49$ : les côtés mesurent $5$ et $12$ cm.",
      },
      {
        enonce:
          "Le couvercle glisse. Dessous, une règle sans fin : le premier trait mesure la longueur du petit côté, et chaque trait est quatre fois plus court que le précédent. Quelle longueur totale obtient-on en les mettant tous bout à bout ?",
        champs: [
          {
            id: "somme",
            avant: "$L =$",
            libelle: "Longueur totale",
            saisie: { touches: ["calcul"] },
            attendu: {
              type: "nombre",
              valeur: "\\frac{20}{3}",
              forme: "exacte",
              pieges: [
                {
                  valeur: "\\frac53",
                  message: "Le premier trait compte aussi.",
                },
              ],
            },
          },
        ],
        solution:
          "$\\displaystyle L = \\sum_{n\\geq0}\\frac{5}{4^n} = \\frac{5}{1-\\frac14} = \\frac{20}{3}$.",
      },
      {
        enonce:
          "La serrure porte une inscription : « Le code est l’aire du rectangle qui a pour côtés le grand côté du triangle et la règle entière. » Quel est le code ?",
        champs: [
          {
            id: "code",
            avant: "Code :",
            libelle: "Code du coffre",
            saisie: { touches: ["calcul"] },
            attendu: { type: "nombre", valeur: "80", forme: "exacte" },
          },
        ],
        solution: "$12\\times\\dfrac{20}{3} = 80$. Le coffre s’ouvre.",
      },
    ],
  },
];

export const questionParId = new Map(QUESTIONS.map((q) => [q.id, q]));
