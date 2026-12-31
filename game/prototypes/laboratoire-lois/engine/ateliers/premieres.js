// Atelier 1, les premières lois. Référence mathématique : exercice Pr5u.
import references from "../../exercices/references.json" with { type: "json" };
import { jugerEcartProportion, jugerUniforme } from "../jugement.js";
import { choix, formule } from "../types.js";

const { bornes, p } = references.premieres;

export default {
  id: "premieres",
  titre: "Premières lois",
  ouverture: { qui: "La colonelle", texte: "La machine ne sait tirer qu’un nombre entre $0$ et $1$. Ce soir, il me faut des heures d’arrivée et des contrôles. Fabriquez-les." },
  situation: {
    texte: [
      "Vous programmez un simulateur d’entraînement pour un poste de contrôle routier : heure d’arrivée d’un convoi, choix des véhicules à contrôler.",
      "L’ordinateur ne sait produire qu’une chose : un nombre $U$, uniforme entre $0$ et $1$. Tout le reste se fabrique à partir de lui. En Python, l’instruction `U = rand()` donne un tirage de $U$.",
    ],
    bornes,
    p,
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
  ],
  cloture: { qui: "Le sergent", texte: "Tout ça avec `rand()` ? Je garde la recette : étirer, décaler, comparer." },
  bilan: "Sur papier et sans regarder les corrections : écrivez comment simuler la loi uniforme sur $[a,b]$, la loi de Bernoulli de paramètre $p$ et la loi binomiale. Calculez ensuite l’écart type de $K/n$ pour un paramètre $p$ quelconque. Que devient-il si $n$ est multiplié par $4$ ?",
};
