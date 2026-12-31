// Atelier 2, l’inversion. Référence mathématique : exercice Lb2x.
import references from "../../exercices/references.json" with { type: "json" };
import { jugerCauchy, jugerSimulateur } from "../jugement.js";
import { choix, formule } from "../types.js";

const { taux } = references.attente;
const F = "1-exp(-2t)";

const situation = {
  texte: [
    "À un poste de contrôle, l’attente $T$ avant le prochain véhicule suit la loi exponentielle de paramètre $\\lambda=2$ par minute. On veut simuler ces attentes pour préparer les relèves.",
    "L’ordinateur ne sait produire qu’une chose : un nombre $U$, uniforme entre $0$ et $1$. À vous de transformer $U$ en attente.",
  ],
  densite: "2exp(-2t)",
  repartition: F,
  densiteCauchy: "1/(π(1+x^2))",
  esperance: 1 / taux,
};

const etapes = [
  choix({
    id: "lecture",
    titre: "Lire la courbe",
    question: "La fonction de répartition de $T$ est $F(t)=1-e^{-2t}$ pour $t\\ge 0$. À chaque valeur de $U$, on associe l’instant $t$ où $F(t)=U$. La figure le fait pour $20$ valeurs régulièrement espacées : les instants sont serrés près de $0$, puis de plus en plus écartés. Quand $U$ est tiré au hasard, pourquoi l’instant obtenu a-t-il la même loi que $T$ ?",
    propositions: [
      { texte: "L’instant tombe entre $a$ et $b$ quand $U$ tombe entre $F(a)$ et $F(b)$, donc avec la probabilité $F(b)-F(a)$." },
      { texte: "Les valeurs de $U$ proches de $0$ sont les plus fréquentes, et elles donnent les attentes courtes.", message: "$U$ est uniforme : aucune valeur n’est favorisée. Si les instants se resserrent, cela vient de la courbe : où monte-t-elle le plus vite ?" },
      { texte: "$F$ est croissante : plus $U$ est grand, plus l’attente est longue.", message: "C’est vrai, mais cela ne suffit pas : la formule $T=U$ est croissante elle aussi, et ne donne pas la bonne loi. Quelle est la probabilité que l’instant tombe entre $0$ et $0{,}5$ min ?" },
      { texte: "$F(t)$ varie entre $0$ et $1$, exactement comme $U$.", message: "Toutes les fonctions de répartition varient entre $0$ et $1$. Ce fait permet de résoudre $F(t)=U$, mais il ne dit pas quelle loi on obtient. Déplacez la fenêtre et comparez avec la bande sur l’axe de $U$." },
    ],
    correction: {
      texte: "$F$ est continue et strictement croissante sur $[0,+\\infty[$ : l’instant est entre $a$ et $b$ exactement quand $U$ est entre $F(a)$ et $F(b)$. Comme $U$ est uniforme, cela arrive avec la probabilité $F(b)-F(a)=\\mathrm{P}(a<T\\le b)$. Là où la courbe monte vite, une même durée reçoit donc plus de tirages. Le raisonnement vaut pour toute fonction de répartition continue et strictement croissante : c’est la méthode de l’inversion.",
    },
  }),
  formule({
    id: "simulateur",
    titre: "Simulateur",
    question: "Écrivez une formule en $U$ qui a la même loi que l’attente $T$.",
    variable: "U",
    saisie: { lettres: ["U"] },
    membre: "T=",
    juger: (x) =>
      jugerSimulateur(x, {
        repartition: F,
        esperance: 1 / taux,
        erreurs: [
          { formule: "1-exp(-2U)", message: "Vous avez appliqué $F$ à $U$ : aucune attente ne dépasse $0{,}87$ min. Il faut faire l’inverse, trouver l’instant $t$ pour lequel $F(t)=U$." },
          { formule: "exp(-2U)", message: "Vos attentes restent entre $0{,}13$ et $1$ min. Il faut résoudre une équation d’inconnue $t$, pas remplacer $t$ par $U$." },
          { formule: "2exp(-2U)", message: "Vous avez appliqué la densité à $U$. Une densité ne transforme pas un tirage en attente : partez de $F(t)=U$." },
          { formule: "-2ln(1-U)", message: "L’histogramme est trop étalé : l’attente moyenne vaut $2$ min au lieu de $0{,}5$. Vérifiez comment vous avez isolé $t$ à la fin du calcul." },
          { formule: "-ln(1-U)", message: "Vous simulez la loi de paramètre $1$. Où est passé le $2$ de $e^{-2t}$ ?" },
          { formule: "ln(1-U)/2", message: "Toutes vos attentes sont négatives. Quel est le signe de $\\ln$ entre $0$ et $1$ ?" },
          { formule: "-ln((1-U)/2)", message: "Aucune attente n’est inférieure à $0{,}69$ min. La division par $2$ porte sur le logarithme, pas sur ce qu’il contient." },
        ],
      }),
    correction: {
      formule: "-ln(1-U)/2",
      python: `# U peut valoir 0, pas 1
U = rand()
# log : logarithme népérien
T = -log(1 - U)/2`,
      texte: "On résout $F(t)=U$ : $1-e^{-2t}=U$ donne $e^{-2t}=1-U$, puis $t=-\\frac12\\ln(1-U)$. Pour $t\\ge 0$, $\\mathrm{P}\\left(-\\tfrac12\\ln(1-U)\\le t\\right)=\\mathrm{P}(U\\le F(t))=F(t)$ : c’est la loi voulue.",
    },
  }),
  choix({
    id: "preuve",
    titre: "Deux formules",
    question: "Une équipe utilise $-\\frac12\\ln(1-U)$, une autre $-\\frac12\\ln(U)$. Pour un même $U$, elles n’obtiennent pas la même attente. Pourtant, les deux simulateurs sont corrects. Pourquoi ?",
    propositions: [
      { texte: "$1-U$ est uniforme sur $]0,1[$, comme $U$ : les deux formules ont donc la même loi." },
      { texte: "Les deux formules ont la même moyenne, $0{,}5$ min : elles ont donc la même loi.", message: "La formule $T=U$ a aussi pour moyenne $0{,}5$, et ce n’est pas une loi exponentielle. La moyenne ne suffit pas à reconnaître une loi." },
      { texte: "Les deux histogrammes suivent la densité sur $10\\,000$ tirages : cela le démontre.", message: "Un histogramme peut rendre une loi plausible, pas la démontrer : une loi très proche donnerait presque le même dessin. Quelle est la loi de $1-U$ ?" },
      { texte: "La loi exponentielle est sans mémoire : remplacer $U$ par $1-U$ ne change rien.", message: "L’absence de mémoire concerne l’attente $T$, pas le tirage $U$. Quelle est la loi de $1-U$ ?" },
    ],
    correction: {
      texte: "Si $U$ est uniforme sur $]0,1[$, $1-U$ l’est aussi. La même fonction, appliquée à deux variables de même loi, donne deux variables de même loi. Les valeurs diffèrent à chaque tirage, mais la loi est la même.",
    },
  }),
  formule({
    id: "aberrantes",
    titre: "Des mesures aberrantes",
    question: "Pour éprouver le simulateur, on veut aussi des mesures parfois énormes, de loi de Cauchy. Reprenez votre méthode : tout se prépare sur papier, puis écrivez la formule en $U$.",
    variable: "U",
    saisie: { touches: ["calcul", "fonctions"], lettres: ["U"] },
    membre: "X=",
    juger: (x) =>
      jugerCauchy(x, {
        degres: "Ici, les angles sont en radians.",
        erreurs: [
          { formule: "arctan(U)/π+1/2", message: "Vous avez appliqué $F$ à $U$ : vos valeurs restent entre $0{,}5$ et $0{,}75$. Il faut faire l’inverse, trouver $x$ pour lequel $F(x)=U$." },
          { formule: "arctan(U)/π", message: "Vous avez appliqué une primitive de $f$ à $U$. Il faut faire l’inverse, trouver $x$ pour lequel $F(x)=U$." },
          { formule: "1/(π(1+U^2))", message: "Vous avez appliqué la densité à $U$. Partez plutôt de l’équation $F(x)=U$." },
          { formule: "tan(U)", message: "Vos valeurs restent entre $0$ et $1{,}56$. Reprenez $F$ : par quoi l’arctangente est-elle divisée, et que vaut $F(0)$ ?" },
          { formule: "tan(U-1/2)", message: "Vos valeurs restent entre $-0{,}55$ et $0{,}55$. Dans $F$, l’arctangente est divisée par un nombre que vous avez perdu." },
          { formule: "tan((U-1/2)/π)", message: "Vos valeurs restent proches de $0$. Pour isoler l’arctangente, faut-il diviser ou multiplier ?" },
          { formule: "πtan(U-1/2)", message: "Vos valeurs restent entre $-1{,}72$ et $1{,}72$. Isolez d’abord l’arctangente, et prenez la tangente en dernier." },
          { formule: "tan(πU/2)", message: "Toutes vos valeurs sont positives. $F(x)$ s’obtient en intégrant depuis $-\\infty$, pas depuis $0$ : que vaut $F(0)$ ?" },
          { formule: "arctan(π(U-1/2))", message: "L’équation est bien résolue jusqu’à $\\arctan(x)$. Il reste à trouver $x$." },
        ],
      }),
    correction: {
      formule: "tan(π(U-1/2))",
      python: `U = rand()
X = tan(pi*(U - 1/2))`,
      texte: "$F(x)=\\displaystyle\\int_{-\\infty}^x\\frac{\\mathrm{d}s}{\\pi(1+s^2)}=\\frac1\\pi\\arctan(x)+\\frac12$. L’équation $F(x)=U$ donne $\\arctan(x)=\\pi\\left(U-\\frac12\\right)$, puis $x=\\tan\\left(\\pi\\left(U-\\frac12\\right)\\right)$. Image : un projecteur placé à $1$ m d’un mur s’arrête dans une direction au hasard ; $x$ est la position de la tache sur le mur. Près de la parallèle au mur, elle part très loin.",
    },
  }),
];

export default {
  id: "attente",
  titre: "Fabriquer une attente",
  ouverture: { qui: "La colonelle", texte: "Je veux voir mille nuits avant de risquer celle-ci. Passez au poste de contrôle : le simulateur doit savoir y faire attendre." },
  situation,
  etapes,
  cloture: { qui: "L’adjudante", texte: "Une attente, puis des mesures aberrantes : la même méthode. C’est la démonstration qui le garantit, pas l’histogramme. Je la veux par écrit." },
  bilan: "Sur papier et sans regarder les corrections : montrez en trois lignes que $-\\frac12\\ln(1-U)$ suit la loi exponentielle de paramètre $2$. Refaites la démonstration pour une fonction de répartition $F$ continue et strictement croissante sur $\\mathbb{R}$. Calculez enfin la proportion des valeurs d’une loi de Cauchy qui sortent de $[-20,20]$, et comparez-la à celle de la page.",
};
