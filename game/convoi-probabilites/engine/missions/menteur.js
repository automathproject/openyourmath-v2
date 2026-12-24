// Mission 8, le capteur menteur : loi des grands nombres et son hypothèse.
// Reprend la loi des impacts de la mission 3. Référence : exercice Zk4n.
import { number, probability, random } from "../../../commun/engine/index.js";
import { choix, nombre } from "../etapes.js";
import { quantile, repartition } from "./faisceau.js";

export const parametres = { plafond: 10, eclairs: 100, seuil: 100 };
const { plafond, eclairs, seuil } = parametres;
// E(min(X, a)) : l’intégrale jusqu’à a, puis a fois la probabilité de le dépasser.
const sous = (a) => Math.log(1 + a * a) / Math.PI;
const au = (a) => a * (1 - repartition(a));
export const plafonnee = (a) => sous(a) + au(a);
const loin = 1 - repartition(seuil);
export const unLoin = 1 - (1 - loin) ** eclairs;

// Moyennes cumulées des impacts et d’un capteur ordinaire, gaussien, d’espérance
// et d’écart type 1 km, relevées à intervalles réguliers en échelle logarithmique :
// sur une échelle ordinaire, la dérive, en ln(n), passerait pour une stabilisation.
export function simuler(graine, n = 100000) {
  const r = random(graine);
  const impacts = new Float64Array(n), moyennes = [], temoin = [];
  const releves = new Set(Array.from({ length: 121 }, (_, k) => Math.round(n ** (k / 120))));
  let somme = 0, sommeTemoin = 0;
  for (let k = 1; k <= n; k++) {
    impacts[k - 1] = quantile(r());
    somme += impacts[k - 1];
    sommeTemoin += 1 + Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
    if (releves.has(k)) {
      moyennes.push([k, somme / k]);
      temoin.push([k, sommeTemoin / k]);
    }
  }
  impacts.sort();
  return {
    n,
    moyennes,
    temoin,
    mediane: (impacts[n / 2 - 1] + impacts[n / 2]) / 2,
    maximum: impacts.at(-1),
  };
}

