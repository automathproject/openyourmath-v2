// Mission 3, le faisceau : changement de variable par la fonction de répartition,
// loi d’espérance infinie, puis halte du convoi : probabilité d’un intervalle.
// Référence mathématique : exercice Qm3f.
import { number, probability, random } from "../../../commun/engine/index.js";
import { choix, emplacement, nombre } from "../etapes.js";

export const parametres = { distance: 1, part: 0.9 };
const { distance, part } = parametres;
export const repartition = (x) =>
  x <= 0 ? 0 : (2 / Math.PI) * Math.atan(x / distance);
export const quantile = (p) => distance * Math.tan((Math.PI / 2) * p);
const longueur = quantile(part);

// La halte du convoi (D65) : près de O il risque d’être éclairé, loin il perd du temps.
// Il est repéré si l’unique éclair tombe à moins de « portee » km de lui.
export const halte = { depart: 20, route: 2, risque: 60, portee: 0.5, max: 8, pas: 0.5 };
export const risque = (g) => repartition(g + halte.portee) - repartition(g - halte.portee);
export const note = (g) => halte.depart - halte.route * g - halte.risque * risque(g);
const places = Array.from({ length: halte.max / halte.pas + 1 }, (_, k) => k * halte.pas);
export const meilleure = places.reduce((a, b) => (note(b) > note(a) ? b : a));
const tex = (x, n) => x.toLocaleString("fr-FR", { maximumFractionDigits: n, useGrouping: false }).replace("-", "−").replace(",", "{,}");
function expliquerHalte(_, g) {
  const a = g - halte.portee, b = g + halte.portee, gauche = Math.max(0, a), points = Math.round(note(g));
  const calcul = `$\\mathrm{P}(${tex(a, 1)}\\le X\\le ${tex(b, 1)})=F(${tex(b, 1)})-F(${tex(a, 1)})\\approx ${tex(repartition(b), 3)}-${tex(repartition(gauche), 3)}$`;
  const suite = `Il vous reste $20-${tex(halte.route * g, 1)}-${tex(halte.risque * risque(g), 1)}$, soit $${tex(points, 0)}$ points.`;
  const mot = note(g) >= note(meilleure) - 1
    ? "C’est un bon compromis"
    : g < meilleure ? "C’est trop près : le risque coûte plus cher que la route" : "C’est trop loin : le risque ne baisse presque plus, mais la route coûte toujours autant";
  return `À $${tex(g, 1)}$ km, le convoi est repéré si l’éclair tombe entre $${tex(a, 1)}$ et $${tex(b, 1)}$ km. Comme $X$ a une densité, ${calcul} : le risque est d’environ $${tex(100 * risque(g), 1)}$ %.${a < 0 ? " À l’ouest de $O$, la colline arrête tout : $F$ y est nulle." : ""} ${suite} ${mot}. Le maximum, $10$ points, est atteint de $2{,}5$ à $4$ km.`;
}
// 200 éclairs simulés pour la correction : ce que le choix aurait donné, nuit après nuit.
function eclairsHalte(serie, x) {
  const r = random(serie);
  return {
    x,
    portee: halte.portee,
    notes: places.map((g) => [g, Math.round(10 * note(g)) / 10]),
    impacts: Array.from({ length: 200 }, () => Math.round(1000 * quantile(r())) / 1000),
  };
}
const positive = { valid: (x) => Number.isFinite(x) && x >= 0 };

export function simuler(graine, n = 400) {
  const r = random(graine);
  return {
    impacts: Array.from({ length: n }, () => quantile(r())).sort((a, b) => a - b),
  };
}

