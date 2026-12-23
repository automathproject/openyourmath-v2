// Les désaccords : trois avis plausibles sur une même situation, un seul juste au
// plus. Chacun s’ouvre quand sa mission est finie. Aucun personnage n’a raison
// plus souvent qu’un autre : suivre une voix ne suffit jamais.
import { choix } from "./etapes.js";

const VOIX = ["Le sergent", "L’adjudante", "Le lieutenant"];
const AUCUN = "Aucun des trois";

// avis : [texte, erreur] par personnage. L’erreur manque à celui qui a raison ;
// si personne n’a raison, les trois en ont une et `aucun` est absent.
function debat({ id, mission, titre, situation, question = "Qui a raison ?", avis, aucun, explication }) {
  const lignes = [...VOIX.map((qui, k) => ({ texte: qui, erreur: avis[k][1] })), { texte: AUCUN, erreur: aucun }];
  const juste = lignes.findIndex((l) => !l.erreur);
  const propositions = [lignes[juste], ...lignes.filter((_, k) => k !== juste)];
  // Toujours les personnages dans le même ordre, et « aucun » à la fin.
  const ordre = lignes.map((l) => propositions.indexOf(l));
  return {
    ...choix({ id, points: 10, contexte: situation, question, propositions, explication }),
    tirer: () => ({ ordre }),
    mission,
    titre,
    avis: VOIX.map((qui, k) => ({ qui, texte: avis[k][0] })),
  };
}

