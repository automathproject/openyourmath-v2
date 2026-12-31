// Atelier 1, les premières lois. Référence mathématique : exercice Pr5u.
import references from "../../exercices/references.json" with { type: "json" };
import { jugerCauchy, jugerEcartProportion, jugerUniforme } from "../jugement.js";
import { choix, formule } from "../types.js";

const { bornes, p } = references.premieres;

export default {
  id: "premieres",
  titre: "Premières lois",
  ouverture: { qui: "La colonelle", texte: "La machine ne sait tirer qu’un nombre entre $0$ et $1$. Ce soir, il me faut des heures d’arrivée et des contrôles. Fabriquez-les." },
  situation: {
    texte: [
      "Vous programmez un simulateur d’entraînement pour un poste de contrôle routier : heure d’arrivée d’un convoi, choix des véhicules à contrôler, mesures aberrantes.",
      "L’ordinateur ne sait produire qu’une chose : un nombre $U$, uniforme entre $0$ et $1$. Tout le reste se fabrique à partir de lui. En Python, l’instruction `U = rand()` donne un tirage de $U$.",
    ],
    bornes,
    p,
    densite: "1/(π(1+x^2))",
  },
  etapes: [
    formule({
      id: "uniforme",
      titre: "Une heure d’arrivée",
      question: "Un convoi arrive à une heure uniforme entre 8\u00a0h\u00a015 et 8\u00a0h\u00a040. On note $X$ cette heure, en minutes après 8\u00a0h : $X$ est uniforme sur $[15,40]$. Écrivez une formule en $U$ qui a la même loi que $X$.",
      variable: "U",
      saisie: { lettres: ["U"] },
      membre: "X=",
      juger: (x) =>
        jugerUniforme(x, {
          bornes,
          erreurs: [
            { formule: "15+40U", message: "Vos heures vont de $15$ à $55$ : elles commencent bien, mais finissent trop tard. Quelle est la longueur de l’intervalle ?" },
            { formule: "40U", message: "Vos heures commencent à 8\u00a0h. Que vaut votre formule pour $U=0$ ?" },
            { formule: "25U", message: "La longueur de l’intervalle est la bonne, mais vos heures commencent à 8\u00a0h. Que doit valoir $X$ pour $U=0$ ?" },
            { formule: "40+15U", message: "Vos heures commencent à 8\u00a0h\u00a040. Que doit valoir $X$ pour $U=0$ ? Et pour $U=1$ ?" },
            { formule: "40+25U", message: "La longueur est la bonne, mais vos heures commencent à 8\u00a0h\u00a040. Que doit valoir $X$ pour $U=0$ ?" },
            { formule: "15+U", message: "Tous vos convois arrivent entre 8\u00a0h\u00a015 et 8\u00a0h\u00a016. Il faut étirer $U$ avant de le décaler." },
            { formule: "25(15+U)", message: "Vous décalez avant d’étirer : le décalage est multiplié lui aussi. Que vaut votre formule pour $U=0$ ?" },
            { formule: "U/25", message: "C’est la densité $1/25$ qui apparaît ici. Pour étirer $U$, faut-il diviser ou multiplier ?" },
          ],
        }),
      correction: {
        formule: "15+25U",
        python: `U = rand()
X = 15 + 25*U`,
        texte: "On étire $U$ sur la longueur $40-15=25$, puis on décale de $15$ : $X=15+25U$. Pour $x\\in[15,40]$, $\\mathrm{P}(15+25U\\le x)=\\mathrm{P}\\left(U\\le\\frac{x-15}{25}\\right)=\\frac{x-15}{25}$ : c’est la bonne fonction de répartition. En général, $a+(b-a)U$ est uniforme sur $[a,b]$.",
      },
    }),
    choix({
      id: "bernoulli",
      titre: "Un véhicule sur cinq",
      question: "Chaque véhicule doit être contrôlé avec la probabilité $0{,}2$. On tire $U$ pour chacun. L’équipe A contrôle si $U<0{,}2$, l’équipe B si $U>0{,}8$, l’équipe C si $0{,}4<U<0{,}6$. Quelles équipes simulent la bonne loi ?",
      propositions: [
        { texte: "Les trois : la probabilité que $U$ tombe dans un intervalle contenu dans $[0,1]$ est la longueur de cet intervalle." },
        { texte: "L’équipe A seulement : pour un événement de probabilité $p$, le test est toujours $U<p$.", message: "Le test $U<p$ convient, mais est-ce le seul ? Calculez la probabilité que $U$ dépasse $0{,}8$." },
        { texte: "Les équipes A et B : leur intervalle touche une extrémité de $[0,1]$, pas celui de l’équipe C.", message: "Calculez $\\mathrm{P}(0{,}4<U<0{,}6)$ avec la densité de $U$. La position de l’intervalle intervient-elle ?" },
        { texte: "Aucune : même avec $10\\,000$ véhicules, les proportions observées ne valent pas exactement $0{,}2$.", message: "Une proportion observée varie d’une simulation à l’autre : même un programme juste ne donne presque jamais $0{,}2$ exactement. Calculez la probabilité de chaque test." },
      ],
      correction: {
        python: `# True : véhicule contrôlé
controle = rand() < 0.2`,
        texte: "$\\mathrm{P}(U<0{,}2)=\\mathrm{P}(U>0{,}8)=\\mathrm{P}(0{,}4<U<0{,}6)=0{,}2$ : seule la longueur compte. Pour un même $U$, les équipes ne contrôlent pas les mêmes véhicules, mais chacune simule la loi de Bernoulli de paramètre $0{,}2$. Le plus simple est d’écrire $U<p$.",
      },
    }),
    formule({
      id: "proportion",
      titre: "Un écart acceptable",
      question: "Sur $n$ véhicules simulés, $K$ sont contrôlés : $K$ est la somme de $n$ variables de Bernoulli indépendantes, de paramètre $0{,}2$. La proportion $K/n$ n’est presque jamais égale à $0{,}2$. Pour savoir quel écart est normal, calculez l’écart type $\\sigma_n$ de $K/n$.",
      variable: "K",
      saisie: { lettres: ["n"] },
      membre: "\\sigma_n=",
      juger: (x) =>
        jugerEcartProportion(x, {
          attendue: "0,4/√n",
          erreurs: [
            { formule: "0,16/n", message: "C’est la variance de $K/n$. On cherche son écart type." },
            { formule: "0,16n", message: "C’est la variance de $K$, le nombre de contrôles. On cherche l’écart type de la proportion $K/n$." },
            { formule: "0,4√n", message: "C’est l’écart type de $K$, le nombre de contrôles. Que devient-il quand on divise $K$ par $n$ ?" },
            { formule: "0,4/n", message: "Votre écart type diminue trop vite. Diviser $K$ par $n$ divise sa variance par $n^2$ : que vaut la variance de $K$ ?" },
            { formule: "0,4", message: "C’est l’écart type pour un seul véhicule. Que devient-il pour la moyenne de $n$ véhicules ?" },
            { formule: "0,16/√n", message: "Vous avez oublié une racine carrée : $0{,}2\\times 0{,}8$ est une variance." },
            { formule: "0,16", message: "C’est la variance pour un seul véhicule. On cherche l’écart type de la proportion sur $n$ véhicules." },
            { formule: "racine(0,2/n)", message: "C’est presque cela. La variance d’une loi de Bernoulli n’est pas $p$ : il manque un facteur." },
            { formule: "0,2/√n", message: "L’écart type d’une loi de Bernoulli n’est pas $p$. Repartez de sa variance." },
          ],
        }),
      correction: {
        formule: "0,4/√n",
        python: `K = 0
for i in range(n):
    # un tirage par véhicule
    if rand() < 0.2:
        K = K + 1
proportion = K / n`,
        texte: "$K$ suit la loi binomiale $\\mathcal B(n\\,;0{,}2)$, de variance $n\\times 0{,}2\\times 0{,}8=0{,}16\\,n$. Donc $\\mathrm{Var}(K/n)=\\frac{0{,}16}{n}$ et $\\sigma_n=\\frac{0{,}4}{\\sqrt n}$. Pour $n=10\\,000$, $\\sigma_n=0{,}004$ : une proportion de $0{,}206$ n’a rien d’anormal, alors que $0{,}22$, à $5$ écarts types, signalerait une erreur de programme.",
      },
    }),
    formule({
      id: "aberrantes",
      titre: "Des mesures aberrantes",
      question: "Pour éprouver le programme, on veut des mesures parfois énormes, de loi de Cauchy. Rappel : si une fonction de répartition $F$ est continue et strictement croissante, la solution $x$ de $F(x)=U$ a pour fonction de répartition $F$. Calculez $F$ sur papier, puis écrivez la formule en $U$.",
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
  ],
  cloture: { qui: "Le sergent", texte: "Tout ça avec `rand()` ? Je garde la recette : étirer, décaler, comparer, inverser." },
  bilan: "Sur papier et sans regarder les corrections : écrivez comment simuler la loi uniforme sur $[a,b]$, la loi de Bernoulli de paramètre $p$ et la loi binomiale. Calculez ensuite la proportion des valeurs d’une loi de Cauchy qui sortent de $[-20,20]$, et comparez-la à celle de la page.",
};
