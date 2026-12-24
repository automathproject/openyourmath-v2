// Mission 4, la cible : couples de variables, du carré au demi-disque.
// Référence mathématique : exercice Hc8n.
import { number, random } from "../../../commun/engine/index.js";
import { choix, nombre } from "../etapes.js";

export const parametres = { demiCote: 1, rayon: 1, releve: 0.8 };
const { releve } = parametres;
export const couple = (x, y) =>
  y >= 0 && x * x + y * y <= 1 ? 2 / Math.PI : 0;
export const marginaleX = (x) =>
  Math.abs(x) <= 1 ? (2 / Math.PI) * Math.sqrt(1 - x * x) : 0;
export const marginaleY = (y) =>
  y >= 0 && y <= 1 ? (4 / Math.PI) * Math.sqrt(1 - y * y) : 0;

// Points uniformes dans le carré, puis dans le demi-disque par rejet.
export function simuler(graine, n = 600) {
  const r = random(graine);
  const tirer = () => {
    const x = 2 * r() - 1;
    return [x, 2 * r() - 1];
  };
  const carre = Array.from({ length: n }, tirer);
  const demi = [];
  while (demi.length < n) {
    const p = tirer();
    if (couple(...p)) demi.push(p);
  }
  const court = (points) =>
    points.map((p) => p.map((v) => Math.round(v * 1000) / 1000));
  return { carre: court(carre), demi: court(demi), releve };
}

