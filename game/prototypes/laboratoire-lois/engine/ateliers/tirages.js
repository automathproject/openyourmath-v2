// Atelier 5, d’autres intégrales par simulation. Référence mathématique : exercice Tc6v.
import references from "../../exercices/references.json" with { type: "json" };
import { jugerEstimateur, jugerEstimateurCouple } from "../jugement.js";
import { choix, formule } from "../types.js";

const { J, K, L } = references.tirages;

export default {
  id: "tirages",
  titre: "Choisir ses tirages",
  ouverture: { qui: "L’adjudante", texte: "Trois calculs à vérifier avant ce soir : une batterie, un terrain, et un intervalle de confiance auquel je ne crois pas." },
  situation: {
    texte: [
      "Pour estimer une intégrale, on cherche une variable aléatoire dont elle est l’espérance, puis on fait la moyenne de nombreux tirages. Plusieurs variables conviennent : à vous de choisir la loi des points à tirer.",
      "L’ordinateur fournit des nombres $U$ et $V$, indépendants et uniformes entre $0$ et $1$. Les valeurs approchées données dans les questions viennent d’une autre méthode de calcul : elles servent à contrôler vos résultats.",
    ],
    courant: "racine(1+t)*exp(-2t)",
    valeurs: { J, K, L },
  },
  etapes: [
    formule({
      id: "infini",
      titre: "Un intervalle infini",
      question: "Une radio est éteinte, mais sa batterie se vide encore : après $t$ heures, le courant vaut $\\sqrt{1+t}\\;e^{-2t}$ ampères. La charge perdue au total est $J=\\displaystyle\\int_0^{+\\infty}\\sqrt{1+t}\\;e^{-2t}\\,\\mathrm dt\\approx 0{,}605$ ampère-heure. Aucune loi uniforme ne couvre $[0,+\\infty[$. Construisez à partir de $U$ une variable aléatoire $W$ dont l’espérance est exactement $J$.",
      variable: "U",
      saisie: { lettres: ["U"] },
      membre: "W=",
      juger: (x) =>
        jugerEstimateur(x, {
          reference: "racine(1-ln(1-U)/2)/2",
          nom: "J",
          sinon: "au lieu de $0{,}605$. Quelle loi sur $[0,+\\infty[$ a une densité qui ressemble à $e^{-2t}$ ?",
          erreurs: [
            { formule: "racine(1-ln(1-U)/2)", message: "Vos points ont la bonne loi, mais sa densité est $2e^{-2t}$, et non $e^{-2t}$. Que devient l’espérance ?" },
            { formule: "2racine(1-ln(1-U)/2)", message: "Vos points ont la bonne loi, de densité $2e^{-2t}$. Mais le facteur $2$ est déjà dans cette densité : comment le compenser ?" },
            { formule: "(1-U)racine(1-ln(1-U)/2)", message: "Vous avez gardé $e^{-2t}$ dans la formule, alors que vos points ont déjà une densité proportionnelle à $e^{-2t}$. Ce facteur compte deux fois." },
            { formule: "(1-U)racine(1-ln(1-U)/2)/2", message: "Vous avez gardé $e^{-2t}$ dans la formule, alors que vos points ont déjà une densité proportionnelle à $e^{-2t}$. Ce facteur compte deux fois." },
            { formule: "racine(1-ln(1-U))", message: "Vos points suivent la loi exponentielle de paramètre $1$, de densité $e^{-t}$. Or c’est $e^{-2t}$ qui figure dans l’intégrale." },
            { formule: "racine(1-ln(1-U))/2", message: "Vos points suivent la loi exponentielle de paramètre $1$, de densité $e^{-t}$. Or c’est $e^{-2t}$ qui figure dans l’intégrale." },
            { formule: "racine(1-2ln(1-U))/2", message: "Vos points valent $2$ en moyenne. Quelle est l’espérance de la loi exponentielle de paramètre $2$ ?" },
            { formule: "racine(1+U)exp(-2U)", message: "Vos points restent entre $0$ et $1$ : vous estimez l’intégrale de $0$ à $1$. Il en manque une partie." },
            { formule: "racine(1+U)/2", message: "Vous avez pris $U$ comme point de calcul. Or les points doivent pouvoir dépasser $1$, et suivre une loi de densité proportionnelle à $e^{-2t}$." },
          ],
        }),
      correction: {
        formule: "racine(1-ln(1-U)/2)/2",
        python: `# n tirages d’un seul coup
U = rand(n)
T = -log(1 - U)/2
W = sqrt(1 + T)/2
M = mean(W)`,
        texte: "La loi exponentielle de paramètre $2$ a pour densité $2e^{-2t}$ sur $[0,+\\infty[$. On écrit donc $J=\\displaystyle\\int_0^{+\\infty}\\frac{\\sqrt{1+t}}{2}\\;2e^{-2t}\\,\\mathrm dt=\\mathrm E\\left(\\frac{\\sqrt{1+T}}2\\right)$, où $T$ suit cette loi. L’inversion donne $T=-\\frac12\\ln(1-U)$, d’où $W=\\frac12\\sqrt{1-\\frac12\\ln(1-U)}$. D’autres lois conviennent, à condition de diviser la fonction par leur densité.",
      },
    }),
    formule({
      id: "double",
      titre: "Deux variables",
      question: "On doit aplanir un terrain rectangulaire de $1$ hm sur $2$ hm. Au point $(x,y)$, avec $0\\le x\\le 1$ et $0\\le y\\le 2$, l’épaisseur de terre à enlever est $\\sqrt{1+x+y}$ décimètres. Le volume total, en milliers de mètres cubes, est $K=\\displaystyle\\int_0^1\\!\\!\\int_0^2\\sqrt{1+x+y}\\;\\mathrm dy\\,\\mathrm dx\\approx 3{,}13$. Construisez à partir de $U$ et $V$ une variable aléatoire $W$ dont l’espérance est exactement $K$.",
      variable: "UV",
      saisie: { lettres: ["U", "V"] },
      membre: "W=",
      juger: (x) =>
        jugerEstimateurCouple(x, {
          reference: "2racine(1+U+2V)",
          nom: "K",
          sinon: "au lieu de $3{,}13$. Placez d’abord un point au hasard dans le rectangle, puis calculez l’épaisseur de terre en ce point.",
          erreurs: [
            { formule: "racine(1+U+2V)", message: "Vos points sont bien placés. Mais la moyenne obtenue, $1{,}57$, est l’épaisseur moyenne de terre, pas le volume. Que manque-t-il ?" },
            { formule: "racine(1+U+2V)/2", message: "Vos points sont bien placés. Mais la densité $\\frac12$ est déjà dans l’espérance, car le point est uniforme sur le rectangle. Comment la compenser ?" },
            { formule: "3racine(1+U+2V)", message: "Vos points sont bien placés, mais le facteur ne va pas : avez-vous ajouté les côtés du rectangle ?" },
            { formule: "4racine(1+U+2V)", message: "Vos points sont bien placés, mais le facteur ne va pas. Quelle est l’aire du rectangle ?" },
            { formule: "racine(1+U+V)", message: "Vos points restent dans un carré de côté $1$. Le terrain est deux fois plus long." },
            { formule: "2racine(1+U+V)", message: "Le facteur est le bon, mais vos points restent dans un carré de côté $1$. Le terrain est deux fois plus long." },
            { formule: "2racine(1+3U)", message: "Vous utilisez le même tirage pour $x$ et pour $y$ : tous vos points sont sur la diagonale du terrain." },
            { formule: "racine(1+3U)", message: "Vous utilisez le même tirage pour $x$ et pour $y$ : tous vos points sont sur la diagonale du terrain." },
            { formule: "2racine(1+2U+2V)", message: "Vos points sortent du terrain : $x$ et $y$ vont tous les deux jusqu’à $2$." },
          ],
        }),
      correction: {
        formule: "2racine(1+U+2V)",
        python: `# n points au hasard dans le rectangle
U = rand(n)
V = rand(n)
W = 2*sqrt(1 + U + 2*V)
M = mean(W)`,
        texte: "Le point $(U,2V)$ est uniforme sur le rectangle $[0,1]\\times[0,2]$, d’aire $2$ : sa densité vaut $\\frac12$. D’après le théorème de transfert, $\\mathrm E\\left(\\sqrt{1+U+2V}\\right)=\\displaystyle\\int_0^1\\!\\!\\int_0^2\\sqrt{1+x+y}\\;\\frac12\\,\\mathrm dy\\,\\mathrm dx=\\frac K2$. On prend donc $W=2\\sqrt{1+U+2V}$. Le facteur est l’aire du domaine, comme il était la longueur de l’intervalle avec une seule variable. Avec dix variables, on ferait de même : dix tirages par point, et un volume pour facteur.",
      },
    }),
    choix({
      id: "variance",
      titre: "Un intervalle trompeur",
      question: "On contrôle la méthode sur une intégrale connue : $L=\\displaystyle\\int_0^1\\frac{\\mathrm dx}{x^{2/3}}=3$. La variable $W=\\dfrac1{U^{2/3}}$ a bien pour espérance $L$. Pour $n$ tirages, on construit l’intervalle de confiance à $95$ % de la façon habituelle, avec la moyenne et l’écart type observés. Sur un grand nombre de séries, il contient $L$ bien moins de $95$ fois sur $100$, même avec $10\\,000$ tirages. Pourquoi ?",
      propositions: [
        { texte: "$W$ a une espérance, mais sa variance est infinie : le théorème central limite ne s’applique pas." },
        { texte: "$W$ n’a pas d’espérance, comme une loi de Cauchy : ses moyennes ne convergent pas.", message: "Calculez $\\displaystyle\\int_0^1 u^{-2/3}\\,\\mathrm du$ : l’espérance existe. Les moyennes se rapprochent bien de $3$, lentement et avec des sauts." },
        { texte: "Il faut plus de tirages : avec $n$ assez grand, l’intervalle contiendra $L$ environ $95$ fois sur $100$.", message: "Dans le tableau, multiplier $n$ par $1000$ ne suffit pas, alors qu’une centaine de tirages convient pour le terrain. Il manque autre chose : quelle hypothèse justifie cet intervalle ?" },
        { texte: "$W$ n’est pas définie en $U=0$ : les tirages nuls faussent la moyenne.", message: "$U$ vaut exactement $0$ avec une probabilité nulle. Regardez plutôt les valeurs de $U$ proches de $0$ : elles sont rares, mais que donnent-elles pour $W$, et pour $W^2$ ?" },
      ],
      correction: {
        texte: "$\\mathrm E(W)=\\displaystyle\\int_0^1 u^{-2/3}\\,\\mathrm du=3$ : d’après la loi des grands nombres, les moyennes convergent vers $L$. Mais $\\mathrm E(W^2)=\\displaystyle\\int_0^1 u^{-4/3}\\,\\mathrm du=+\\infty$ : la variance est infinie, et le théorème central limite ne justifie plus l’intervalle. Tant qu’aucun tirage n’est très proche de $0$, la moyenne est trop petite et l’écart type observé aussi : l’intervalle est étroit et manque $L$. Avant d’annoncer une précision, il faut donc vérifier que $\\mathrm E(W^2)$ est finie.",
      },
    }),
  ],
  cloture: { qui: "Le sergent", texte: "Donc le programme tourne, la moyenne est bonne, et l’intervalle est faux quand même. Je vérifierai la variance avant de vous l’annoncer." },
  bilan: "Sur papier et sans regarder les corrections : écrivez $J$ et $K$ comme des espérances, en précisant chaque fois la densité utilisée. Puis comparez avec une grille de dix points par axe : combien de calculs demande-t-elle pour deux variables ? Pour dix variables ? Pourquoi la méthode de Monte-Carlo devient-elle alors intéressante ?",
};
