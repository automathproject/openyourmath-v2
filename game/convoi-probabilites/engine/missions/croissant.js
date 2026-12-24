// Mission 11, le croissant : méthode de Monte Carlo, nombre de tirages sans
// connaître p, lecture du résultat. Référence mathématique : exercice Mc9d.
import { integer, random } from "../../../commun/engine/index.js";
import { choix, nombre } from "../etapes.js";

export const parametres = { rectangle: [0.5, 0.2], ecart: 0.01, risque: 0.05 };
const { rectangle, ecart, risque } = parametres;
const borneP = rectangle[0] * rectangle[1];
const variance = borneP * (1 - borneP);
export const tirages = Math.round(variance / (risque * ecart ** 2));

// La zone : un disque privé d’un autre, dont le bord est ondulé. L’ondulation
// déplace les points verticalement sans changer l’aire, connue des seuls tests.
const ondulation = (x) => 0.02 * Math.sin(20 * x);
export function dedans(x, y) {
  const h = y - ondulation(x);
  return (x - 0.5) ** 2 + (h - 0.5) ** 2 <= 0.0625 && (x - 0.5) ** 2 + (h - 0.1) ** 2 > 0.3025;
}
const calotte = (r, d) => r * r * Math.acos(d / r) - d * Math.sqrt(r * r - d * d);
export const aire = calotte(0.25, 0.1) - calotte(0.55, 0.5);

export function serie(graine, n = tirages, voir = () => {}) {
  const r = random(graine);
  let touches = 0;
  for (let k = 1; k <= n; k++) {
    const x = r(), y = r();
    const oui = dedans(x, y);
    if (oui) touches++;
    voir(k, touches, x, y, oui);
  }
  return touches;
}
export function simuler(graine) {
  const points = [], releves = [];
  const touches = serie(graine, tirages, (k, t, x, y, oui) => {
    if (k <= 1000) points.push([Math.round(1000 * x), Math.round(1000 * y), Number(oui)]);
    if (k % 200 === 0) releves.push([k, Math.round((1e5 * t) / k) / 1e5]);
  });
  return { n: tirages, touches, aire, points, releves };
}
const fr = (x, d) => x.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/\s/g, " ");
const tex = (x, d) => `$${fr(x, d).replace(",", "{,}")}$`;

const lecture = choix({
  id: "croissant-lecture",
  points: 10,
  contexte: ({ tir }) => {
    const t = serie("lecture/" + tir);
    return `La simulation est lancée. Sur ${fr(tirages, 0)} points, ${fr(t, 0)} tombent dans la zone : la proportion observée est ${tex(t / tirages, 4)}.`;
  },
  question: "Que peut-on affirmer ?",
  propositions: [
    { texte: "$p$ est à moins de $0{,}01$ de cette proportion, sauf si notre série fait partie des séries malchanceuses, au plus $5$ sur $100$." },
    {
      texte: "$p$ est à moins de $0{,}01$ de cette proportion, c’est certain.",
      erreur: "Vous avez accepté un risque en fixant le nombre de tirages. Où est-il passé ?",
    },
    {
      texte: "$p$ est égal à cette proportion, d’après la loi des grands nombres.",
      erreur: "La loi des grands nombres parle d’une limite. Une autre série du même nombre de points donnerait une proportion un peu différente.",
    },
    {
      texte: "$5$ % des points ont été mal classés.",
      erreur: "Chaque point est bien classé : il est dans la zone ou non. Le risque porte sur la série entière, pas sur un point.",
    },
  ],
  explication: "Tchebychev garantit $\\mathrm{P}(|M_n-p|\\ge 0{,}01)\\le 0{,}05$, quel que soit $p\\le 0{,}1$. C’est la méthode qui réussit au moins $95$ fois sur $100$ ; rien ne dit si notre série est l’une des rares qui échouent.",
});

