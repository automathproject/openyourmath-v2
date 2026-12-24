// Mission 6, le simulateur : inversion d’une fonction de répartition avec saut,
// d’une loi à densité, puis point uniforme dans un demi-disque. Les lois sont
// celles des missions 2, 3 et 4. Référence mathématique : exercice Nw2k.
import { probability, random } from "../../../commun/engine/index.js";
import { choix, nombre } from "../etapes.js";

export const parametres = { libre: 0.4, attente: 10, rayon: 0.5 };
const { libre, attente, rayon } = parametres;
const TIRAGES = 500;

const arrondi = (x) => Math.round(1000 * x) / 1000;
const polaire = (r, angle) => [r * Math.cos(angle), r * Math.sin(angle)];
export function tirages(tirage, n = TIRAGES, graine = "apercu") {
  const r = random(graine);
  return Array.from({ length: n }, () => tirage(r(), r()));
}
// Ce que produit la formule d’une proposition. Seules les propositions qui
// portent un tirage ont un aperçu.
const apercu = (type) => ({ tirage }) => {
  if (!tirage) return;
  const v = tirages(tirage);
  return {
    type,
    valeurs: type === "points" ? v.map((p) => p.map(arrondi)) : v.map(arrondi).sort((a, b) => a - b),
  };
};
const juste = (u, v) => polaire(Math.sqrt(u), Math.PI * v);
const sergent = (u, v) => polaire(u, Math.PI * v);

