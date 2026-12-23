// Mission 2, le barrage : une loi mixte. Référence mathématique : exercice bRg7.
import { number, probability, random } from "../../../commun/engine/index.js";
import { choix, nombre } from "../etapes.js";

export const parametres = { libre: 0.4, moyenne: 10, confiance: 0.95 };
const { libre, moyenne, confiance } = parametres;
const risque = 1 - confiance;
export const repartition = (t) =>
  t < 0 ? 0 : 1 - (1 - libre) * Math.exp(-t / moyenne);
export const marge = moyenne * Math.log((1 - libre) / risque);
const pourcent = (x) =>
  (100 * x).toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " %";
const minutes = (x) =>
  x.toLocaleString("fr-FR", { maximumFractionDigits: 1 }) + " minutes";

// Attentes simulées par inversion, montrées après la décision.
export function simuler(graine, n = 400) {
  const r = random(graine);
  return Array.from({ length: n }, () => {
    const u = r();
    return u <= libre ? 0 : -moyenne * Math.log((1 - u) / (1 - libre));
  }).sort((a, b) => a - b);
}

export default {
  id: "barrage",
  numero: 2,
  titre: "Le barrage",
  resume: "Un point de contrôle barre la route, mais pas toujours. Quelle marge annoncer à la colonelle ?",
  situation:
    "Le convoi de ravitaillement part cette nuit. Un point de contrôle barre la route : il faut annoncer une heure de passage à la colonelle.",
  modele: [
    "Quatre fois sur dix, la voie est libre : le convoi passe sans attendre.",
    "Sinon, l’attente suit une loi exponentielle de moyenne 10 minutes.",
    "On note $T$ l’attente du convoi, en minutes, et $F$ sa fonction de répartition.",
  ],
  repliques: {
    ouverture: {
      qui: "La colonelle",
      texte: "Je ne veux pas d’une moyenne. Je veux une marge sur laquelle je peux compter.",
    },
    repartition: {
      qui: "Le sergent",
      texte: "Une attente, c’est une exponentielle. On prend la formule du cours et on avance.",
    },
    marge: {
      qui: "La colonelle",
      texte: "Trop court, le convoi arrive en retard. Trop long, il attend à découvert. Votre marge ?",
    },
  },
  piece: "Cette loi n’a pas de densité, mais elle a une fonction de répartition.",
  trace: "une attente imprévue au barrage",
  bilans: [
    { seuil: 50, texte: "Votre marge tient, et vous savez pourquoi. Le convoi part." },
    { seuil: 25, texte: "Le convoi passera. Relisez tout de même ce que devient la voie libre dans vos calculs." },
    { seuil: 0, texte: "Le convoi passera avec la marge corrigée. Reprenez la fonction de répartition : tout en découle." },
  ],
  simuler: (graine) => ({ attentes: simuler(graine), marge }),
  etapes: [
    nombre({
      id: "immediat",
      points: 10,
      question:
        "Quelle est la probabilité que le convoi passe sans attendre, $\\mathrm{P}(T=0)$ ?",
      champ: probability(0.001),
      attendu: libre,
      pieges: [
        {
          valeur: 0,
          erreur:
            "« Une probabilité ponctuelle est toujours nulle » : c’est vrai pour une loi à densité. Ici, passer sans attendre arrive pour de bon.",
        },
        {
          valeur: 1 - libre,
          erreur: "C’est la probabilité que la voie soit fermée.",
        },
      ],
      indice: "Dans quel cas l’attente est-elle exactement nulle ?",
      explication:
        "L’attente est nulle quand la voie est libre, soit quatre fois sur dix. Si la voie est fermée, l’attente exponentielle est nulle avec une probabilité $0$.",
    }),
    choix({
      id: "repartition",
      points: 10,
      question:
        "Quelle est l’expression de $F(t)=\\mathrm{P}(T\\le t)$ pour $t\\ge 0$ ?",
      propositions: [
        { texte: "$F(t)=1-0{,}6\\,e^{-t/10}$" },
        {
          texte: "$F(t)=1-e^{-t/10}$",
          erreur:
            "Vous avez calculé une probabilité conditionnelle : $\\mathrm{P}(T\\le t\\mid\\text{voie fermée})$. La question porte sur $\\mathrm{P}(T\\le t)$, sans savoir si la voie est libre ou fermée.",
        },
        {
          texte: "$F(t)=0{,}6\\,(1-e^{-t/10})$",
          erreur:
            "Vous avez calculé $\\mathrm{P}(T\\le t\\text{ et voie fermée})$. Votre formule tend vers $0{,}6$ en $+\\infty$, alors qu’une fonction de répartition tend vers $1$ : il manque un cas.",
        },
        {
          texte: "$F(t)=1-0{,}4\\,e^{-t/10}$",
          erreur:
            "Votre formule donne $F(0)=0{,}6$. Comparez avec la probabilité de passer sans attendre : les poids des deux cas sont inversés.",
        },
      ],
      explication:
        "Avec la formule des probabilités totales, on sépare les deux cas : $F(t)=0{,}4\\times 1+0{,}6\\times(1-e^{-t/10})=1-0{,}6\\,e^{-t/10}$. On vérifie que $F$ saute de $0$ à $0{,}4$ en $t=0$, puis croît vers $1$.",
    }),
    choix({
      id: "nature",
      points: 10,
      question: "Quelle est la nature de la loi de $T$ ?",
      propositions: [
        { texte: "Elle n’est ni discrète, ni absolument continue." },
        {
          texte:
            "Elle est absolument continue, de densité $0{,}06\\,e^{-t/10}$ sur $[0,+\\infty[$.",
          erreur:
            "Calculez l’intégrale de cette fonction : elle vaut $0{,}6$. Une densité doit avoir une intégrale égale à $1$.",
        },
        {
          texte:
            "Elle est discrète, puisque $T$ prend la valeur $0$ avec une probabilité non nulle.",
          erreur:
            "Une loi discrète est portée par un ensemble dénombrable de valeurs. Quelles valeurs $T$ prend-elle quand la voie est fermée ?",
        },
      ],
      explication:
        "Le saut de $F$ en $0$ interdit une densité. Les attentes strictement positives, de probabilité totale $0{,}6$, se répartissent continûment : la loi n’est pas discrète non plus. On parle de loi mixte.",
    }),
    nombre({
      id: "moyenne",
      points: 10,
      question: "Combien de minutes le convoi attend-il en moyenne ?",
      champ: number(0.05),
      unite: "minutes",
      attendu: (1 - libre) * moyenne,
      pieges: [
        {
          valeur: moyenne,
          erreur: "C’est l’espérance conditionnelle, sachant que la voie est fermée. Elle ne l’est pas toujours.",
        },
        {
          valeur: libre * moyenne,
          erreur: "Vous avez pondéré l’attente par la probabilité de la voie libre.",
        },
      ],
      indice: "Pondérez l’attente moyenne de chaque cas par sa probabilité.",
      explication:
        "$\\mathrm{E}(T)=0{,}4\\times 0+0{,}6\\times 10=6$. Le convoi attend en moyenne $6$ minutes, mais cette valeur ne dit rien du risque de retard.",
    }),
    nombre({
      id: "marge",
      points: 20,
      question:
        "Quelle est la plus petite marge $m$, en minutes, telle que $\\mathrm{P}(T\\le m)\\ge 0{,}95$ ? Répondez au dixième.",
      champ: { ...number(0.1), valid: (x) => Number.isFinite(x) && x >= 0 },
      unite: "minutes",
      attendu: marge,
      pieges: [
        {
          valeur: moyenne * Math.log(1 / risque),
          erreur:
            "Vous avez raisonné sachant que la voie est fermée : $\\mathrm{P}(T\\le m\\mid\\text{voie fermée})=0{,}95$. La marge demandée tient compte aussi de la voie libre : la vôtre est trop longue de cinq minutes.",
        },
        {
          valeur: moyenne * Math.log(libre / risque),
          erreur:
            "Les poids sont inversés dans votre fonction de répartition. Le convoi serait en retard dans 7,5 % des cas.",
        },
      ],
      autre(x) {
        const depasse = 1 - repartition(x);
        return depasse > risque
          ? `Trop court. Avec ${minutes(x)}, l’attente dépasse la marge dans ${pourcent(depasse)} des cas.`
          : `Trop long. Avec ${minutes(x)}, l’attente ne dépasse la marge que dans ${pourcent(depasse)} des cas : une marge plus courte suffit.`;
      },
      solution: "24,9 minutes",
      explication:
        "On résout $1-0{,}6\\,e^{-m/10}=0{,}95$, soit $e^{-m/10}=\\dfrac{0{,}05}{0{,}6}=\\dfrac{1}{12}$. Donc $m=10\\ln 12\\approx 24{,}85$. On arrondit par excès, à $24{,}9$ minutes, pour garantir les $95$ %. La valeur $24{,}8$ est acceptée.",
    }),
  ],
};
