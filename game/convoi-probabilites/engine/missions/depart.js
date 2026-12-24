// Mission 5, l’heure de départ : convolution, fonction caractéristique et somme
// de lois normales. Référence mathématique : exercice Lx7s.
import { number, probability, random } from "../../../commun/engine/index.js";
import { choix, nombre } from "../etapes.js";

export const parametres = {
  attente: 10,
  seuil: 20,
  etapes: [[40, 3], [30, 4]],
  quantile: 1.645,
};
const { attente, seuil, etapes, quantile } = parametres;
export const depasse = (t) => (1 + t / attente) * Math.exp(-t / attente);
const moyenne = etapes[0][0] + etapes[1][0];
const ecart = Math.hypot(etapes[0][1], etapes[1][1]);
const annonce = moyenne + quantile * ecart;

// Fonction de répartition de la loi normale centrée réduite (Abramowitz et
// Stegun, 26.2.17), à 1e-7 près.
export function phi(z) {
  if (z < 0) return 1 - phi(-z);
  const t = 1 / (1 + 0.2316419 * z);
  const p = t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return 1 - (Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI)) * p;
}

export function simuler(graine, n = 1000) {
  const r = random(graine);
  const normale = ([m, s]) => m + s * Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  return {
    annonce,
    durees: Array.from({ length: n }, () => Math.round(100 * (normale(etapes[0]) + normale(etapes[1]))) / 100),
  };
}

