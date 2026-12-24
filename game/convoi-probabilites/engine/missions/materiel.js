// Mission 10, l’état du matériel : approcher une loi binomiale par une loi de
// Poisson ou par une loi normale. Référence mathématique : exercice Bq5t.
import { integer, probability } from "../../../commun/engine/index.js";
import { choix, nombre } from "../etapes.js";
import { phi } from "./depart.js";

export const parametres = {
  balises: { n: 500, p: 0.004 },
  caisses: { n: 225, p: 0.2 },
  stock: 50,
  quantile: 1.645,
};
const { balises, caisses, stock, quantile } = parametres;
const lambda = balises.n * balises.p;
const moyenne = caisses.n * caisses.p;
const ecart = Math.sqrt(moyenne * (1 - caisses.p));

// Probabilités P(X = 0), …, P(X = fin), par récurrence.
export function binomiale({ n, p }, fin = n) {
  const v = [(1 - p) ** n];
  for (let k = 1; k <= fin; k++) v.push((v[k - 1] * (n - k + 1) * p) / (k * (1 - p)));
  return v;
}
export const cumul = (loi, k) => binomiale(loi, k).reduce((a, b) => a + b, 0);
const approche = (k) => phi((k + 0.5 - moyenne) / ecart);
const minimum = Math.ceil(moyenne + quantile * ecart - 0.5);