const positive = {
  valid: (x) => Number.isFinite(x) && x >= 0,
};
export default {
  id: "cible",
  numero: 4,
  titre: "La cible",
  resume: "Deux capteurs localisent un véhicule inconnu. Ce que dit le premier renseigne-t-il sur le second ?",
  situation:
    "Un véhicule inconnu approche de l’itinéraire. Un capteur mesure sa position d’ouest en est, un autre sa position du sud au nord. Avant d’envoyer une patrouille, il faut savoir si une coordonnée renseigne sur l’autre.",
  modele: [
    "On note $X$ et $Y$ les deux coordonnées de la cible, en kilomètres. La route suit l’axe ouest-est, $y=0$.",
    "Premier relevé : la cible est uniforme dans le carré $[-1,1]\\times[-1,1]$.",
    "Second relevé, plus précis : la cible est au nord de la route, uniforme dans le demi-disque $x^2+y^2\\le 1$, $y\\ge 0$.",
  ],
  repliques: {
    ouverture: {
      qui: "La colonelle",
      texte: "Un capteur peut tomber en panne. Si je n’ai qu’une coordonnée, est-ce que je sais quelque chose de l’autre ?",
    },
    "demi-densite": {
      qui: "L’adjudante",
      texte: "Le second relevé vient d’arriver : la cible est au nord de la route, dans un demi-disque. Reprenons depuis le début.",
    },
    "demi-independance": {
      qui: "Le sergent",
      texte: "Covariance nulle : les deux coordonnées n’ont rien à voir.",
    },
    "demi-decision": {
      qui: "La colonelle",
      texte: "Le capteur nord-sud vient de lâcher. Jusqu’où dois-je envoyer la patrouille ?",
    },
  },
  piece: "Décorrélé ne veut pas dire indépendant.",
  trace: "une patrouille mal dirigée",
  bilans: [
    { seuil: 55, texte: "Une coordonnée, et vous réduisez la zone de recherche. La patrouille est en route." },
    { seuil: 30, texte: "La patrouille est en route. La prochaine fois, regardez la forme de la zone avant de multiplier." },
    { seuil: 0, texte: "La patrouille part avec la zone corrigée. Reprenez le demi-disque : à $X$ fixé, quelles valeurs de $Y$ restent possibles ?" },
  ],
  simuler,
  etapes: [
    nombre({
      id: "carre-densite",
      points: 10,
      question: "Premier relevé. Quelle est la valeur de la densité du couple $(X,Y)$ à l’intérieur du carré ?",
      champ: { ...number(0.001), ...positive },
      attendu: 1 / 4,
      pieges: [
        {
          valeur: 1,
          erreur: "Avec une densité égale à $1$, l’intégrale sur le carré vaudrait son aire. Combien vaut cette aire ?",
        },
        {
          valeur: 1 / 2,
          erreur: "C’est la densité d’une seule coordonnée, uniforme sur $[-1,1]$. On demande celle du couple, sur tout le carré.",
        },
        {
          valeur: 4,
          erreur: "C’est l’aire du carré. L’intégrale de la densité sur cette aire doit valoir $1$.",
        },
      ],
      indice: "La densité est constante sur le carré et son intégrale vaut $1$.",
      explication: "La cible est uniforme : la densité est une constante $c$ dans le carré, et $0$ en dehors. Son intégrale, $c$ fois l’aire du carré, doit valoir $1$. L’aire est $2\\times 2=4$, donc $c=\\dfrac14$.",
    }),
    choix({
      id: "carre-independance",
      points: 10,
      question: "Dans le carré, $X$ et $Y$ sont-elles indépendantes ?",
      propositions: [
        { texte: "Oui : la densité du couple est partout égale à $f_X(x)\\,f_Y(y)$." },
        {
          texte: "Oui : la cible est uniforme dans sa zone.",
          erreur: "La conclusion est juste, mais pas la raison : être uniforme dans une zone ne suffit pas. Il faut comparer la densité du couple avec les marginales.",
        },
        {
          texte: "Non : $X$ et $Y$ ont la même loi.",
          erreur: "Deux variables de même loi peuvent être indépendantes, comme deux lancers d’un même dé.",
        },
        {
          texte: "Non : les deux coordonnées décrivent la même cible.",
          erreur: "Mesurer le même objet ne crée pas forcément un lien. Si $X$ est connu, la loi de $Y$ change-t-elle dans le carré ?",
        },
      ],
      explication: "Pour $x\\in[-1,1]$, on intègre la densité du couple sur toutes les valeurs de $y$ : $f_X(x)=\\displaystyle\\int_{-1}^{1}\\dfrac14\\,dy=\\dfrac12$, et $f_X(x)=0$ ailleurs. De même pour $f_Y$. Dans le carré, $\\dfrac12\\times\\dfrac12=\\dfrac14$. En dehors, une marginale au moins est nulle, donc le produit aussi. La densité du couple est partout le produit des marginales : $X$ et $Y$ sont indépendantes.",
    }),
    nombre({
      id: "demi-densite",
      points: 10,
      question: "Second relevé. Quelle est la valeur de la densité du couple $(X,Y)$ à l’intérieur du demi-disque ? Donnez un calcul, ou une valeur au centième.",
      champ: { ...number(0.004), ...positive },
      attendu: 2 / Math.PI,
      pieges: [
        {
          valeur: 1 / Math.PI,
          erreur: "C’est la densité sur le disque entier. La même probabilité totale se concentre ici sur une aire deux fois plus petite.",
        },
        {
          valeur: Math.PI / 2,
          erreur: "C’est l’aire du demi-disque. L’intégrale de la densité sur cette aire doit valoir $1$.",
        },
        {
          valeur: 1 / 4,
          erreur: "C’est la densité sur le carré. La zone est plus petite : la même probabilité totale s’y concentre davantage.",
        },
        {
          valeur: 1 / 2,
          erreur: "Vous avez pris la moitié nord du carré, d’aire $2$. Le demi-disque n’en occupe qu’une partie.",
        },
      ],
      indice: "Procédez comme pour le carré, avec l’aire du demi-disque de rayon $1$.",
      solution: "$\\dfrac{2}{\\pi}\\approx 0{,}637$",
      explication: "Comme pour le carré, la densité est une constante $c$ dans la zone, et $c$ fois l’aire vaut $1$. Un disque de rayon $1$ a pour aire $\\pi$, donc le demi-disque a pour aire $\\dfrac{\\pi}{2}$ et $c=\\dfrac{2}{\\pi}$. En dehors, la densité est nulle.",
    }),
    choix({
      id: "demi-marginale",
      points: 10,
      question: "Dans le demi-disque, quelle est la densité marginale de $Y$ sur $[0,1]$ ?",
      propositions: [
        { texte: "$f_Y(y)=\\tfrac{4}{\\pi}\\sqrt{1-y^2}$" },
        {
          texte: "$f_Y(y)=1$",
          erreur: "La cible est uniforme dans le demi-disque, mais $Y$ seule ne l’est pas : une bande horizontale près de la route est plus longue qu’une bande près du sommet.",
        },
        {
          texte: "$f_Y(y)=\\tfrac{2}{\\pi}\\sqrt{1-y^2}$",
          erreur: "L’intégrale de votre formule sur $[0,1]$ vaut $\\tfrac{1}{2}$. À $y$ fixé, $x$ parcourt aussi la moitié ouest de la zone.",
        },
        {
          texte: "$f_Y(y)=2\\sqrt{1-y^2}$",
          erreur: "C’est la longueur de la bande à $y$ fixé. L’intégrale de votre formule vaut $\\tfrac{\\pi}{2}$ : il manque la densité du couple.",
        },
        {
          texte: "$f_Y(y)=\\tfrac{2}{\\pi}$",
          erreur: "C’est la densité du couple. Pour obtenir celle de $Y$, il faut l’intégrer sur toutes les valeurs possibles de $x$.",
        },
      ],
      explication: "La densité de $Y$ s’obtient en intégrant celle du couple sur toutes les valeurs de $x$. À $y$ fixé dans $[0,1]$, le point est dans la zone si $x^2\\le 1-y^2$. Donc $f_Y(y)=\\displaystyle\\int_{-\\sqrt{1-y^2}}^{\\sqrt{1-y^2}}\\dfrac{2}{\\pi}\\,dx=\\dfrac{4}{\\pi}\\sqrt{1-y^2}$. De même, à $x$ fixé, $y$ va de $0$ à $\\sqrt{1-x^2}$ : $f_X(x)=\\dfrac{2}{\\pi}\\sqrt{1-x^2}$ sur $[-1,1]$. Les deux lois sont différentes.",
    }),
    choix({
      id: "demi-covariance",
      points: 10,
      question: "Dans le demi-disque, que vaut la covariance de $X$ et $Y$ ?",
      propositions: [
        { texte: "Elle est nulle : la zone est symétrique entre l’ouest et l’est." },
        {
          texte: "Elle est nulle : $X$ et $Y$ sont indépendantes.",
          erreur: "La valeur est juste, mais vous utilisez une indépendance que personne n’a vérifiée. Cherchez un argument qui s’en passe.",
        },
        {
          texte: "Elle est positive : $Y$ est toujours positive, donc $\\mathrm{E}(Y)>0$.",
          erreur: "$\\mathrm{E}(Y)$ est bien positive, mais la covariance vaut $\\mathrm{E}(XY)-\\mathrm{E}(X)\\mathrm{E}(Y)$. Que vaut $\\mathrm{E}(X)$ ?",
        },
        {
          texte: "Elle est négative : quand la cible est loin à l’est, $Y$ est petite.",
          erreur: "C’est vrai à l’est, mais aussi à l’ouest, où $X$ est négative. Comparez les produits $xy$ aux points $(x,y)$ et $(-x,y)$.",
        },
      ],
      explication: "$X$ et $Y$ sont bornées : toutes ces espérances existent. La densité ne change pas quand on remplace $x$ par $-x$, donc $(-X,Y)$ a la même loi que $(X,Y)$. Ainsi $\\mathrm{E}(XY)=\\mathrm{E}(-XY)=-\\mathrm{E}(XY)$, d’où $\\mathrm{E}(XY)=0$. De même, $\\mathrm{E}(X)=0$. Donc $\\mathrm{Cov}(X,Y)=\\mathrm{E}(XY)-\\mathrm{E}(X)\\mathrm{E}(Y)=0$, sans même calculer $\\mathrm{E}(Y)$. $X$ et $Y$ sont décorrélées.",
    }),
    choix({
      id: "demi-independance",
      points: 10,
      question: "Dans le demi-disque, la densité du couple est-elle le produit des marginales ?",
      propositions: [
        { texte: "Non : le produit est positif en des points où la densité du couple est nulle." },
        {
          texte: "Oui : la covariance est nulle.",
          erreur: "L’indépendance entraîne une covariance nulle, mais la réciproque est fausse. Comparez les deux fonctions en un point proche d’un coin du carré.",
        },
        {
          texte: "Oui : la cible est uniforme, comme dans le carré.",
          erreur: "Dans le carré, le produit de deux constantes donnait une constante. Ici, les marginales dépendent de $x$ et de $y$.",
        },
        {
          texte: "Non : $X$ et $Y$ n’ont pas la même loi.",
          erreur: "La conclusion est juste, mais pas la raison : deux variables de lois différentes peuvent être indépendantes, comme les attentes de deux balises. Cherchez un point où les deux fonctions diffèrent.",
        },
      ],
      explication: "Prenons le point $(0{,}8\\,;\\,0{,}8)$. Comme $0{,}8^2+0{,}8^2=1{,}28>1$, il est hors de la zone : la densité du couple y est nulle. Pourtant $f_X(0{,}8)\\,f_Y(0{,}8)\\approx 0{,}292$. Un seul point ne suffirait pas à conclure, mais c’est vrai dans tout le coin : $\\mathrm{P}(X>0{,}8\\text{ et }Y>0{,}8)=0$, alors que $\\mathrm{P}(X>0{,}8)$ et $\\mathrm{P}(Y>0{,}8)$ sont strictement positives. $X$ et $Y$ ne sont donc pas indépendantes, bien que leur covariance soit nulle.",
    }),
    nombre({
      id: "demi-decision",
      points: 10,
      question: "Le capteur restant indique $X=0{,}8$ km. Jusqu’à quelle distance au nord de la route, $Y$ en kilomètres, faut-il chercher la cible dans le demi-disque ?",
      champ: { ...number(0.005), ...positive },
      unite: "km",
      attendu: Math.sqrt(1 - releve * releve),
      pieges: [
        {
          valeur: 1,
          erreur: "C’est la réponse quand on ne connaît pas $X$. Le point $(0{,}8\\,;\\,1)$ est-il dans le demi-disque ?",
        },
        {
          valeur: 1 - releve,
          erreur: "La contrainte est $X^2+Y^2\\le 1$, et non $|X|+Y\\le 1$. La cible pourrait échapper à la patrouille.",
        },
        {
          valeur: 1 - releve * releve,
          erreur: "Vous avez trouvé la plus grande valeur de $Y^2$. Il reste une étape.",
        },
      ],
      indice: "La cible est dans le demi-disque : $X^2+Y^2\\le 1$. Remplacez $X$ par sa valeur.",
      explication: "La cible est dans le demi-disque : $X^2+Y^2\\le 1$ et $Y\\ge 0$. Avec $X=0{,}8$, on a $Y^2\\le 1-0{,}8^2=0{,}36$, donc $0\\le Y\\le 0{,}6$. Connaître $X$ réduit la recherche de $1$ km à $0{,}6$ km. Dans le carré, la même information n’aurait rien réduit. Une covariance nulle ne suffisait donc pas à dire que $X$ n’apprend rien sur $Y$.",
    }),
  ],
};
