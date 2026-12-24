// Mission 1, les balises : minimum, maximum et identification.
// Référence mathématique : exercice Tj5w.
import { number, probability, random } from "../../../commun/engine/index.js";
import { choix, nombre } from "../etapes.js";

export const parametres = { moyenneA: 10, moyenneB: 15 };
const { moyenneA, moyenneB } = parametres;
export const moyenneMin = 1 / (1 / moyenneA + 1 / moyenneB);
export const premier = (t) => 1 - Math.exp(-t / moyenneMin);
export const dernier = (t) =>
  (1 - Math.exp(-t / moyenneA)) * (1 - Math.exp(-t / moyenneB));

// Durée au bout de laquelle les deux balises ont émis neuf fois sur dix, par dichotomie.
export const delai = (() => {
  let a = 0, b = 100;
  while (b - a > 1e-9) dernier((a + b) / 2) < 0.9 ? (a = (a + b) / 2) : (b = (a + b) / 2);
  return a;
})();

// Nuits simulées par inversion, montrées après la dernière étape.
export function simuler(graine, n = 400) {
  const r = random(graine);
  const premieres = [], dernieres = [];
  // Les deux instants de chaque nuit, dans l’ordre des nuits.
  const nuits = [];
  let deA = 0;
  for (let k = 0; k < n; k++) {
    const a = -moyenneA * Math.log(1 - r());
    const b = -moyenneB * Math.log(1 - r());
    premieres.push(Math.min(a, b));
    dernieres.push(Math.max(a, b));
    deA += a < b;
    nuits.push([a, b].map((t) => Math.round(100 * t) / 100));
  }
  const croissant = (x, y) => x - y;
  return {
    premieres: premieres.sort(croissant),
    dernieres: dernieres.sort(croissant),
    deA,
    nuits,
  };
}