export default {
  id: "depart",
  numero: 5,
  titre: "L’heure de départ",
  resume: "Deux barrages, deux étapes de route. Quelle durée annoncer au poste isolé ?",
  situation:
    "Le poste isolé attend le convoi à une heure précise. Il faut additionner les attentes aux barrages, puis les durées de route, et annoncer une durée que le convoi tiendra presque toujours.",
  modele: [
    "Aux deux barrages, les attentes $X$ et $Y$ sont indépendantes et exponentielles, de moyenne $10$ minutes chacune. On note $\\lambda=\\frac{1}{10}$ et $S=X+Y$.",
    "Les deux étapes de route durent $T_1$ et $T_2$ minutes, indépendantes et de loi normale. $T_1$ a pour espérance $40$ et pour écart type $3$. $T_2$ a pour espérance $30$ et pour écart type $4$.",
  ],
  repliques: {
    ouverture: {
      qui: "La colonelle",
      texte: "Le poste ouvre sa porte à l’heure dite, pas avant, pas après. Donnez-moi une durée que je puisse promettre.",
    },
    "depart-densite": {
      qui: "Le sergent",
      texte: "Deux exponentielles, ça fait une exponentielle deux fois plus longue.",
    },
    "depart-loi": {
      qui: "Le sergent",
      texte: "Trois et quatre, sept. L’écart type, c’est sept minutes.",
    },
    "depart-annonce": {
      qui: "L’adjudante",
      texte: "Prenez la plus grande valeur de la table, 1,960. On ne sera jamais trop prudents.",
    },
  },
  piece: "Les variances s’ajoutent si les étapes sont indépendantes ; la fonction caractéristique donne toute la loi.",
  trace: "un horaire mal annoncé",
  bilans: [
    { seuil: 50, texte: "Heure transmise au poste. Ils peuvent compter dessus." },
    { seuil: 30, texte: "Heure transmise. Reprenez la somme de deux variables indépendantes : ce qui s’ajoute, et ce qui ne s’ajoute pas." },
    { seuil: 0, texte: "J’ai transmis la durée corrigée. Refaites la convolution pas à pas, puis la somme des deux lois normales." },
  ],
  simuler,
  etapes: [
    choix({
      id: "depart-bornes",
      points: 10,
      contexte: "On note $f$ la densité commune de $X$ et de $Y$. La densité de $S$ en $t$ est $\\displaystyle\\int f(x)\\,f(t-x)\\,dx$.",
      question: "Pour $t>0$, sur quel intervalle faut-il intégrer ?",
      propositions: [
        { texte: "De $0$ à $t$." },
        {
          texte: "De $0$ à $+\\infty$.",
          erreur: "Une attente ne peut pas être négative. Que vaut $f(t-x)$ quand $x$ dépasse $t$ ?",
        },
        {
          texte: "De $t$ à $+\\infty$.",
          erreur: "Si la première attente dépasse $t$, l’attente totale peut-elle valoir $t$ ?",
        },
        {
          texte: "De $-t$ à $t$.",
          erreur: "Une attente ne peut pas être négative. Que vaut $f(x)$ quand $x<0$ ?",
        },
      ],
      explication: "Une attente n’est jamais négative, donc $f$ est nulle sur les négatifs. $f(x)$ est nulle si $x<0$, et $f(t-x)$ est nulle si $t-x<0$, c’est-à-dire si $x>t$. Le produit n’est donc non nul que pour $0\\le x\\le t$ : la première attente prend une partie du total, la seconde le reste.",
    }),
    choix({
      id: "depart-densite",
      points: 10,
      question: "Quelle est la densité de $S$ pour $t\\ge 0$ ?",
      propositions: [
        { texte: "$\\lambda^2\\,t\\,e^{-\\lambda t}$" },
        {
          texte: "$\\lambda^2\\,e^{-\\lambda t}$",
          erreur: "Vous avez multiplié les deux densités, mais il reste à intégrer par rapport à $x$. L’intégrale de votre fonction sur $[0,+\\infty[$ vaut $\\lambda$, pas $1$.",
        },
        {
          texte: "$2\\lambda\\,e^{-2\\lambda t}$",
          erreur: "C’est la densité de la plus petite des deux attentes, vue avec les balises. Ici, on les additionne.",
        },
        {
          texte: "$\\dfrac{\\lambda}{2}\\,e^{-\\lambda t/2}$",
          erreur: "C’est une exponentielle de moyenne $20$ : la bonne moyenne, mais pas la bonne loi. Elle rend les totaux proches de $0$ les plus probables, alors qu’il faudrait deux attentes très courtes à la fois.",
        },
      ],
      explication: "On intègre entre les bornes trouvées, avec $f(x)=\\lambda e^{-\\lambda x}$. Les exponentielles se regroupent : $e^{-\\lambda x}\\,e^{-\\lambda(t-x)}=e^{-\\lambda t}$ ne dépend plus de $x$. Donc $\\displaystyle\\int_0^t\\lambda e^{-\\lambda x}\\,\\lambda e^{-\\lambda(t-x)}\\,dx=\\lambda^2e^{-\\lambda t}\\int_0^t dx=\\lambda^2\\,t\\,e^{-\\lambda t}$. La somme de deux exponentielles n’est pas une exponentielle.",
    }),
    nombre({
      id: "depart-retard",
      points: 10,
      question: "Quelle est la probabilité que les deux barrages fassent perdre plus de $20$ minutes au total ? Répondez au centième, ou par un calcul.",
      champ: probability(0.005),
      attendu: depasse(seuil),
      pieges: [
        {
          valeur: Math.exp(-4),
          erreur: "C’est la probabilité que chacune des deux attentes dépasse $20$ minutes. Leur somme peut dépasser $20$ sans cela.",
        },
        {
          valeur: Math.exp(-1),
          erreur: "Vous avez remplacé $S$ par une exponentielle de moyenne $20$. Utilisez la densité trouvée à l’étape précédente.",
        },
        {
          valeur: 1 - depasse(seuil),
          erreur: "C’est la probabilité de perdre au plus $20$ minutes : l’événement contraire.",
        },
        {
          valeur: Math.exp(-2),
          erreur: "C’est la probabilité qu’un seul barrage fasse attendre plus de $20$ minutes. Si vous avez intégré par parties, il manque un terme.",
        },
        {
          valeur: 2 * Math.exp(-2),
          erreur: "Il manque un terme dans l’intégration par parties : une primitive de $\\lambda^2t\\,e^{-\\lambda t}$ a deux morceaux.",
        },
        {
          valeur: 0.5,
          erreur: "$20$ minutes est bien la moyenne de $S$, mais pas sa médiane : cette loi n’est pas symétrique.",
        },
      ],
      indice: "Calculez $\\displaystyle\\int_{20}^{+\\infty}\\lambda^2t\\,e^{-\\lambda t}\\,dt$ par parties, avec $\\lambda=\\frac{1}{10}$.",
      explication: "$\\mathrm{P}(S>t)=\\displaystyle\\int_t^{+\\infty}\\lambda u\\times\\lambda e^{-\\lambda u}\\,du$. On intègre par parties, en dérivant $\\lambda u$ : $\\left[-\\lambda u\\,e^{-\\lambda u}\\right]_t^{+\\infty}+\\displaystyle\\int_t^{+\\infty}\\lambda e^{-\\lambda u}\\,du=\\lambda t\\,e^{-\\lambda t}+e^{-\\lambda t}$. Pour $t=20$, $\\lambda t=2$ : on obtient $3e^{-2}\\approx 0{,}41$. Le total dépasse sa moyenne, $10+10=20$ minutes, moins d’une fois sur deux : de longues attentes, plus rares, compensent.",
    }),
    choix({
      id: "depart-caracteristique",
      points: 10,
      contexte: "Passons à la route, hors barrages. On note $\\varphi_1$ et $\\varphi_2$ les fonctions caractéristiques de $T_1$ et de $T_2$.",
      question: "Quelle est la fonction caractéristique de $T_1+T_2$ ?",
      propositions: [
        { texte: "$\\varphi_1(t)\\,\\varphi_2(t)$, car $T_1$ et $T_2$ sont indépendantes." },
        {
          texte: "$\\varphi_1(t)\\,\\varphi_2(t)$, car $T_1$ et $T_2$ sont de loi normale.",
          erreur: "La formule est juste, mais pas la raison. Pour quelle raison l’espérance de $e^{itT_1}e^{itT_2}$ est-elle le produit des espérances ?",
        },
        {
          texte: "$\\varphi_1(t)+\\varphi_2(t)$, car l’espérance est linéaire.",
          erreur: "Votre formule vaut $2$ en $t=0$, alors qu’une fonction caractéristique y vaut toujours $1$.",
        },
        {
          texte: "$\\varphi_1\\!\\left(\\frac t2\\right)\\varphi_2\\!\\left(\\frac t2\\right)$, car il y a deux étapes.",
          erreur: "C’est la fonction caractéristique de la moyenne des deux durées. On cherche celle de leur somme.",
        },
      ],
      explication: "Par définition, la fonction caractéristique de $T_1+T_2$ est $\\mathrm{E}\\left(e^{it(T_1+T_2)}\\right)=\\mathrm{E}\\left(e^{itT_1}e^{itT_2}\\right)$. $T_1$ et $T_2$ sont indépendantes, donc $e^{itT_1}$ et $e^{itT_2}$ aussi. L’espérance du produit est alors le produit des espérances : $\\varphi_1(t)\\,\\varphi_2(t)$. Aucune autre propriété des deux lois n’intervient.",
    }),
    choix({
      id: "depart-loi",
      points: 10,
      contexte: "Une variable normale d’espérance $m$ et d’écart type $\\sigma$ a pour fonction caractéristique $t\\mapsto e^{imt-\\sigma^2t^2/2}$.",
      question: "Quelle est la loi de la durée de route $T_1+T_2$ ?",
      propositions: [
        { texte: "Normale, d’espérance $70$ et d’écart type $5$." },
        {
          texte: "Normale, d’espérance $70$ et d’écart type $7$.",
          erreur: "Vous avez additionné les écarts types, comme le sergent. Dans le produit des fonctions caractéristiques, que deviennent les termes en $t^2$ ?",
        },
        {
          texte: "Normale, d’espérance $70$ et d’écart type $25$.",
          erreur: "$25$ est la variance de la somme, en minutes au carré.",
        },
        {
          texte: "On ne peut pas savoir : une somme de variables normales n’est pas toujours normale.",
          erreur: "C’est vrai en général, mais ici les variables sont indépendantes. Multipliez les deux fonctions caractéristiques.",
        },
      ],
      explication: "$T_1$ a pour espérance $40$ et pour variance $3^2=9$ : $\\varphi_1(t)=e^{40it-9t^2/2}$. De même, $\\varphi_2(t)=e^{30it-16t^2/2}$. D’après l’étape précédente, on les multiplie : $\\varphi_1(t)\\,\\varphi_2(t)=e^{70it-25t^2/2}$. C’est la fonction caractéristique d’une loi normale d’espérance $70$ et de variance $25$, donc d’écart type $5$. Comme la fonction caractéristique détermine la loi, $T_1+T_2$ suit cette loi.",
    }),
    nombre({
      id: "depart-annonce",
      points: 20,
      contexte: "Pour $Z$ de loi normale centrée réduite, on lit dans la table : $\\mathrm{P}(Z\\le 1{,}282)=0{,}90$, $\\mathrm{P}(Z\\le 1{,}645)=0{,}95$ et $\\mathrm{P}(Z\\le 1{,}960)=0{,}975$.",
      question: "Quelle durée de route annoncer pour que le risque de retard soit de $5$ % ? Répondez au dixième de minute, ou par un calcul.",
      champ: { ...number(0.1), valid: (x) => Number.isFinite(x) && x >= 0 },
      unite: "minutes",
      attendu: annonce,
      pieges: [
        {
          valeur: moyenne + 1.96 * ecart,
          erreur: "Avec $1{,}960$, le risque de retard n’est que de $2{,}5$ %. Seul un retard compte ici, pas une avance.",
        },
        {
          valeur: moyenne + 1.282 * ecart,
          erreur: "Avec $1{,}282$, le convoi serait en retard une fois sur dix.",
        },
        {
          valeur: moyenne + quantile * 7,
          erreur: "Vous avez pris $7$ minutes d’écart type. Reprenez la loi trouvée à l’étape précédente.",
        },
        {
          valeur: moyenne + quantile * ecart ** 2,
          erreur: "Vous avez multiplié par la variance. Il faut l’écart type.",
        },
        {
          valeur: moyenne + quantile,
          erreur: "$1{,}645$ se compte en écarts types, pas en minutes.",
        },
        {
          valeur: moyenne - quantile * ecart,
          erreur: "Avec cette durée, le convoi serait en retard $95$ fois sur $100$. De quel côté de la moyenne faut-il se placer ?",
        },
        {
          valeur: moyenne,
          erreur: "En annonçant la durée moyenne, le convoi serait en retard une fois sur deux.",
        },
      ],
      autre(x) {
        const r = 100 * (1 - phi((x - moyenne) / ecart));
        const taux = r > 99.9 ? "presque certain" : r < 0.1 ? "presque nul" : `d’environ ${r.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %`;
        return x < annonce
          ? `Trop court : le risque de retard serait ${taux}.`
          : `Trop long : le risque de retard serait ${taux}, et le poste attendrait pour rien.`;
      },
      explication: "Si l’on annonce $m$ minutes, le convoi est en retard quand $T_1+T_2>m$. Un risque de $5$ % s’écrit donc $\\mathrm{P}(T_1+T_2\\le m)=0{,}95$. On centre et on réduit : $Z=\\dfrac{T_1+T_2-70}{5}$ suit la loi normale centrée réduite, et $\\mathrm{P}\\left(Z\\le\\dfrac{m-70}{5}\\right)=0{,}95$. D’après la table, $\\dfrac{m-70}{5}=1{,}645$, d’où $m=70+1{,}645\\times 5\\approx 78{,}2$ minutes. Avec un écart type de $7$, on aurait annoncé trois minutes de trop.",
    }),
  ],
};