export default {
  id: "menteur",
  numero: 8,
  apres: [3],
  titre: "Le capteur menteur",
  resume: "Plus on mesure, plus la position annoncée s’éloigne. L’appareil a-t-il été saboté ?",
  situation:
    "Une patrouille doit se poster là où tombent les éclairs de l’émetteur caché. L’équipe calcule la distance moyenne des impacts. Mais plus elle relève d’éclairs, plus cette moyenne s’éloigne, avec de brusques sauts.",
  modele: [
    "Les distances $X_1,X_2,\\dots$ des impacts, en kilomètres, sont indépendantes et de même loi que $X=\\tan\\Theta$, avec $\\Theta$ uniforme sur $\\left]0,\\frac{\\pi}{2}\\right[$.",
    "Pour $x>0$, $\\mathrm{P}(X\\le x)=\\dfrac{2}{\\pi}\\arctan x$ et $X$ a pour densité $f(x)=\\dfrac{2}{\\pi(1+x^2)}$.",
    "On note $\\overline X_n$ la moyenne des $n$ premières distances.",
  ],
  repliques: {
    ouverture: {
      qui: "Le sergent",
      texte: "Appareil saboté. Je le débranche.",
    },
    "menteur-plafond": {
      qui: "La colonelle",
      texte: "Comptez 10 km pour tout éclair plus lointain. Que donnerait alors la moyenne ?",
    },
    "menteur-saut": {
      qui: "Le sergent",
      texte: "Et ces sauts ? Un appareil en bon état ne fait pas ça.",
    },
    "menteur-decision": {
      qui: "L’adjudante",
      texte: "Multiplions les mesures par cent, la moyenne se calmera.",
    },
  },
  piece: "Personne n’a menti. Avant d’appliquer un théorème, lire ce qu’il demande.",
  trace: "un appareil accusé à tort",
  bilans: [
    { seuil: 45, texte: "Pas de saboteur, donc. Seulement un théorème qu’on n’avait pas lu jusqu’au bout. L’affaire est close." },
    { seuil: 25, texte: "Pas de saboteur : l’appareil disait vrai. Reprenez ce que la loi des grands nombres demande. L’affaire est close." },
    { seuil: 0, texte: "Pas de saboteur : l’appareil disait vrai, c’est la moyenne qui n’avait pas de sens. Relisez les corrigés, puis l’énoncé de la loi des grands nombres. L’affaire est close." },
  ],
  simuler,
  etapes: [
    choix({
      id: "menteur-hypothese",
      points: 10,
      question: "L’équipe comptait sur la loi des grands nombres. Quelle hypothèse de ce théorème n’est pas vérifiée ?",
      propositions: [
        { texte: "La distance $X$ doit avoir une espérance finie." },
        {
          texte: "Les distances doivent être indépendantes.",
          erreur: "Cette hypothèse est bien demandée, mais elle est vérifiée : relisez le modèle.",
        },
        {
          texte: "Les distances doivent avoir la même loi.",
          erreur: "Cette hypothèse est bien demandée, mais elle est vérifiée : les éclairs viennent tous du même émetteur.",
        },
        {
          texte: "Les distances doivent suivre une loi normale.",
          erreur: "La loi des grands nombres ne le demande jamais : elle vaut aussi pour des lancers de dé.",
        },
      ],
      explication: "$\\mathrm{E}(X)=\\displaystyle\\int_0^{+\\infty}x\\,f(x)\\,dx$, avec $x\\,f(x)=\\dfrac{2x}{\\pi(1+x^2)}$. En $+\\infty$, cette fonction est équivalente à $\\dfrac{2}{\\pi x}$, dont l’intégrale diverge : $\\mathrm{E}(X)=+\\infty$. L’indépendance et la même loi, elles, sont dans l’énoncé, et la loi normale n’est pas une hypothèse du théorème. La loi des grands nombres promet que $\\overline X_n$ tend vers $\\mathrm{E}(X)$ quand cette espérance est finie. Ici, elle ne promet rien.",
    }),
    nombre({
      id: "menteur-plafond",
      points: 20,
      contexte: "On remplace par $10$ km toute distance supérieure à $10$ km. La distance plafonnée est donc $Y=\\min(X,10)$.",
      question: "Que vaut $\\mathrm{E}(Y)$ ? Répondez au centième de kilomètre, ou par un calcul.",
      champ: { ...number(0.01), valid: (x) => Number.isFinite(x) && x >= 0 },
      unite: "km",
      attendu: plafonnee(plafond),
      pieges: [
        {
          valeur: sous(plafond),
          erreur: "Vous avez calculé $\\displaystyle\\int_0^{10}x\\,f(x)\\,dx$. Les éclairs tombés au-delà de $10$ km ne disparaissent pas : combien vaut $Y$ pour eux ?",
        },
        {
          valeur: au(plafond),
          erreur: "C’est la part des éclairs tombés au-delà de $10$ km. Il manque celle des éclairs tombés avant.",
        },
        {
          valeur: 2 * sous(plafond) + au(plafond),
          erreur: "Une primitive de $\\dfrac{2x}{1+x^2}$ est $\\ln(1+x^2)$, sans facteur $2$ devant.",
        },
        {
          valeur: 2 * sous(plafond),
          erreur: "Deux points à revoir : une primitive de $\\dfrac{2x}{1+x^2}$ est $\\ln(1+x^2)$, et il manque les éclairs tombés au-delà de $10$ km.",
        },
        {
          valeur: 1,
          erreur: "$1$ km est la médiane : un éclair sur deux tombe avant. On demande une espérance.",
        },
        {
          valeur: plafond,
          erreur: "$10$ km est la plus grande valeur de $Y$, pas sa moyenne. La plupart des éclairs tombent bien plus près.",
        },
      ],
      indice: "Séparez deux cas : $X\\le 10$, où $Y=X$, et $X>10$, où $Y=10$. Ajoutez une intégrale et $10\\,\\mathrm{P}(X>10)$.",
      explication: "On intègre $\\min(x,10)\\,f(x)$ : $x\\,f(x)$ jusqu’à $10$, puis $10\\,f(x)$ au-delà. Donc $\\mathrm{E}(Y)=\\displaystyle\\int_0^{10}\\dfrac{2x}{\\pi(1+x^2)}\\,dx+10\\,\\mathrm{P}(X>10)$. Une primitive de $\\dfrac{2x}{1+x^2}$ est $\\ln(1+x^2)$, et $\\mathrm{P}(X>10)=1-\\dfrac{2}{\\pi}\\arctan 10$. On obtient $\\dfrac{\\ln 101}{\\pi}+10\\left(1-\\dfrac{2}{\\pi}\\arctan 10\\right)\\approx 1{,}47+0{,}63=2{,}10$ km. $Y$ est bornée : son espérance est finie, et la loi des grands nombres s’applique à elle.",
    }),
    choix({
      id: "menteur-limite",
      points: 10,
      contexte: "On a toujours $X\\ge\\min(X,A)$, quel que soit le plafond $A$. La moyenne des distances n’est donc jamais inférieure à celle des distances plafonnées.",
      question: "Que devient $\\overline X_n$ quand $n$ tend vers l’infini ?",
      propositions: [
        { texte: "Elle tend presque sûrement vers $+\\infty$." },
        {
          texte: "Elle tend presque sûrement vers $1$ km, la médiane.",
          erreur: "Avec un plafond de $10$ km, la moyenne tend déjà vers $2{,}10$ km. Celle des vraies distances ne peut pas finir plus bas.",
        },
        {
          texte: "Elle tend presque sûrement vers $2{,}10$ km.",
          erreur: "C’est la limite avec un plafond de $10$ km. Que donnerait un plafond de $100$ km, puis de $1\\,000$ km ?",
        },
        {
          texte: "Elle oscille sans fin autour d’une même valeur.",
          erreur: "Les sauts sont réels, mais la moyenne finit par rester au-dessus de $2{,}10$ km. Que se passe-t-il si l’on relève le plafond ?",
        },
      ],
      explication: "Soit $A$ un entier. Les distances plafonnées à $A$ sont bornées, indépendantes et de même loi : leur moyenne tend presque sûrement vers $\\mathrm{E}(\\min(X,A))$. L’étape précédente, avec $A$ au lieu de $10$, montre que cette espérance est au moins $\\dfrac{\\ln(1+A^2)}{\\pi}$. $\\overline X_n$ est au moins égale à la moyenne plafonnée : à terme, elle dépasse toute valeur inférieure à $\\dfrac{\\ln(1+A^2)}{\\pi}$. C’est vrai presque sûrement pour tous les entiers $A$ à la fois, et ce minorant tend vers $+\\infty$ avec $A$ : $\\overline X_n$ aussi. L’appareil ne dérive pas : c’est la moyenne.",
    }),
    nombre({
      id: "menteur-saut",
      points: 10,
      contexte: "Sur cent éclairs, un seul impact au-delà de $100$ km ajoute à lui seul plus de $1$ km à la moyenne.",
      question: "Quelle est la probabilité qu’au moins un éclair sur cent tombe au-delà de $100$ km ? Répondez au centième, ou par un calcul.",
      champ: probability(0.005),
      attendu: unLoin,
      pieges: [
        {
          valeur: loin,
          erreur: "C’est la probabilité pour un seul éclair. L’équipe en relève cent.",
        },
        {
          valeur: eclairs * loin,
          erreur: "Vous avez additionné cent probabilités. Avec deux cents éclairs, vous dépasseriez $1$. Passez par l’événement contraire.",
        },
        {
          valeur: 1 - unLoin,
          erreur: "C’est la probabilité qu’aucun éclair ne tombe aussi loin : l’événement contraire.",
        },
        {
          valeur: 1 - loin,
          erreur: "C’est la probabilité qu’un éclair donné tombe avant $100$ km. Il y en a cent, indépendants.",
        },
      ],
      indice: "Calculez d’abord la probabilité que les cent éclairs tombent tous avant $100$ km.",
      explication: "Le contraire de « au moins un éclair au-delà de $100$ km » est « tous avant $100$ km ». Un éclair tombe avant $100$ km avec la probabilité $\\dfrac{2}{\\pi}\\arctan 100\\approx 0{,}9936$. Les cent éclairs sont indépendants, donc ils y tombent tous avec la probabilité $0{,}9936^{100}\\approx 0{,}53$. La probabilité cherchée est $1-0{,}53\\approx 0{,}47$. De tels sauts sont normaux : ils ne prouvent aucun sabotage.",
    }),
    choix({
      id: "menteur-decision",
      points: 10,
      question: "Que recommandez-vous à la colonelle ?",
      propositions: [
        { texte: "Renoncer à la moyenne, et poster la patrouille sur une longueur de route qui voit une proportion choisie des éclairs." },
        {
          texte: "Débrancher l’appareil, qui a été saboté.",
          erreur: "Les relevés suivent exactement la loi du faisceau, sauts compris. Rien n’accuse l’appareil.",
        },
        {
          texte: "Relever cent fois plus d’éclairs avant de calculer la moyenne.",
          erreur: "Vous venez de voir vers quoi tend cette moyenne. Que feraient des mesures supplémentaires ?",
        },
        {
          texte: "Écarter les éclairs à plus de 10 km, puis faire la moyenne des autres.",
          erreur: "La moyenne se stabiliserait, mais sur une valeur fixée par votre seuil : un autre seuil donnerait une autre position. Et vous jetteriez des relevés exacts.",
        },
      ],
      explication: "L’appareil fonctionne, et davantage de mesures aggraveraient la dérive. Une proportion, elle, est la moyenne de variables qui valent $0$ ou $1$ : son espérance est finie et la loi des grands nombres s’applique. La moitié des éclairs tombe à moins de $1$ km, neuf sur dix à moins de $6{,}3$ km.",
    }),
  ],
};