export default {
  id: "balises",
  numero: 1,
  titre: "Les balises",
  resume: "Deux balises surveillent la route. Quand viendra la première alerte ? Quand auront-elles émis toutes les deux ?",
  situation:
    "Deux balises, A et B, surveillent l’itinéraire du convoi. Chacune émet un signal après une durée aléatoire. La colonelle veut savoir ce qu’elle peut attendre du réseau.",
  modele: [
    "L’attente $T_A$ de la balise A suit une loi exponentielle de moyenne $10$ minutes.",
    "L’attente $T_B$ de la balise B suit une loi exponentielle de moyenne $15$ minutes.",
    "On note $U=\\min(T_A,T_B)$ l’instant de la première alerte et $V=\\max(T_A,T_B)$ l’instant où les deux balises ont émis.",
  ],
  repliques: {
    ouverture: {
      qui: "La colonelle",
      texte: "Quand aurai-je une première alerte ? Et quand les aurai-je toutes les deux ?",
    },
    "min-hypothese": {
      qui: "L’adjudante",
      texte: "Vous multipliez des probabilités. En avez-vous le droit ?",
    },
    "max-quantite": {
      qui: "Le sergent",
      texte: "Pour avoir les deux balises, on additionne les attentes.",
    },
    "max-lecture": {
      qui: "La colonelle",
      texte: "Donnez-moi une durée. Je veux les deux signaux, avec neuf chances sur dix.",
    },
    identification: {
      qui: "Le sergent",
      texte: "Un signal ! Mais l’appareil n’affiche pas de quelle balise il vient. C’est du une chance sur deux.",
    },
  },
  piece: "J’ai multiplié des probabilités : avais-je le droit ?",
  trace: "une alerte mal comprise",
  bilans: [
    { seuil: 65, texte: "Vous savez ce que vous attendez, et ce que vous supposez. Le réseau est en service." },
    { seuil: 35, texte: "Le réseau est en service. Avant de calculer, écrivez l’événement : est-ce « l’une ou l’autre », ou « les deux » ?" },
    { seuil: 0, texte: "Le réseau est en service, avec les résultats corrigés. Reprenez les deux événements de départ : tout en découle." },
  ],
  simuler,
  etapes: [
    choix({
      id: "min-quantite",
      points: 10,
      question: "Par quelle quantité commencer pour trouver la loi de $U$, l’instant de la première alerte ?",
      propositions: [
        { texte: "$\\mathrm{P}(U>t)$, car $\\{U>t\\}=\\{T_A>t\\}\\cap\\{T_B>t\\}$" },
        {
          texte: "$\\mathrm{P}(U\\le t)$, car $\\{U\\le t\\}=\\{T_A\\le t\\}\\cap\\{T_B\\le t\\}$",
          erreur: "Votre événement dit que les deux balises ont émis avant $t$. Pour une première alerte, combien de balises suffisent ?",
        },
        {
          texte: "$\\mathrm{P}(U>t)$, car $\\{U>t\\}=\\{T_A>t\\}\\cup\\{T_B>t\\}$",
          erreur: "Avec une réunion, il suffirait qu’une seule balise soit encore muette. L’autre aurait pu donner l’alerte avant $t$.",
        },
        {
          texte: "$\\mathrm{P}(U=t)$, puis on fait varier $t$",
          erreur: "Les attentes ont une densité : $\\mathrm{P}(U=t)=0$ pour tout $t$. Cette quantité n’apprend rien sur la loi.",
        },
      ],
      explication: "La première alerte vient après $t$ exactement quand les deux balises sont encore muettes à l’instant $t$. On obtient une intersection, plus commode qu’une réunion.",
    }),
    choix({
      id: "min-hypothese",
      points: 10,
      question: "Que faut-il supposer pour écrire $\\mathrm{P}(T_A>t,\\,T_B>t)=\\mathrm{P}(T_A>t)\\times \\mathrm{P}(T_B>t)$ ?",
      propositions: [
        { texte: "$T_A$ et $T_B$ sont indépendantes." },
        {
          texte: "$T_A$ et $T_B$ suivent la même loi.",
          erreur: "Deux variables de même loi peuvent être liées. Si $T_B=T_A$, l’égalité est fausse. Ici, les moyennes sont d’ailleurs différentes.",
        },
        {
          texte: "$\\{T_A>t\\}$ et $\\{T_B>t\\}$ sont incompatibles.",
          erreur: "Deux événements incompatibles ne se produisent jamais ensemble : la probabilité de l’intersection serait nulle.",
        },
        {
          texte: "Rien : les deux lois sont sans mémoire.",
          erreur: "L’absence de mémoire décrit une balise seule. Elle ne dit rien du lien entre les deux balises.",
        },
      ],
      explication: "Le produit vient de l’indépendance, et de rien d’autre. On l’admet dans la suite : chaque balise a sa propre horloge et sa propre alimentation.",
    }),
    choix({
      id: "min-loi",
      points: 10,
      question: "Quelle est la fonction de répartition de $U$, pour $t\\ge 0$ ?",
      propositions: [
        { texte: "$\\mathrm{P}(U\\le t)=1-e^{-t/6}$" },
        {
          texte: "$\\mathrm{P}(U\\le t)=1-e^{-t/25}$",
          erreur: "Vous avez additionné les moyennes. La première alerte arriverait alors en moyenne après $25$ minutes, plus tard que chacune des balises. Ce sont les taux $1/10$ et $1/15$ qui s’additionnent.",
        },
        {
          texte: "$\\mathrm{P}(U\\le t)=e^{-t/6}$",
          erreur: "Votre fonction décroît et vaut $1$ en $t=0$ : c’est $\\mathrm{P}(U>t)$, et non $\\mathrm{P}(U\\le t)$.",
        },
        {
          texte: "$\\mathrm{P}(U\\le t)=(1-e^{-t/10})(1-e^{-t/15})$",
          erreur: "Vous avez multiplié $\\mathrm{P}(T_A\\le t)$ et $\\mathrm{P}(T_B\\le t)$. Ce produit exige que les deux balises aient émis, alors qu’une seule suffit.",
        },
      ],
      explication: "$\\mathrm{P}(U>t)=e^{-t/10}\\times e^{-t/15}=e^{-t/6}$, car $\\dfrac{1}{10}+\\dfrac{1}{15}=\\dfrac{1}{6}$. Donc $\\mathrm{P}(U\\le t)=1-e^{-t/6}$ : $U$ suit une loi exponentielle. La première alerte arrive en moyenne après $6$ minutes, plus tôt que chaque balise seule.",
    }),
    choix({
      id: "max-quantite",
      points: 10,
      question: "Et pour $V$, l’instant où les deux balises ont émis, par quelle quantité commencer ?",
      propositions: [
        { texte: "$\\mathrm{P}(V\\le t)$, car $\\{V\\le t\\}=\\{T_A\\le t\\}\\cap\\{T_B\\le t\\}$" },
        {
          texte: "$\\mathrm{P}(V>t)$, car $\\{V>t\\}=\\{T_A>t\\}\\cap\\{T_B>t\\}$",
          erreur: "Cette intersection décrit deux balises encore muettes : c’est la méthode du minimum. Pour que $V$ dépasse $t$, il suffit qu’une seule balise tarde.",
        },
        {
          texte: "$\\mathrm{P}(V\\le t)$, car $\\{V\\le t\\}=\\{T_A\\le t\\}\\cup\\{T_B\\le t\\}$",
          erreur: "Avec une réunion, une seule balise suffirait. Or on veut que les deux aient émis avant $t$.",
        },
        {
          texte: "La loi de $T_A+T_B$, car il faut attendre les deux balises",
          erreur: "Les deux attentes se déroulent en même temps, pas l’une après l’autre. Si A émet à $8$ minutes et B à $12$, tout est reçu à $12$ minutes, pas à $20$.",
        },
      ],
      explication: "Les deux balises ont émis avant $t$ exactement quand chacune a émis avant $t$. Pour le maximum, c’est donc $\\{V\\le t\\}$ qui est une intersection.",
    }),
    choix({
      id: "max-repartition",
      points: 10,
      question: "Quelle est la fonction de répartition de $V$, pour $t\\ge 0$ ?",
      propositions: [
        { texte: "$F_V(t)=(1-e^{-t/10})(1-e^{-t/15})$" },
        {
          texte: "$F_V(t)=1-e^{-t/6}$",
          erreur: "C’est la loi de la première alerte, trouvée à l’étape 3. La seconde balise ne peut pas émettre en même temps que la première à chaque fois.",
        },
        {
          texte: "$F_V(t)=(1-e^{-t/10})+(1-e^{-t/15})$",
          erreur: "Votre formule tend vers $2$ en $+\\infty$ : ce n’est pas une fonction de répartition. L’indépendance donne un produit, pas une somme.",
        },
        {
          texte: "$F_V(t)=1-(1-e^{-t/10})(1-e^{-t/15})$",
          erreur: "Votre formule vaut $1$ en $t=0$, puis décroît : c’est $\\mathrm{P}(V>t)$. Le passage au complémentaire était utile pour le minimum, pas ici.",
        },
      ],
      explication: "$F_V(t)=\\mathrm{P}(T_A\\le t)\\,\\mathrm{P}(T_B\\le t)=(1-e^{-t/10})(1-e^{-t/15})$. On vérifie que $F_V(0)=0$ et que $F_V$ tend vers $1$. Ce produit suppose toujours l’indépendance : si les balises partageaient une batterie, il serait faux.",
    }),
    nombre({
      id: "max-lecture",
      points: 10,
      contexte: "Voici les fonctions de répartition de $T_A$, $T_B$, $U$ et $V$, sans légende. Reconnaissez celle de $V$, puis lisez-la.",
      question: "Au bout de combien de minutes les deux balises auront-elles émis avec une probabilité de $0{,}9$ ?",
      unite: "minutes",
      champ: { ...number(1), valid: (x) => Number.isFinite(x) && x >= 0 },
      attendu: delai,
      pieges: [
        {
          valeur: -moyenneB * Math.log(0.1),
          erreur: "Vous avez lu la courbe de la balise B. À cet instant, chaque balise a au moins $90$ % de chances d’avoir émis, mais il faut les deux : le produit ne donne que $87$ %.",
        },
        {
          valeur: -moyenneA * Math.log(0.1),
          erreur: "Vous avez lu la courbe de la balise A seule. La balise B, plus lente, est encore souvent muette : les deux n’ont émis que dans $71$ % des cas.",
        },
        {
          valeur: -moyenneMin * Math.log(0.1),
          erreur: "Vous avez lu la courbe de $U$, la première alerte. La colonelle attend les deux signaux, pas un seul.",
        },
        {
          valeur: moyenneA + moyenneB,
          erreur: "Vous avez additionné les attentes moyennes, comme le sergent. Les balises attendent en même temps, et une moyenne ne garantit pas $90$ %.",
        },
        {
          valeur: moyenneA + moyenneB - moyenneMin,
          erreur: "C’est l’attente moyenne des deux signaux. Elle ne suffit que dans $61$ % des cas : lisez la courbe à la hauteur $0{,}9$.",
        },
      ],
      autre: (x) =>
        `Au bout de $${x.toLocaleString("fr-FR", { maximumFractionDigits: 1, useGrouping: false }).replace(",", "{,}")}$ minutes, les deux balises ont émis dans environ $${Math.round(100 * dernier(x))}$ % des cas. Attendre les deux est toujours plus long qu’attendre l’une d’elles : quelle courbe est donc la plus basse ?`,
      explication: "La courbe de $V$ est la plus basse, car attendre les deux balises prend plus de temps qu’en attendre une. Elle atteint $0{,}9$ vers $38$ minutes. Aucune formule simple ne résout $(1-e^{-t/10})(1-e^{-t/15})=0{,}9$ : on lit le graphe. La courbe part à plat en $0$, alors qu’une loi exponentielle monte tout de suite : $V$ n’est pas exponentielle.",
    }),
    choix({
      id: "max-densite",
      points: 10,
      question: "Quelle est la densité de $V$, pour $t\\ge 0$ ?",
      propositions: [
        { texte: "$\\tfrac{1}{10}e^{-t/10}(1-e^{-t/15})+\\tfrac{1}{15}e^{-t/15}(1-e^{-t/10})$" },
        {
          texte: "$\\tfrac{1}{10}e^{-t/10}\\times\\tfrac{1}{15}e^{-t/15}$",
          erreur: "Vous avez multiplié les dérivées. La dérivée d’un produit $uv$ est $u'v+uv'$. L’intégrale de votre formule vaut d’ailleurs $0{,}04$ et non $1$.",
        },
        {
          texte: "$\\tfrac{1}{10}e^{-t/10}+\\tfrac{1}{15}e^{-t/15}$",
          erreur: "Vous avez additionné les deux densités : l’intégrale vaut $2$. Dans $u'v+uv'$, chaque dérivée reste multipliée par l’autre facteur.",
        },
        {
          texte: "$t+10e^{-t/10}+15e^{-t/15}-6e^{-t/6}$",
          erreur: "Vous avez intégré $F_V$. Votre formule tend vers $+\\infty$, son intégrale ne peut pas valoir $1$. La densité s’obtient en dérivant la fonction de répartition.",
        },
        {
          texte: "$e^{-t/10}(1-e^{-t/15})+e^{-t/15}(1-e^{-t/10})$",
          erreur: "La forme $u'v+uv'$ est bonne, mais la dérivée de $1-e^{-t/10}$ n’est pas $e^{-t/10}$. L’intégrale de votre formule vaut $13$ et non $1$.",
        },
        {
          texte: "$\\tfrac{1}{6}e^{-t/6}$",
          erreur: "C’est bien une densité, d’intégrale $1$, mais celle de $U$, la première alerte. Repartez de $F_V$.",
        },
      ],
      explication: "On dérive le produit $F_V=uv$ avec $u=1-e^{-t/10}$ et $v=1-e^{-t/15}$, donc $u'=\\tfrac{1}{10}e^{-t/10}$ et $v'=\\tfrac{1}{15}e^{-t/15}$. Contrôle : l’intégrale de $u'v+uv'$ sur $[0,+\\infty[$ vaut $\\left(1-\\tfrac{6}{10}\\right)+\\left(1-\\tfrac{6}{15}\\right)=1$.",
    }),
    nombre({
      id: "identification",
      points: 10,
      question: "Le premier signal arrive. Quelle est la probabilité qu’il vienne de la balise A, $\\mathrm{P}(T_A<T_B)$ ?",
      champ: probability(0.001),
      attendu: moyenneB / (moyenneA + moyenneB),
      pieges: [
        {
          valeur: 0.5,
          erreur: "Deux issues ne sont pas forcément équiprobables. La balise A émet en moyenne plus tôt que B.",
        },
        {
          valeur: moyenneA / (moyenneA + moyenneB),
          erreur: "Vous avez comparé les moyennes : la balise la plus lente serait la plus souvent première. Comparez plutôt les taux d’émission, $1/10$ et $1/15$.",
        },
      ],
      indice: "Écrivez la densité du couple $(T_A,T_B)$, puis intégrez-la sur la zone où $T_A<T_B$.",
      explication: "Par indépendance, le couple $(T_A,T_B)$ a pour densité le produit $f(s,t)=\\tfrac{1}{10}e^{-s/10}\\times\\tfrac{1}{15}e^{-t/15}$, pour $s\\ge 0$ et $t\\ge 0$. L’événement $\\{T_A<T_B\\}$ est la zone $s<t$ : on y intègre $f$. À $s$ fixé, $t$ va de $s$ à $+\\infty$ et $\\displaystyle\\int_s^{+\\infty}\\tfrac{1}{15}e^{-t/15}\\,dt=e^{-s/15}$ : c’est la probabilité que B soit encore muette à l’instant $s$. Il reste $\\mathrm{P}(T_A<T_B)=\\displaystyle\\int_0^{+\\infty}\\tfrac{1}{10}e^{-s/10}\\,e^{-s/15}\\,ds=\\tfrac{1}{10}\\int_0^{+\\infty}e^{-s/6}\\,ds=\\tfrac{6}{10}$. C’est la part du taux de A dans le taux total : $\\dfrac{1/10}{1/10+1/15}$. Le signal vient plutôt de A, mais quatre fois sur dix il vient de B.",
    }),
  ],
};