export default {
  id: "materiel",
  numero: 10,
  titre: "L’état du matériel",
  resume: "Balises en panne, caisses abîmées. Quelle approximation choisir, et combien de caisses de rechange emporter ?",
  situation:
    "Avant la dernière étape, il faut prévoir les pannes et les dégâts. Les calculs exacts sont longs : on cherche une bonne approximation pour chaque comptage.",
  modele: [
    "$500$ balises tombent en panne indépendamment, chacune avec la probabilité $0{,}004$. On note $N$ le nombre de pannes.",
    "$225$ caisses sont transportées. Chacune est abîmée avec la probabilité $0{,}2$, indépendamment des autres. On note $C$ le nombre de caisses abîmées.",
    "$N$ et $C$ suivent donc des lois binomiales.",
  ],
  repliques: {
    ouverture: {
      qui: "La colonelle",
      texte: "Dites-moi ce qui risque de casser, et ce qu’il faut emporter. La place est comptée.",
    },
    "materiel-rare": {
      qui: "Le sergent",
      texte: "Cinq cents balises, c’est beaucoup. Beaucoup d’essais, donc loi normale.",
    },
    "materiel-decision": {
      qui: "L’adjudante",
      texte: "Prenons-en une centaine, on sera tranquilles.",
    },
  },
  piece: "Une approximation a un domaine d’emploi.",
  trace: "des caisses mal comptées",
  bilans: [
    { seuil: 45, texte: "Le chargement est prêt, sans une caisse de trop. En route pour la dernière étape." },
    { seuil: 25, texte: "Le chargement est prêt. Revoyez ce qui sépare un événement rare d’un grand effectif avant de choisir une approximation." },
    { seuil: 0, texte: "J’ai fait charger la quantité corrigée. Reprenez l’espérance et la variance d’une loi binomiale, puis comparez-les à celles de l’approximation." },
  ],
  // Rien d’aléatoire ici : les approximations sont comparées aux valeurs exactes.
  simuler: () => ({
    balises: binomiale(balises, 7),
    caisses: binomiale(caisses, 70).slice(20),
    debut: 20,
    stock: minimum,
  }),
  etapes: [
    choix({
      id: "materiel-rare",
      points: 10,
      question: "Par quelle loi approcher celle de $N$, le nombre de balises en panne ?",
      propositions: [
        { texte: "La loi de Poisson de paramètre $2$." },
        {
          texte: "La loi de Poisson de paramètre $0{,}004$.",
          erreur: "$0{,}004$ est la probabilité de panne d’une seule balise. Combien de pannes attend-on en moyenne sur $500$ balises ?",
        },
        {
          texte: "La loi normale d’espérance $2$ et de variance $1{,}992$.",
          erreur: "Il y a beaucoup de balises, mais très peu de pannes. Cette loi normale donnerait une probabilité d’environ $8$ % à un nombre négatif de pannes.",
        },
        {
          texte: "La loi exponentielle d’espérance $2$.",
          erreur: "Une loi exponentielle mesure une durée. $N$ est un nombre entier de pannes.",
        },
      ],
      explication: "$N$ compte les pannes parmi $500$ balises indépendantes : il suit la loi binomiale de paramètres $n=500$ et $p=0{,}004$. $n$ est grand, $p$ est petit et $np=500\\times 0{,}004=2$ : la panne est un événement rare. La loi binomiale est alors proche de la loi de Poisson de même espérance, donc de paramètre $np=2$.",
    }),
    nombre({
      id: "materiel-aucune",
      points: 10,
      question: "Quelle est la probabilité qu’aucune balise ne tombe en panne ? Répondez au centième, ou par un calcul.",
      champ: probability(0.006),
      attendu: Math.exp(-lambda),
      pieges: [
        {
          valeur: 0.996,
          erreur: "C’est la probabilité qu’une balise donnée fonctionne. Il y en a $500$.",
        },
        {
          valeur: 1 - Math.exp(-lambda),
          erreur: "C’est la probabilité d’avoir au moins une panne : l’événement contraire.",
        },
        {
          valeur: 2 * Math.exp(-lambda),
          erreur: "C’est la probabilité d’avoir exactement une panne.",
        },
        {
          valeur: 0,
          erreur: "Deux pannes en moyenne n’empêchent pas une nuit sans aucune panne. Calculez $\\mathrm{P}(N=0)$ avec la loi de Poisson.",
        },
      ],
      indice: "Pour une loi de Poisson de paramètre $\\lambda$, $\\mathrm{P}(N=k)=e^{-\\lambda}\\,\\dfrac{\\lambda^k}{k!}$. Prenez $k=0$.",
      explication: "Pour une loi de Poisson de paramètre $2$, $\\mathrm{P}(N=k)=e^{-2}\\,\\dfrac{2^k}{k!}$. Avec $k=0$, $2^0=0!=1$, donc $\\mathrm{P}(N=0)\\approx e^{-2}\\approx 0{,}135$. Vérification : les $500$ balises, indépendantes, fonctionnent toutes avec la probabilité $0{,}996^{500}\\approx 0{,}135$. Les deux valeurs sont les mêmes au millième près.",
    }),
    choix({
      id: "materiel-nombreux",
      points: 10,
      question: "Par quelle loi approcher celle de $C$, le nombre de caisses abîmées ?",
      propositions: [
        { texte: "La loi normale d’espérance $45$ et d’écart type $6$." },
        {
          texte: "La loi normale d’espérance $45$ et d’écart type $36$.",
          erreur: "$36$ est la variance. Avec un tel écart type, un nombre négatif de caisses abîmées serait plausible.",
        },
        {
          texte: "La loi de Poisson de paramètre $45$.",
          erreur: "Elle a la bonne espérance, mais une caisse abîmée n’est pas un événement rare : $p=0{,}2$. Comparez la variance de cette loi à celle de $C$.",
        },
        {
          texte: "La loi normale d’espérance $45$ et de variance $45$.",
          erreur: "Vous avez pris la variance d’une loi de Poisson. Pour une loi binomiale, la variance est $np(1-p)$.",
        },
      ],
      explication: "$C$ suit la loi binomiale de paramètres $n=225$ et $p=0{,}2$. Donc $\\mathrm{E}(C)=np=45$ et $\\mathrm{V}(C)=np(1-p)=45\\times 0{,}8=36$, soit un écart type de $\\sqrt{36}=6$. $np=45$ et $n(1-p)=180$ sont grands : d’après le théorème de Moivre-Laplace, $C$ est proche d’une loi normale de mêmes espérance et variance.",
    }),
    nombre({
      id: "materiel-stock",
      points: 10,
      contexte: "On note $\\Phi$ la fonction de répartition de la loi normale centrée réduite. La table donne $\\Phi(0{,}15)=0{,}560$, $\\Phi(0{,}83)=0{,}797$ et $\\Phi(0{,}92)=0{,}821$.",
      question: "Quelle est la probabilité que $50$ caisses de rechange suffisent ? Appliquez la correction de continuité et répondez avec trois décimales.",
      champ: probability(0.002),
      attendu: approche(stock),
      pieges: [
        {
          valeur: phi((stock - moyenne) / ecart),
          erreur: "Vous avez oublié la correction de continuité. $C$ est un nombre entier : jusqu’où s’étend la case de la valeur $50$ ?",
        },
        {
          valeur: phi((stock + 0.5 - moyenne) / 36),
          erreur: "Vous avez divisé par la variance. Pour centrer et réduire, on divise par l’écart type.",
        },
        {
          valeur: 1 - approche(stock),
          erreur: "C’est la probabilité que le stock ne suffise pas : l’événement contraire.",
        },
        {
          valeur: phi((stock - 0.5 - moyenne) / ecart),
          erreur: "Vous avez corrigé dans l’autre sens. La valeur $50$ fait partie des cas favorables : il faut garder toute sa case.",
        },
      ],
      indice: "Écrivez $\\mathrm{P}(C\\le 50)\\approx \\mathrm{P}(Z'\\le 50{,}5)$, où $Z'$ est la variable normale, puis centrez et réduisez.",
      explication: "Le stock suffit si $C\\le 50$. $C$ est un entier, donc $C\\le 50$ équivaut à $C\\le 50{,}5$. On prend $50{,}5$, à mi-chemin entre $50$ et $51$ : c’est la correction de continuité. On centre et on réduit : $\\mathrm{P}(C\\le 50)\\approx\\Phi\\left(\\dfrac{50{,}5-45}{6}\\right)\\approx\\Phi(0{,}92)\\approx 0{,}821$. La valeur exacte est $0{,}821$. Sans la correction, on trouvait $0{,}797$.",
    }),
    nombre({
      id: "materiel-decision",
      points: 20,
      contexte: "Avec $50$ caisses de rechange, le stock manquerait près d’une fois sur cinq. On rappelle que $\\Phi(1{,}282)=0{,}90$, $\\Phi(1{,}645)=0{,}95$ et $\\Phi(1{,}960)=0{,}975$.",
      question: "Combien de caisses de rechange faut-il emporter, au minimum, pour que le stock suffise dans au moins $95$ % des cas ?",
      champ: { ...integer(), valid: (x) => Number.isFinite(x) && x >= 0 },
      unite: "caisses",
      attendu: minimum,
      pieges: [
        {
          valeur: 54,
          erreur: "Presque. Vous avez arrondi vers le bas : avec $54$ caisses, le stock ne suffit que dans $94$ % des cas.",
        },
        {
          valeur: 57,
          erreur: "Vous avez pris $1{,}960$, le quantile qui laisse $2{,}5$ % de chaque côté. Ici, seul un stock trop petit pose problème.",
        },
        {
          valeur: 53,
          erreur: "Avec $1{,}282$, le stock ne suffit que dans $90$ % des cas environ.",
        },
        {
          valeur: 47,
          erreur: "$1{,}645$ se compte en écarts types, pas en caisses.",
        },
        {
          valeur: 45,
          erreur: "C’est le nombre moyen de caisses abîmées. Le stock manquerait presque une fois sur deux.",
        },
        {
          valeur: 105,
          erreur: "Vous avez multiplié par la variance. Il faut l’écart type.",
        },
        {
          valeur: 104,
          erreur: "Vous avez multiplié par la variance, puis arrondi vers le bas. Il faut l’écart type.",
        },
      ],
      autre(x) {
        if (!Number.isInteger(x)) return "On demande un nombre entier de caisses.";
        if (x > caisses.n) return "Il n’y a que $225$ caisses en tout.";
        const c = 100 * cumul(caisses, x);
        const taux = c > 99.9 ? "presque toujours" : c < 0.1 ? "presque jamais" : `dans ${c.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} % des cas`;
        return x < minimum
          ? `Trop peu : le stock suffirait ${taux}.`
          : `Le stock suffirait ${taux}, mais avec des caisses en trop. La place est comptée.`;
      },
      explication: "Avec $k$ caisses, le stock suffit si $C\\le k$. On veut $\\mathrm{P}(C\\le k)\\ge 0{,}95$, soit, avec la correction de continuité, $\\Phi\\left(\\dfrac{k+0{,}5-45}{6}\\right)\\ge 0{,}95$. $\\Phi$ est croissante et $\\Phi(1{,}645)=0{,}95$ : il faut $\\dfrac{k+0{,}5-45}{6}\\ge 1{,}645$, soit $k\\ge 54{,}37$. $k$ est entier : $55$ caisses. Les valeurs exactes le confirment : le stock suffit dans $94{,}1$ % des cas avec $54$ caisses, et dans $95{,}7$ % avec $55$.",
    }),
  ],
};