export default [
  debat({
    id: "debat-silence",
    mission: "balises",
    titre: "La balise silencieuse",
    situation: "La balise A émet après une attente exponentielle de moyenne $10$ minutes. Elle est en service depuis $20$ minutes et n’a encore rien émis. On ne doute pas de sa loi. Combien de temps faut-il encore attendre, en moyenne ?",
    avis: [
      ["Vingt minutes, pour une moyenne de dix ? Elle est très en retard. Elle va émettre d’une seconde à l’autre.", "Rien ne pousse la balise à rattraper un retard. Calculez $\\mathrm{P}(X>20+t)$ sachant $X>20$."],
      ["Une balise muette depuis si longtemps est une balise lente. Comptez bien plus de dix minutes.", "Ce serait raisonnable si l’on doutait de la moyenne. Mais ici, la loi est connue : calculez $\\mathrm{P}(X>20+t)$ sachant $X>20$."],
      ["Encore dix minutes en moyenne, comme si elle venait de démarrer."],
    ],
    aucun: "L’un des trois avis est juste. Comparez $\\mathrm{P}(X>20+t)$ sachant $X>20$ avec $\\mathrm{P}(X>t)$.",
    explication: "Pour une attente exponentielle de moyenne $10$, $\\mathrm{P}(X>x)=e^{-x/10}$. Dépasser $20+t$, c’est aussi dépasser $20$, donc $\\mathrm{P}(X>20+t\\mid X>20)=\\dfrac{\\mathrm{P}(X>20+t)}{\\mathrm{P}(X>20)}=\\dfrac{e^{-(20+t)/10}}{e^{-20/10}}=e^{-t/10}$ : l’attente restante suit la même loi que l’attente de départ, de moyenne $10$ minutes. La loi exponentielle est sans mémoire.",
  }),
  debat({
    id: "debat-arret",
    mission: "barrage",
    titre: "Arrêté au barrage",
    situation: "La voie est libre quatre fois sur dix ; sinon, l’attente est exponentielle, de moyenne $10$ minutes. La radio annonce que le convoi vient d’arriver au barrage et qu’il est arrêté. Quelle est maintenant son attente moyenne ?",
    avis: [
      ["On l’a calculée : l’attente moyenne au barrage est de six minutes.", "Six minutes est la moyenne sur tous les passages, voie libre comprise. Que vient d’apprendre la radio ?"],
      ["S’il est arrêté, c’est que la voie est fermée. Dix minutes."],
      ["Il faut conditionner par un événement de probabilité $0{,}6$. On divise donc par $0{,}6$ : dix divisé par $0{,}6$, presque dix-sept minutes.", "L’idée de conditionner est bonne, mais quelle moyenne faut-il diviser par $0{,}6$ ? Dix minutes est déjà une moyenne sachant la voie fermée."],
    ],
    aucun: "L’un des trois avis est juste. Que devient la loi de l’attente quand on sait que la voie est fermée ?",
    explication: "Sachant la voie fermée, l’attente est exponentielle de moyenne $10$ minutes. On peut le vérifier : $T$ est nulle quand la voie est libre, donc $\\mathrm{E}(T)=\\mathrm{E}(T\\mid T>0)\\times\\mathrm{P}(T>0)$, d’où $\\mathrm{E}(T\\mid T>0)=\\dfrac{6}{0{,}6}=10$. Une information change la loi, donc la moyenne.",
  }),
  debat({
    id: "debat-variance",
    mission: "cible",
    titre: "La somme des coordonnées",
    situation: "La cible est uniforme dans le demi-disque. Ses coordonnées $X$ et $Y$ ont une covariance nulle, mais elles sont dépendantes. A-t-on $\\mathrm{V}(X+Y)=\\mathrm{V}(X)+\\mathrm{V}(Y)$ ?",
    avis: [
      ["Oui. La covariance est nulle, cela suffit."],
      ["Non. Les deux coordonnées sont dépendantes, et cette formule demande l’indépendance.", "L’indépendance suffit pour cette formule. Est-elle nécessaire ? Développez $\\mathrm{V}(X+Y)$."],
      ["Oui. Une covariance nulle signifie que $X$ et $Y$ sont indépendantes, donc les variances s’ajoutent.", "La formule est juste, mais pas la raison. La mission vient de montrer que ces deux coordonnées sont dépendantes."],
    ],
    aucun: "L’un des trois avis est juste, raison comprise. Développez $\\mathrm{V}(X+Y)$.",
    explication: "$\\mathrm{V}(X+Y)$ est l’espérance du carré de $(X-\\mathrm{E}(X))+(Y-\\mathrm{E}(Y))$. En développant, $\\mathrm{V}(X+Y)=\\mathrm{V}(X)+\\mathrm{V}(Y)+2\\,\\mathrm{Cov}(X,Y)$ : une covariance nulle suffit, même si les variables sont dépendantes. L’indépendance est une condition plus forte. Elle serait nécessaire pour multiplier les densités, pas pour ajouter les variances.",
  }),
  debat({
    id: "debat-pluie",
    mission: "depart",
    titre: "La pluie sur les deux étapes",
    situation: "Les deux étapes de route durent $T_1$ et $T_2$, d’écarts types $3$ et $4$ minutes. Cette nuit, il pleut par endroits : quand la pluie ralentit la première étape, elle ralentit en général aussi la seconde. Les écarts types de $T_1$ et de $T_2$ n’ont pas changé. Que devient celui de la durée totale ?",
    avis: [
      ["Il reste de $5$ minutes : les variances s’ajoutent, $9+16=25$.", "Les variances s’ajoutent quand la covariance est nulle. Est-ce le cas si les deux étapes ralentissent ensemble ?"],
      ["Il dépasse $5$ minutes, sans jamais dépasser $7$."],
      ["Il passe sous $5$ minutes : les deux étapes varient ensemble, donc leurs écarts se compensent.", "Des écarts se compensent quand l’un est positif et l’autre négatif. Ici, vont-ils dans le même sens ?"],
    ],
    aucun: "L’un des trois avis est juste. Écrivez $\\mathrm{V}(T_1+T_2)$ avec la covariance, puis cherchez son signe.",
    explication: "$\\mathrm{V}(T_1+T_2)=9+16+2\\,\\mathrm{Cov}(T_1,T_2)$, et la covariance est positive, car les deux étapes ralentissent en général ensemble. D’après l’inégalité de Cauchy-Schwarz, elle ne dépasse pas le produit des écarts types, $3\\times 4=12$. La variance est donc d’au plus $25+24=49$, et l’écart type d’au plus $7$ minutes. La durée annoncée de $78{,}2$ minutes ne tient plus ses $5$ %.",
  }),
  debat({
    id: "debat-borne",
    mission: "pont",
    titre: "Seize pour cent",
    situation: "Le temps presse : on n’a pris que $100$ mesures au pont. Elles sont indépendantes, sans biais, d’écart type $2$ m. On ne sait rien d’autre du bruit. L’inégalité de Tchebychev donne $\\dfrac{\\sigma^2}{n\\,\\varepsilon^2}=0{,}16$ pour une erreur d’au moins $0{,}5$ m. Que peut-on en conclure ?",
    avis: [
      ["Nous avons $16$ % de risque de nous tromper.", "Tchebychev donne une inégalité. Le risque est-il égal à sa borne ?"],
      ["Le risque est d’au moins $16$ %. Il faut reprendre des mesures.", "Relisez le sens de l’inégalité : la borne est-elle au-dessus ou au-dessous du risque ?"],
      ["Tchebychev est toujours très pessimiste. Le vrai risque est forcément sous $5$ %.", "C’est vrai pour un bruit normal. Mais on ne sait rien de la loi du bruit : pensez à de très rares erreurs énormes."],
    ],
    explication: "On sait seulement que le risque est d’au plus $16$ %. Avec un bruit normal, $0{,}5$ m représente $2{,}5$ écarts types de $M_n$ : le risque vaut $1{,}2$ %. Mais imaginons un bruit presque toujours nul, avec des pics de $50$ m, dans un sens ou dans l’autre, une fois sur $625$ : sa variance est $\\dfrac{50^2}{625}=4$. Un seul pic décale la moyenne de $100$ mesures de $0{,}5$ m, et la probabilité d’en avoir au moins un approche $15$ %. Sans autre information, aucun des trois ne peut conclure.",
  }),
  debat({
    id: "debat-mediane",
    mission: "menteur",
    titre: "Retrouver l’émetteur",
    situation: "Un autre émetteur balaie la route de la même façon, vers l’est, mais à une distance $d$ inconnue. Son impact est $X=d\\tan\\Theta$, avec $\\Theta$ uniforme sur $\\left]0,\\frac{\\pi}{2}\\right[$. On dispose d’autant d’éclairs qu’on veut. Comment estimer $d$ ?",
    avis: [
      ["Faisons mille séries de cent éclairs, et prenons la moyenne des mille moyennes. Cette fois, elle se stabilisera.", "La moyenne de mille moyennes de cent éclairs est la moyenne de cent mille éclairs. Qu’avons-nous vu quand le nombre d’éclairs augmente ?"],
      ["C’est impossible. L’espérance est infinie, donc aucun calcul sur ces impacts ne converge.", "La moyenne ne converge pas. Mais une proportion d’éclairs, elle, a une espérance finie."],
      ["Prenons la distance que la moitié des éclairs ne dépasse pas. Elle se rapproche de $d$."],
    ],
    aucun: "L’un des trois avis est juste. Calculez $\\mathrm{P}(X\\le d)$.",
    explication: "$X\\le d$ équivaut à $\\tan\\Theta\\le 1$, soit $\\Theta\\le\\frac{\\pi}{4}$. L’angle est uniforme sur $\\left]0,\\frac{\\pi}{2}\\right[$, donc $\\mathrm{P}(X\\le d)=\\dfrac12$ : $d$ est la médiane de $X$. D’après la loi des grands nombres, la proportion d’éclairs avant une distance fixée tend vers sa probabilité : moins de $\\frac12$ avant $d$, plus de $\\frac12$ après. La médiane observée se rapproche donc de $d$. Une espérance infinie n’interdit pas d’estimer : elle interdit d’utiliser la moyenne.",
  }),
  debat({
    id: "debat-cloche",
    mission: "appareil",
    titre: "Dix mille attentes",
    situation: "On a relevé $10\\,000$ attentes au barrage de la mission 2, indépendantes. Quatre sur dix environ sont nulles, les autres suivent une loi exponentielle. On trace leur histogramme, puis celui des moyennes de paquets de $100$ attentes. Qu’en dit chacun ?",
    avis: [
      ["Avec $10\\,000$ valeurs, le théorème central limite s’applique : l’histogramme des attentes aura une forme de cloche.", "Relever plus d’attentes ne change pas leur loi. De quelle variable le théorème central limite parle-t-il ?"],
      ["Pour que les moyennes soient en cloche, il faudrait que les attentes le soient déjà. Aucun des deux histogrammes ne le sera.", "Des attentes de loi normale donneraient des moyennes exactement normales. Mais le théorème central limite demande-t-il cela ?"],
      ["Le théorème demande une densité. Avec ces attentes nulles, il ne s’applique pas : aucune cloche, même pour les moyennes.", "Relisez les hypothèses du théorème : indépendance, même loi, variance finie. Une densité y figure-t-elle ?"],
    ],
    explication: "L’histogramme des attentes garde la forme de leur loi : un pic en $0$, puis une décroissance. Celui des moyennes de $100$ attentes est proche d’une cloche centrée en $6$ minutes, car les attentes sont indépendantes, de même loi et de variance finie. Le théorème parle des moyennes, pas des données, et ne demande ni densité ni loi normale.",
  }),
  debat({
    id: "debat-volume",
    mission: "croissant",
    titre: "Du terrain au nuage",
    situation: "Au-dessus du terrain flotte un nuage de fumée. On veut estimer la part $p$ d’un cube de $1$ km de côté qu’il occupe, avec des points uniformes dans le cube. On sait encore que $p\\le 0{,}1$. On veut la même garantie : une erreur de moins de $0{,}01$, avec un risque d’au plus $5$ %. Combien de points faut-il ?",
    avis: [
      ["Toujours $18\\,000$. Rien ne change."],
      ["Beaucoup plus. Un cube a bien plus de place qu’un carré : il faut assez de points pour le remplir.", "On ne cherche pas à remplir le cube, mais à estimer une proportion. De quoi dépend la variance de $M_n$ ?"],
      ["$27\\,000$. Chaque point demande trois coordonnées au lieu de deux, donc une fois et demie plus de tirages.", "Il faut en effet plus de nombres au hasard par point. Mais la question porte sur le nombre de points : de quoi dépend la variance de $M_n$ ?"],
    ],
    aucun: "L’un des trois avis est juste. Reprenez l’inégalité de Tchebychev : où intervient le nombre de coordonnées ?",
    explication: "Chaque point donne toujours $0$ ou $1$, avec $p(1-p)\\le 0{,}09$ : la borne $\\dfrac{0{,}09}{n\\times 0{,}01^2}$ est la même. $18\\,000$ points suffisent, en dimension $2$, $3$ ou $10$. C’est la grande force de la méthode de Monte Carlo : sa précision ne dépend pas de la dimension.",
  }),
];