export default {
  id: "simulateur",
  numero: 6,
  apres: [2, 3, 4],
  titre: "Le simulateur",
  resume: "Rejouer la nuit sur ordinateur, à partir d’un simple générateur de nombres entre 0 et 1.",
  situation:
    "Avant de partir, l’équipe veut rejouer la nuit sur ordinateur. Il faut une formule de tirage pour l’attente au barrage, pour l’impact du faisceau et pour la position de la cible.",
  modele: [
    "Le générateur fournit $U$ et $V$, indépendantes et uniformes sur $]0,1[$.",
    "Attente au barrage : la voie est libre avec la probabilité $0{,}4$. Sinon, l’attente suit une loi exponentielle de moyenne $10$ minutes.",
    "Faisceau : son angle est uniforme sur $\\left]0,\\frac{\\pi}{2}\\right[$, et l’impact est à la distance $X=\\tan\\Theta$, en kilomètres.",
    "Cible : elle est uniforme dans le demi-disque $x^2+y^2\\le 1$, $y\\ge 0$, en kilomètres.",
  ],
  repliques: {
    ouverture: {
      qui: "La colonelle",
      texte: "Je veux voir mille nuits avant de risquer celle-ci. Encore faut-il que ce soient les bonnes.",
    },
    "simulateur-rayon": {
      qui: "Le sergent",
      texte: "Pour un point au hasard dans le demi-disque, je tire l’angle et le rayon uniformément.",
    },
    "simulateur-couple": {
      qui: "Le sergent",
      texte: "Un seul tirage pour le rayon et pour l’angle. On ira deux fois plus vite.",
    },
  },
  piece: "Mon simulateur ne vaut que ce que vaut sa loi.",
  trace: "une répétition faussée",
  bilans: [
    { seuil: 45, texte: "Vos mille nuits ressemblent à la vraie. On peut s’en servir pour décider." },
    { seuil: 25, texte: "Le simulateur est corrigé. Reprenez la méthode d’inversion : on résout $F(t)=U$, on n’applique pas $F$." },
    { seuil: 0, texte: "J’ai fait corriger le simulateur. Refaites chaque formule en partant de la fonction de répartition." },
  ],
  simuler: (graine) => ({
    juste: tirages(juste, TIRAGES, graine).map((p) => p.map(arrondi)),
    sergent: tirages(sergent, TIRAGES, graine).map((p) => p.map(arrondi)),
  }),
  etapes: [
    choix({
      id: "simulateur-attente",
      points: 20,
      contexte: "On rappelle la fonction de répartition de l’attente $T$ : $F(t)=0$ pour $t<0$, et $F(t)=1-0{,}6\\,e^{-t/10}$ pour $t\\ge 0$.",
      question: "Quelle formule simule l’attente au barrage ?",
      apercu: apercu("attentes"),
      propositions: [
        {
          texte: "$0$ si $U\\le 0{,}4$, sinon $-10\\ln\\dfrac{1-U}{0{,}6}$",
          tirage: (u) => (u <= libre ? 0 : -attente * Math.log((1 - u) / (1 - libre))),
        },
        {
          texte: "$-10\\ln\\dfrac{1-U}{0{,}6}$",
          tirage: (u) => -attente * Math.log((1 - u) / (1 - libre)),
          erreur: "Essayez $U=0{,}1$ : l’attente serait négative. Que doit donner le simulateur quand la voie est libre ?",
        },
        {
          texte: "$0$ si $U\\le 0{,}4$, sinon $-10\\ln(1-U)$",
          tirage: (u) => (u <= libre ? 0 : -attente * Math.log(1 - u)),
          erreur: "Quand la voie est fermée, votre attente dépasse toujours $5$ minutes. Sachant $U>0{,}4$, la variable $1-U$ n’est plus uniforme sur $]0,1[$ : sur quel intervalle l’est-elle ?",
        },
        {
          texte: "$1-0{,}6\\,e^{-U/10}$",
          tirage: (u) => 1 - (1 - libre) * Math.exp(-u / attente),
          erreur: "Vous avez calculé $F(U)$. Toutes vos attentes durent entre $0{,}40$ et $0{,}46$ minute. Il faut chercher $t$ à partir de $U$.",
        },
      ],
      explication: "On cherche une formule $G(U)$ telle que $\\mathrm{P}(G(U)\\le t)=F(t)$. $U$ est uniforme, donc $\\mathrm{P}(U\\le F(t))=F(t)$ : il suffit que $G(U)\\le t$ équivaille à $U\\le F(t)$. $F$ saute de $0$ à $0{,}4$ en $t=0$ : tous les $U\\le 0{,}4$ donnent une attente nulle. Pour $U>0{,}4$, on résout $F(t)=U$ : $e^{-t/10}=\\dfrac{1-U}{0{,}6}$, d’où $t=-10\\ln\\dfrac{1-U}{0{,}6}$.",
    }),
    choix({
      id: "simulateur-impact",
      points: 10,
      question: "Quelle formule simule l’impact $X$ du faisceau ?",
      apercu: apercu("impacts"),
      propositions: [
        { texte: "$\\tan\\left(\\dfrac{\\pi U}{2}\\right)$", tirage: (u) => Math.tan((Math.PI * u) / 2) },
        {
          texte: "$\\dfrac{2}{\\pi}\\arctan U$",
          tirage: (u) => (2 / Math.PI) * Math.atan(u),
          erreur: "Vous avez appliqué à $U$ la fonction de répartition de $X$. Aucun impact ne dépasserait $500$ mètres.",
        },
        {
          texte: "$\\tan U$",
          tirage: (u) => Math.tan(u),
          erreur: "Votre angle reste entre $0$ et $1$ radian. Quel intervalle l’angle doit-il parcourir ?",
        },
        {
          texte: "$\\dfrac{\\pi U}{2}$",
          tirage: (u) => (Math.PI * u) / 2,
          erreur: "Vous simulez l’angle du faisceau, pas l’endroit où il touche la route.",
        },
      ],
      explication: "$\\dfrac{\\pi U}{2}$ est uniforme sur $\\left]0,\\frac{\\pi}{2}\\right[$, comme l’angle $\\Theta$. Sa tangente a donc la même loi que $X=\\tan\\Theta$. La méthode de l’étape précédente donne la même formule : ici $F(x)=\\dfrac{2}{\\pi}\\arctan x$, et $F(x)=U$ équivaut à $x=\\tan\\left(\\dfrac{\\pi U}{2}\\right)$.",
    }),
    nombre({
      id: "simulateur-proche",
      points: 10,
      contexte: "On repère maintenant la cible par sa distance $R$ au centre et par son angle.",
      question: "Quelle est la probabilité que la cible soit à moins de $500$ mètres du centre ? Répondez au centième, ou par un calcul.",
      champ: probability(0.005),
      attendu: rayon ** 2,
      pieges: [
        {
          valeur: 0.5,
          erreur: "$500$ mètres est la moitié du rayon, pas la moitié de la surface. Comparez les aires.",
        },
        {
          valeur: 0.125,
          erreur: "Vous avez divisé par l’aire du disque entier. La cible est dans un demi-disque.",
        },
        {
          valeur: Math.PI / 8,
          erreur: "C’est l’aire de la zone proche. Pour une probabilité, il faut la diviser par l’aire du demi-disque.",
        },
        {
          valeur: 0.75,
          erreur: "C’est la probabilité que la cible soit à plus de $500$ mètres : l’événement contraire.",
        },
      ],
      indice: "La cible est uniforme : la probabilité d’une zone est son aire, divisée par celle du demi-disque.",
      explication: "La cible est uniforme : la probabilité d’une zone est son aire, divisée par l’aire totale. À moins de $500$ m du centre, la zone est un demi-disque de rayon $0{,}5$, d’aire $\\dfrac{\\pi}{2}\\times 0{,}5^2$. L’aire totale est $\\dfrac{\\pi}{2}$. Leur rapport est $0{,}5^2=0{,}25$. Plus généralement, $\\mathrm{P}(R\\le r)=r^2$ pour $0\\le r\\le 1$.",
    }),
    choix({
      id: "simulateur-rayon",
      points: 10,
      contexte: "L’angle de la cible est simulé par $\\pi V$.",
      question: "Quelle formule simule sa distance $R$ au centre ?",
      apercu: apercu("points"),
      propositions: [
        { texte: "$\\sqrt U$", tirage: juste },
        {
          texte: "$U$",
          tirage: sergent,
          erreur: "Avec cette formule, une cible sur deux serait à moins de $500$ mètres. Comparez avec l’étape précédente.",
        },
        {
          texte: "$U^2$",
          tirage: (u, v) => polaire(u * u, Math.PI * v),
          erreur: "Vous avez calculé $F_R(U)$, où $F_R$ est la fonction de répartition de $R$. Les points s’entassent au centre. Il faut résoudre $F_R(r)=U$.",
        },
        {
          texte: "$2U$",
          tirage: (u, v) => polaire(2 * u, Math.PI * v),
          erreur: "$2r$ est la densité de $R$, pas une formule de tirage. La moitié des cibles sortirait du demi-disque.",
        },
      ],
      explication: "Le rapport d’aires de l’étape précédente donne $\\mathrm{P}(R\\le r)=r^2$ pour $0\\le r\\le 1$. On cherche une formule qui a cette fonction de répartition. Or $\\mathrm{P}(\\sqrt U\\le r)=\\mathrm{P}(U\\le r^2)=r^2$, car $U$ est uniforme : $\\sqrt U$ a la même loi que $R$. La racine éloigne les points du centre, car une couronne lointaine a plus de surface qu’une couronne proche.",
    }),
    choix({
      id: "simulateur-couple",
      points: 10,
      contexte: "Le sergent propose $R=\\sqrt U$ et un angle $\\pi U$, avec le même $U$.",
      question: "Que produit son simulateur ?",
      apercu: apercu("points"),
      propositions: [
        {
          texte: "Des points tous situés sur une même courbe.",
          tirage: (u) => polaire(Math.sqrt(u), Math.PI * u),
        },
        {
          texte: "Des points uniformes, car le rayon et l’angle ont chacun la bonne loi.",
          erreur: "Chacun a bien la bonne loi, mais cela ne donne pas la loi du couple. Si vous connaissez l’angle, que savez-vous du rayon ?",
        },
        {
          texte: "Des points entassés au centre, car le rayon n’a plus la bonne loi.",
          erreur: "Le rayon est toujours $\\sqrt U$ : sa loi n’a pas changé. Regardez plutôt ce qui le lie à l’angle.",
        },
        {
          texte: "Des points hors du demi-disque.",
          erreur: "Le rayon reste entre $0$ et $1$, et l’angle entre $0$ et $\\pi$. Aucun point ne sort.",
        },
      ],
      explication: "L’angle vaut $\\pi U$, donc $U$ est l’angle divisé par $\\pi$, et $R=\\sqrt U$ s’en déduit : à chaque angle correspond un seul rayon. Les points sont tous sur une courbe, d’aire nulle, alors qu’un point uniforme n’y tombe qu’avec la probabilité $0$. Le rayon et l’angle ont pourtant chacun la bonne loi : c’est leur indépendance qui manque. Il faut deux tirages pour la cible, donc quatre par nuit simulée avec l’attente et l’impact.",
    }),
  ],
};