export default {
  id: "croissant",
  numero: 11,
  apres: [7, 9],
  titre: "Le croissant",
  resume: "Une zone dangereuse sans formule pour son aire. Combien de points tirer au hasard pour l’estimer ?",
  situation:
    "Le terrain d’arrivée contient une zone dangereuse en forme de croissant. Son bord est irrégulier et personne n’a de formule pour son aire. On tire donc des points au hasard et on compte ceux qui y tombent.",
  modele: [
    "Le terrain est un carré de $1$ km de côté. Le convoi s’y arrête en un point de loi uniforme. On note $p$ la probabilité que ce point soit dans la zone.",
    "L’ordinateur tire $n$ points indépendants, de loi uniforme sur le terrain. On pose $X_k=1$ si le point $k$ est dans la zone, et $X_k=0$ sinon.",
    "On estime $p$ par la proportion $M_n=\\dfrac{X_1+\\dots+X_n}{n}$.",
  ],
  repliques: {
    ouverture: {
      qui: "La colonelle",
      texte: "Le convoi doit s’arrêter quelque part. Dites-moi si ce terrain est sûr, et à quel point vous en êtes sûr.",
    },
    "croissant-borne": {
      qui: "L’adjudante",
      texte: "Prenons Tchebychev. Ici, un tirage ne coûte rien.",
    },
    "croissant-tirages": {
      qui: "Le sergent",
      texte: "Cinq cents tirages, ça suffit.",
    },
  },
  piece: "Le prix d’une mesure change le bon outil.",
  trace: "un terrain mal évalué",
  bilans: [
    { seuil: 45, texte: "Un nombre, une précision, un risque. C’est tout ce que je demandais. Le convoi peut s’arrêter." },
    { seuil: 25, texte: "Le convoi peut s’arrêter. Retenez la méthode : majorer ce qu’on ne connaît pas, puis compter les tirages." },
    { seuil: 0, texte: "J’ai fait relancer la simulation. Reprenez la variance d’une variable qui vaut $0$ ou $1$, puis l’inégalité de Tchebychev." },
  ],
  simuler,
  etapes: [
    choix({
      id: "croissant-variance",
      points: 10,
      question: "Quelle est la variance de $X_1$ ?",
      propositions: [
        { texte: "$p(1-p)$" },
        {
          texte: "$p$",
          erreur: "C’est l’espérance de $X_1$, et aussi celle de $X_1^2$. Il reste à retrancher le carré de l’espérance.",
        },
        {
          texte: "$\\sqrt{p(1-p)}$",
          erreur: "C’est l’écart type.",
        },
        {
          texte: "$\\dfrac{p(1-p)}{n}$",
          erreur: "C’est la variance de la proportion $M_n$. On demande celle d’un seul $X_k$.",
        },
      ],
      explication: "$X_1$ vaut $1$ avec la probabilité $p$, et $0$ sinon : $\\mathrm{E}(X_1)=p$. Comme $0^2=0$ et $1^2=1$, on a $X_1^2=X_1$, donc $\\mathrm{E}(X_1^2)=p$ aussi. Alors $\\mathrm{V}(X_1)=\\mathrm{E}(X_1^2)-\\mathrm{E}(X_1)^2=p-p^2=p(1-p)$. Les points sont indépendants, donc $\\mathrm{V}(M_n)=\\dfrac{p(1-p)}{n}$.",
    }),
    choix({
      id: "croissant-borne",
      points: 10,
      contexte: "On ne connaît pas $p$. Mais la carte montre que la zone tient tout entière dans un rectangle de $500$ m sur $200$ m.",
      question: "Quelle est la meilleure majoration de $p(1-p)$ que la carte permette de garantir ?",
      propositions: [
        { texte: "$0{,}09$, car $p\\le 0{,}1$ et $p(1-p)$ augmente avec $p$ jusqu’à $p=\\frac12$." },
        {
          texte: "$0{,}09$, car $p\\le 0{,}1$ et $1-p\\le 0{,}9$.",
          erreur: "Le nombre est juste, mais pas la raison. Si $p\\le 0{,}1$, dans quel sens va l’inégalité pour $1-p$ ?",
        },
        {
          texte: "$\\dfrac14$, car c’est le maximum de $p(1-p)$.",
          erreur: "Cette majoration est vraie pour tout $p$, mais elle n’utilise pas la carte. Quelle part du terrain le rectangle couvre-t-il ?",
        },
        {
          texte: "Aucune : il faudrait connaître $p$.",
          erreur: "Il faudrait connaître $p$ pour calculer $p(1-p)$, pas pour le majorer. La zone est dans le rectangle : que peut-on dire de $p$ ?",
        },
      ],
      explication: "Le point est uniforme sur un terrain de $1$ km² : $p$ est l’aire de la zone, en km². La zone tient dans le rectangle, d’aire $0{,}5\\times 0{,}2=0{,}1$, donc $p\\le 0{,}1$. La fonction $p\\mapsto p(1-p)$ a pour dérivée $1-2p$ : elle est croissante sur $\\left[0,\\frac12\\right]$. Donc $p(1-p)\\le 0{,}1\\times 0{,}9=0{,}09$.",
    }),
    nombre({
      id: "croissant-tirages",
      points: 20,
      question: "Avec l’inégalité de Tchebychev et cette majoration, quel est le plus petit nombre de tirages $n$ qui garantit $\\mathrm{P}(|M_n-p|\\ge 0{,}01)\\le 0{,}05$ ?",
      // n + 1 vient de l’inégalité stricte : la méthode est juste.
      champ: {
        ...integer(),
        valid: (x) => Number.isFinite(x) && x > 0,
        correct: (n, x) => Math.abs(x - n) < 1e-6 || (n === tirages && x === n + 1),
      },
      unite: "tirages",
      attendu: tirages,
      pieges: [
        {
          valeur: 50000,
          erreur: "Avec $\\frac14$, la garantie est obtenue, mais avec presque trois fois trop de tirages. Utilisez la majoration trouvée grâce à la carte.",
        },
        {
          valeur: 20000,
          erreur: "Vous avez majoré la variance par $0{,}1$. On peut faire mieux : tenez compte du facteur $1-p$.",
        },
        {
          valeur: 200000,
          erreur: "Vous avez majoré la variance par $1$. La majoration trouvée grâce à la carte est bien plus petite.",
        },
        {
          valeur: 60000,
          erreur: "Vous avez pris l’écart type $0{,}3$ au lieu de la variance.",
        },
        {
          valeur: 180,
          erreur: "Il manque un carré : dans la borne de Tchebychev, l’écart toléré $0{,}01$ est au carré.",
        },
        {
          valeur: 500,
          erreur: "C’est le nombre du sergent : l’écart toléré $0{,}01$ n’est pas au carré, et la carte n’est pas utilisée.",
        },
        {
          valeur: 900,
          erreur: "Avec $900$ tirages, la borne de Tchebychev vaut $1$ : elle ne garantit rien. Où est passé le risque de $5$ % ?",
        },
        {
          valeur: 45,
          erreur: "Un risque plus faible demande plus de tirages : il faut diviser par $0{,}05$, et non multiplier.",
        },
      ],
      autre(x) {
        if (!Number.isInteger(x)) return "On demande un nombre entier de tirages.";
        const b = variance / (x * ecart ** 2);
        // 3 458 avec le quantile 1,96, 3 600 avec 2 écarts types.
        if (x >= 3400 && x <= 3600)
          return "C’est le nombre que donne le théorème central limite. Il est raisonnable, mais approché. Ici, on demande la garantie de Tchebychev.";
        if (b >= 1) return "Avec si peu de tirages, la borne de Tchebychev dépasse $1$ : elle ne garantit rien.";
        return b > risque
          ? `Trop peu : Tchebychev garantit seulement un risque d’au plus ${(100 * b).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} %.`
          : "La garantie est obtenue, mais avec des tirages en trop. Cherchez le plus petit nombre qui suffit.";
      },
      solution: "18 000 tirages",
      explication: "$M_n$ a pour espérance $p$ et pour variance $\\dfrac{p(1-p)}{n}$. Tchebychev donne $\\mathrm{P}(|M_n-p|\\ge 0{,}01)\\le\\dfrac{p(1-p)}{n\\times 0{,}01^2}\\le\\dfrac{0{,}09}{0{,}0001\\,n}=\\dfrac{900}{n}$. La garantie est acquise si $\\dfrac{900}{n}\\le 0{,}05$, soit $n\\ge 18\\,000$. Le théorème central limite demanderait $\\dfrac{1{,}96^2\\times 0{,}09}{0{,}01^2}\\approx 3\\,500$ tirages, sans garantie. Quand chaque mesure coûtait, l’écart comptait ; ici, l’ordinateur tire $18\\,000$ points en un instant.",
    }),
    // Seule la graine est enregistrée : le comptage est refait à l’affichage.
    { ...lecture, tirer: (r) => ({ ...lecture.tirer(r), tir: Math.floor(1e9 * r()) }) },
    choix({
      id: "croissant-precision",
      points: 10,
      question: "On veut maintenant une précision dix fois plus fine, $0{,}001$, avec le même risque. Par combien faut-il multiplier le nombre de tirages ?",
      propositions: [
        { texte: "$100$" },
        {
          texte: "$10$",
          erreur: "Avec dix fois plus de tirages, l’écart type de $M_n$ n’est divisé que par $\\sqrt{10}\\approx 3{,}2$.",
        },
        {
          texte: "$\\sqrt{10}$",
          erreur: "Vous avez inversé la relation. C’est l’écart type de $M_n$ qui varie comme $\\dfrac{1}{\\sqrt n}$.",
        },
        {
          texte: "$1$ : avec $18\\,000$ tirages, $M_n$ a déjà convergé.",
          erreur: "$M_n$ converge vers $p$ quand $n$ tend vers l’infini. À $n$ fixé, il reste une erreur, et sa taille dépend de $n$.",
        },
      ],
      explication: "Tchebychev borne le risque par $\\dfrac{p(1-p)}{n\\,\\varepsilon^2}$. Pour garder la même borne, $n\\,\\varepsilon^2$ doit rester le même. Diviser $\\varepsilon$ par $10$ divise $\\varepsilon^2$ par $100$ : il faut multiplier $n$ par $100$, soit $1\\,800\\,000$ tirages. C’est la lenteur de la méthode de Monte Carlo : une décimale de plus coûte cent fois plus de tirages.",
    }),
  ],
};
