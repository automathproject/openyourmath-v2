// Atelier 3, le théorème central limite. Référence mathématique : exercice Mc2n.
import { jugerBorne, jugerStandardisation } from "../jugement.js";
import { choix, formule } from "../types.js";

const Z = "2√n(M-0,5)";

export default {
  id: "moyenne",
  titre: "Moyennes d’attentes",
  ouverture: { qui: "La colonelle", texte: "Une relève m’annonce une moyenne, la suivante m’en annonce une autre. Dites-moi ce que vaut ce chiffre avant que je m’en serve." },
  situation: {
    texte: [
      "Au poste de contrôle, une relève note $n$ attentes $T_1,\\dots,T_n$, en minutes. Ce sont des variables aléatoires indépendantes, de même loi exponentielle de paramètre $\\lambda=2$. Le nombre $n$, lui, est fixé.",
      "Leur moyenne $M=\\dfrac{T_1+\\dots+T_n}{n}$ est donc elle aussi une variable aléatoire : une autre relève, avec $n$ nouvelles attentes, obtient une autre valeur. Le théorème central limite décrit la loi de $M$ quand $n$ est grand. Reste à savoir ce qu’il vaut quand $n$ est petit.",
    ],
  },
  etapes: [
    formule({
      id: "standardiser",
      titre: "Centrer et réduire",
      question: "À partir de la variable aléatoire $M$, construisez la variable centrée réduite $Z$ : son espérance vaut $0$ et son écart type $1$, quel que soit $n$. Écrivez $Z$ en fonction de $M$ et de $n$. D’après le théorème central limite, sa loi s’approche de $\\mathcal N(0,1)$ quand $n$ grandit.",
      variable: "Mn",
      saisie: { lettres: ["M", "n"] },
      membre: "Z=",
      juger: (x) =>
        jugerStandardisation(x, [
          { formule: "(M-0,5)/0,5", message: "La dispersion diminue quand $n$ grandit : vous avez divisé par l’écart type d’une seule attente. Quel est celui de la moyenne $M$ ?" },
          { formule: "M-0,5", message: "$M$ est bien centrée, mais pas réduite : la dispersion diminue quand $n$ grandit. Divisez par l’écart type de $M$." },
          { formule: "√n(M-0,5)", message: "La dispersion ne dépend plus de $n$ : c’est le bon signe. Mais l’écart type vaut $0{,}5$ au lieu de $1$. Où est passé celui d’une attente ?" },
          { formule: "(M-0,5)/(0,25/√n)", message: "L’écart type vaut $2$ au lieu de $1$. Avez-vous divisé par la variance d’une attente, ou par son écart type ?" },
          { formule: "(M-0,5)/(0,5/n)", message: "La dispersion augmente avec $n$. C’est la variance de $M$ qui est divisée par $n$ : que devient son écart type ?" },
          { formule: "(M-0,5)/(0,25/n)", message: "La dispersion augmente avec $n$ : vous avez divisé par la variance de $M$. Il faut diviser par son écart type." },
          { formule: "M/(0,5/√n)", message: "La dispersion est bonne, mais l’histogramme part vers la droite quand $n$ grandit : la variable n’est pas centrée." },
          { formule: "√n(M-2)/0,5", message: "Vous avez centré sur $2$, qui est le paramètre de la loi. Quelle est l’espérance d’une attente ?" },
          { formule: "(M-0,5n)/(0,5√n)", message: "C’est la formule pour la somme des $n$ attentes. Ici, $M$ est leur moyenne : comment passe-t-on de l’une à l’autre ?" },
          { formule: "(n*M-0,5)/(0,5√n)", message: "Vous avez formé la somme $nM$, mais retranché l’espérance d’une seule attente. Quelle est celle de la somme ?" },
        ]),
      correction: {
        formule: Z,
        texte: "Une attente a pour espérance $\\frac12$ et pour écart type $\\sigma=\\frac12$. Donc $M$ a pour espérance $0{,}5$ et pour écart type $\\frac{0{,}5}{\\sqrt n}$. Les attentes sont indépendantes, de même loi et de variance finie : d’après le théorème central limite, $Z=\\dfrac{M-0{,}5}{0{,}5/\\sqrt n}=2\\sqrt n\\,(M-0{,}5)$ converge en loi vers $\\mathcal N(0,1)$. C’est la variable $\\dfrac{S_n-n\\mu}{\\sigma\\sqrt n}$ du cours, avec $S_n=nM$.",
      },
    }),
    formule({
      id: "borne",
      titre: "Ce que la loi normale ignore",
      question: "On garde $Z=2\\sqrt n\\,(M-0{,}5)$. Pour $n$ petit, l’histogramme s’arrête net à gauche. Écrivez la plus grande borne $b(n)$ telle que $Z>b(n)$ soit toujours vrai.",
      variable: "n",
      saisie: { lettres: ["n"] },
      membre: "b(n)=",
      juger: (x) =>
        jugerBorne(x, [
          { formule: "√n", message: "Pour $n=1$, $Z$ prend souvent des valeurs plus petites que votre borne. Vérifiez le signe." },
          { formule: "-2√n", message: "$Z$ ne descend jamais aussi bas. Dans $2\\sqrt n\\,(M-0{,}5)$, que reste-t-il exactement quand $M$ s’approche de $0$ ?" },
          { formule: "-√n/2", message: "$Z$ passe sous votre borne. Dans $2\\sqrt n\\,(M-0{,}5)$, que reste-t-il exactement quand $M$ s’approche de $0$ ?" },
          { formule: "-n", message: "Votre borne convient pour $n=1$, mais elle est trop basse ensuite. D’où viendrait un facteur $n$ ?" },
          { formule: "-1", message: "C’est juste pour $n=1$ seulement. Regardez où l’histogramme commence quand $n$ grandit." },
          { formule: "0", message: "C’est $M$ qui reste au-dessus de $0$. Que devient cette condition pour $Z$ ?" },
          { formule: "-0,5", message: "C’est $M-0{,}5$ qui reste au-dessus de $-0{,}5$. Il manque un facteur pour obtenir $Z$." },
        ]),
      correction: {
        formule: "-√n",
        texte: "Une moyenne d’attentes vérifie $M>0$, donc $Z>2\\sqrt n\\,(0-0{,}5)=-\\sqrt n$. $M$ peut être aussi proche de $0$ qu’on veut : aucune borne plus grande ne convient. La loi $\\mathcal N(0,1)$ place pourtant $15{,}9$ % de sa masse sous cette borne pour $n=1$, et encore $0{,}08$ % pour $n=10$. Le plus grand écart entre la fonction de répartition de $Z$ et $\\Phi$ passe de $0{,}159$ pour $n=1$ à $0{,}024$ pour $n=30$ : le théorème est vrai à la limite, et l’approximation s’améliore peu à peu.",
      },
    }),
    choix({
      id: "cauchy",
      titre: "Une loi qui résiste",
      question: "On remplace les attentes par des tirages indépendants de la loi de Cauchy, de densité $f(x)=\\dfrac{1}{\\pi(1+x^2)}$. Comparez les moyennes $M$ des deux lois quand $n$ grandit. Que dit le théorème central limite pour la loi de Cauchy ?",
      propositions: [
        { texte: "Rien : $\\displaystyle\\int |x|f(x)\\,\\mathrm{d}x$ diverge, donc cette loi n’a pas d’espérance." },
        { texte: "Il s’applique, car l’espérance vaut $0$ par symétrie : il faut seulement prendre $n$ plus grand.", message: "Entre $n=1$ et $n=1\\,000$, les moyennes ne se resserrent pas du tout. Pour parler d’espérance, il faut d’abord que $\\displaystyle\\int |x|f(x)\\,\\mathrm{d}x$ converge : est-ce le cas ?" },
        { texte: "Rien : la densité de départ ressemble trop peu à celle d’une loi normale.", message: "Celle de la loi exponentielle lui ressemble encore moins, et le théorème s’y applique. Il ne demande rien sur la forme de la densité : relisez ses hypothèses." },
        { texte: "Rien : les tirages ne sont pas indépendants, car une valeur énorme influence les suivantes.", message: "Les tirages sont indépendants : une valeur énorme pèse sur la moyenne, pas sur les tirages suivants. Quelle autre hypothèse du théorème faut-il vérifier ?" },
      ],
      correction: {
        texte: "Pour $A>0$, $\\displaystyle\\int_0^A xf(x)\\,\\mathrm{d}x=\\frac{\\ln(1+A^2)}{2\\pi}$ tend vers $+\\infty$ : la loi de Cauchy n’a ni espérance ni variance, et le théorème ne dit rien. On peut aller plus loin. Sa fonction caractéristique est $e^{-|t|}$, donc celle de $M$ est $\\left(e^{-|t|/n}\\right)^n=e^{-|t|}$ : $M$ suit la même loi de Cauchy pour tout $n$. Prendre plus de tirages n’apporte aucune précision.",
      },
    }),
  ],
  cloture: { qui: "L’adjudante", texte: "Un théorème s’applique quand ses hypothèses sont vraies. Vérifiez-les avant de citer son nom." },
  bilan: "Sur papier et sans regarder les corrections : énoncez le théorème central limite avec ses hypothèses, puis montrez que $Z=2\\sqrt n\\,(M-0{,}5)$ est centrée et réduite pour tout $n$. Expliquez pourquoi cela ne suffit pas pour que $Z$ suive la loi $\\mathcal N(0,1)$.",
};
