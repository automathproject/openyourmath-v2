// Atelier 2, l’inversion. Référence mathématique : exercice Lb2x.
import references from "../../exercices/references.json" with { type: "json" };
import { jugerRepartition, jugerSimulateur } from "../jugement.js";
import { choix, formule } from "../types.js";

const { taux } = references.attente;
const F = "1-exp(-2t)";

const situation = {
  texte: [
    "À un poste de contrôle, l’attente $T$ avant le prochain véhicule suit la loi exponentielle de paramètre $\\lambda=2$ par minute. On veut simuler ces attentes pour préparer les relèves.",
    "L’ordinateur ne sait produire qu’une chose : un nombre $U$, uniforme entre $0$ et $1$. À vous de transformer $U$ en attente.",
  ],
  densite: "2exp(-2t)",
  densiteTex: "f(t)=2\\,e^{-2t}\\quad(t\\ge 0)",
  esperance: 1 / taux,
};

const etapes = [
  formule({
    id: "repartition",
    titre: "Fonction de répartition",
    question: "Calculez $F(t)=\\mathrm{P}(T\\le t)$ pour $t\\ge 0$.",
    variable: "t",
    saisie: { lettres: ["t"] },
    membre: "F(t)=",
    juger: (x) =>
      jugerRepartition(x, {
        attendue: F,
        erreurs: [
          { formule: "exp(-2t)", message: "C’est $\\mathrm{P}(T>t)$ : votre courbe descend de $1$ vers $0$. On cherche la probabilité de l’événement contraire." },
          { formule: "2exp(-2t)", message: "C’est la densité $f$. La répartition s’obtient en intégrant $f$ entre $0$ et $t$." },
          { formule: "-exp(-2t)", message: "C’est bien une primitive de $f$. Il reste à prendre sa valeur entre $0$ et $t$ : que vaut-elle en $0$ ?" },
          { formule: "1-exp(-t/2)", message: "Votre courbe monte trop lentement : c’est la loi de moyenne $2$ minutes. Ici, $2$ est le paramètre, pas la moyenne." },
          { formule: "1-2exp(-2t)", message: "Votre formule vaut $-1$ en $t=0$. Vérifiez la primitive de $2e^{-2t}$." },
        ],
      }),
    correction: {
      formule: F,
      texte: "$F(t)=\\displaystyle\\int_0^t 2e^{-2s}\\,\\mathrm{d}s=\\left[-e^{-2s}\\right]_0^t=1-e^{-2t}$. La courbe part de $0$ et monte vers $1$.",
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
    titre: "Justification",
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
];

export default {
  id: "attente",
  titre: "Fabriquer une attente",
  ouverture: { qui: "La colonelle", texte: "Je veux voir mille nuits avant de risquer celle-ci. Passez au poste de contrôle : le simulateur doit savoir y faire attendre." },
  situation,
  etapes,
  cloture: { qui: "L’adjudante", texte: "Deux formules, une seule loi. C’est la démonstration qui le garantit, pas l’histogramme. Je la veux par écrit." },
  bilan: "Sur papier et sans regarder les corrections : montrez en trois lignes que $-\\frac12\\ln(1-U)$ suit la loi exponentielle de paramètre $2$. Dites ensuite ce que l’histogramme apporte, et ce qu’il ne démontre pas.",
};