export default {
  id: "faisceau",
  numero: 3,
  titre: "Le faisceau",
  resume: "Un émetteur caché balaie la route. Où tombent ses éclairs, et quelle longueur de route faut-il surveiller ?",
  situation:
    "Un émetteur tournant est caché à 1 km de la route. Il envoie de brefs éclairs, que des capteurs relèvent là où ils touchent la route. À l’ouest, une colline arrête tout.",
  modele: [
    "Le point $O$ est le point de la route le plus proche de l’émetteur, à $1$ km de lui.",
    "L’angle $\\Theta$ entre la direction de $O$ et celle de l’éclair est uniforme sur $\\left]0,\\frac{\\pi}{2}\\right[$, vers l’est.",
    "L’éclair touche la route à la distance $X=\\tan\\Theta$ de $O$, en kilomètres.",
  ],
  repliques: {
    ouverture: {
      qui: "La colonelle",
      texte: "Je dois poster des guetteurs le long de la route. Dites-moi où tombent ces éclairs.",
    },
    "faisceau-densite": {
      qui: "Le sergent",
      texte: "Angle uniforme, donc impacts uniformes.",
    },
    "faisceau-esperance": {
      qui: "Le sergent",
      texte: "Il suffit de placer les guetteurs autour de la distance moyenne.",
    },
    "faisceau-longueur": {
      qui: "La colonelle",
      texte: "Laissez la moyenne. Je veux voir neuf éclairs sur dix.",
    },
    "faisceau-halte": {
      qui: "Le sergent",
      texte: "Garons-nous le plus loin possible. Là-bas, on ne risque rien.",
    },
  },
  piece: "Des impacts bien réels, mais une espérance infinie. À garder.",
  trace: "un guetteur mal placé",
  bilans: [
    { seuil: 52, texte: "Les guetteurs sont en place. Gardez cette loi en tête, elle n’a pas fini de nous occuper." },
    { seuil: 29, texte: "Les guetteurs sont en place. Reprenez le passage de l’angle à la distance : tout part de la fonction de répartition." },
    { seuil: 0, texte: "Les guetteurs partent avec les valeurs corrigées. Refaites le dessin, puis écrivez $\\mathrm{P}(\\tan\\Theta\\le x)$ avant de dériver." },
  ],
  simuler,
  etapes: [
    choix({
      id: "faisceau-repartition",
      points: 10,
      question: "Pour $x\\ge 0$, que vaut la fonction de répartition $F(x)=\\mathrm{P}(X\\le x)$ ?",
      propositions: [
        { texte: "$\\dfrac{2}{\\pi}\\arctan x$" },
        {
          texte: "$\\dfrac12+\\dfrac{1}{\\pi}\\arctan x$",
          erreur: "Vous avez reconnu la loi de Cauchy, celle d’un faisceau qui touche la route des deux côtés. Votre formule donne $F(0)=\\dfrac12$ : un éclair sur deux tomberait à l’ouest, derrière la colline.",
        },
        {
          texte: "$\\dfrac{1}{\\pi}\\arctan x$",
          erreur: "Votre formule tend vers $\\dfrac12$ quand $x$ tend vers l’infini. Quelle est la longueur de l’intervalle où varie $\\Theta$ ?",
        },
        {
          texte: "$\\dfrac{2}{\\pi}\\tan x$",
          erreur: "Une fonction de répartition reste entre $0$ et $1$, pas la tangente. Isolez $\\Theta$ dans l’inégalité $\\tan\\Theta\\le x$.",
        },
      ],
      explication: "La tangente est croissante sur $\\left]0,\\frac{\\pi}{2}\\right[$, donc $\\mathrm{P}(\\tan\\Theta\\le x)=\\mathrm{P}(\\Theta\\le\\arctan x)$. L’angle est uniforme sur un intervalle de longueur $\\dfrac{\\pi}{2}$, d’où $F(x)=\\dfrac{2}{\\pi}\\arctan x$. Pour $x<0$, $F(x)=0$.",
    }),
    choix({
      id: "faisceau-densite",
      points: 10,
      question: "Pour $x>0$, quelle est la densité de $X$ ?",
      propositions: [
        { texte: "$\\dfrac{2}{\\pi(1+x^2)}$" },
        {
          texte: "$\\dfrac{2}{\\pi}$",
          erreur: "C’est la densité de l’angle, pas celle de la distance : l’erreur du sergent. Sur une route sans fin, l’intégrale d’une constante est infinie.",
        },
        {
          texte: "$\\dfrac{2}{\\pi}(1+x^2)$",
          erreur: "Vous avez multiplié par la dérivée de la tangente. C’est l’arctangente qu’il faut dériver.",
        },
        {
          texte: "$\\dfrac{1}{\\pi(1+x^2)}$",
          erreur: "C’est la densité de Cauchy, qui se partage entre l’est et l’ouest. Sur $]0,+\\infty[$, son intégrale ne vaut que $\\dfrac12$.",
        },
      ],
      explication: "On dérive la fonction de répartition : $f(x)=F'(x)=\\dfrac{2}{\\pi}\\times\\dfrac{1}{1+x^2}$ pour $x>0$. Des angles réguliers donnent des impacts serrés près de $O$, puis de plus en plus espacés.",
    }),
    nombre({
      id: "faisceau-proche",
      points: 10,
      question: "Quelle est la probabilité qu’un éclair touche la route à moins de $1$ km de $O$ ?",
      champ: probability(0.002),
      attendu: repartition(1),
      pieges: [
        {
          valeur: 0.25,
          erreur: "Vous avez compté des éclairs vers l’ouest, que la colline arrête. L’angle varie seulement sur $\\left]0,\\frac{\\pi}{2}\\right[$.",
        },
        {
          valeur: 2 / Math.PI,
          erreur: "Vous avez traité la densité comme une constante. Elle décroît entre $0$ et $1$ : utilisez la fonction de répartition.",
        },
        {
          valeur: 1 / Math.PI,
          erreur: "C’est la valeur de la densité en $1$, pas une probabilité. Utilisez la fonction de répartition.",
        },
        {
          valeur: Math.PI / 4,
          erreur: "C’est l’angle, en radians, qui correspond à $1$ km. Il reste à le comparer à l’angle total.",
        },
        {
          valeur: 1,
          erreur: "Un éclair peut tomber bien au-delà de $1$ km. À quel angle correspond cette distance ?",
        },
      ],
      indice: "Calculez $F(1)$. À quel angle correspond une distance de $1$ km ?",
      explication: "$F(1)=\\dfrac{2}{\\pi}\\arctan 1=\\dfrac{2}{\\pi}\\times\\dfrac{\\pi}{4}=\\dfrac12$. La moitié des angles touche le premier kilomètre, l’autre moitié se répartit sur tout le reste de la route.",
    }),
    choix({
      id: "faisceau-esperance",
      points: 10,
      question: "Que vaut l’espérance de $X$, et pour quelle raison ?",
      propositions: [
        { texte: "$+\\infty$ : l’intégrale de $x\\,f(x)$ diverge." },
        {
          texte: "$+\\infty$ : $X$ peut dépasser n’importe quelle distance.",
          erreur: "Cette raison ne suffit pas : une attente exponentielle n’est pas bornée non plus, et sa moyenne est finie. Revenez à la définition de l’espérance.",
        },
        {
          texte: "Une valeur finie : l’intégrale de $x\\,f(x)$ converge.",
          erreur: "Sur quoi vous appuyez-vous ? Que $f$ tende vers $0$ ne suffit pas. Calculez l’intégrale de $x\\,f(x)$ entre $0$ et $A$, puis faites tendre $A$ vers $+\\infty$.",
        },
        {
          texte: "$1$ km : $\\mathrm{E}(\\Theta)=\\dfrac{\\pi}{4}$ et $\\tan\\dfrac{\\pi}{4}=1$.",
          erreur: "En général, $\\mathrm{E}(\\tan\\Theta)$ n’est pas $\\tan(\\mathrm{E}(\\Theta))$. Écrivez l’intégrale de $x\\,f(x)$.",
        },
        {
          texte: "$1$ km : un éclair sur deux tombe avant, un sur deux après.",
          erreur: "Vous décrivez la médiane. L’espérance tient aussi compte de la distance à laquelle tombent les éclairs lointains.",
        },
      ],
      explication: "Pour $A>0$, $\\displaystyle\\int_0^A\\dfrac{2x}{\\pi(1+x^2)}\\,dx=\\dfrac{1}{\\pi}\\ln(1+A^2)$, qui tend vers $+\\infty$ avec $A$ : l’intégrale diverge. On le voit aussi par équivalent : $x\\,f(x)\\sim\\dfrac{2}{\\pi x}$ en $+\\infty$. Comme $X$ est positive, $\\mathrm{E}(X)=+\\infty$. Aucune distance moyenne ne peut guider les guetteurs.",
    }),
    nombre({
      id: "faisceau-longueur",
      points: 20,
      question: "À partir de $O$, quelle longueur de route faut-il surveiller pour voir $90$ % des éclairs ? Répondez au dixième de kilomètre, ou par un calcul.",
      champ: { ...number(0.05), ...positive },
      unite: "km",
      attendu: longueur,
      pieges: [
        {
          valeur: Math.tan(Math.PI * (part - 0.5)),
          erreur: "Vous avez utilisé la loi de Cauchy, qui compte aussi les éclairs vers l’ouest. Reprenez la fonction de répartition de la première étape.",
        },
        {
          valeur: Math.tan((longueurAngle() * Math.PI) / 180),
          erreur: "Quelques dizaines de mètres pour neuf éclairs sur dix ? Votre calculatrice est sans doute en degrés, alors que l’angle est en radians.",
        },
        {
          valeur: 0.9,
          erreur: "C’est la proportion demandée, pas une distance. À moins de $0{,}9$ km, on voit moins d’un éclair sur deux.",
        },
        {
          valeur: longueurAngle(),
          erreur: "Vous avez trouvé l’angle, en radians. Il reste à passer de l’angle à la distance.",
        },
        {
          valeur: 1.8,
          erreur: "Vous avez supposé les impacts régulièrement espacés : une moitié sur $1$ km, donc $90$ % sur $1{,}8$ km. Ils sont de plus en plus rares en s’éloignant.",
        },
        {
          valeur: Math.tan(part),
          erreur: "Il manque un facteur : dans $F(x)=0{,}9$, l’arctangente est multipliée par $\\dfrac{2}{\\pi}$.",
        },
      ],
      autre: (x) =>
        x < longueur
          ? `Trop court : on verrait seulement ${(100 * repartition(x)).toLocaleString("fr-FR", { maximumFractionDigits: 0 })} % des éclairs.`
          : "Trop long : on verrait plus de $90$ % des éclairs. Cherchez la longueur qui en donne exactement $90$ %.",
      explication: "En surveillant la route de $O$ jusqu’à la distance $x$, on voit un éclair s’il tombe avant $x$, c’est-à-dire si $X\\le x$. La probabilité de le voir est donc $\\mathrm{P}(X\\le x)=F(x)$. En voir $90$ %, c’est $F(x)=0{,}9$. Avec la formule de la première étape, $\\dfrac{2}{\\pi}\\arctan x=0{,}9$. On multiplie par $\\dfrac{\\pi}{2}$ : $\\arctan x=0{,}45\\,\\pi$, un angle de $81$°. On prend la tangente : $x=\\tan(0{,}45\\,\\pi)\\approx 6{,}3$ km. Cette longueur existe, même si l’espérance est infinie.",
    }),
    emplacement({
      id: "faisceau-halte",
      points: 10,
      contexte: "Le convoi doit s’arrêter sur la route, à l’est de $O$. Pendant la halte, l’émetteur envoie un seul éclair. S’il tombe à moins de $500$ m du convoi, le convoi est repéré.",
      question: "À quelle distance de $O$ garez-vous le convoi ?",
      min: 0,
      max: halte.max,
      pas: halte.pas,
      unite: "km",
      refus: "Choisissez une distance entre 0 et 8 km, de 500 m en 500 m.",
      gain: (x) => Math.round(note(x)),
      attendu: meilleure,
      solution: "de $2{,}5$ à $4$ km",
      explication: expliquerHalte,
      temoin: eclairsHalte,
    }),
  ],
};
function longueurAngle() {
  return (Math.PI / 2) * part;
}
