// Atelier 4, l’estimation d’une intégrale. Référence mathématique : exercice Ig7m.
import references from "../../exercices/references.json" with { type: "json" };
import { jugerDemiLargeur, jugerEstimateur } from "../jugement.js";
import { choix, formule } from "../types.js";

const { bornes } = references.integrale;
const W = "2racine(1+(1+2U)^3)";

export default {
  id: "integrale",
  titre: "Estimer une intégrale",
  ouverture: { qui: "La colonelle", texte: "Combien de véhicules entre la première et la troisième heure ? Je veux un nombre, et je veux savoir à combien près." },
  situation: {
    texte: [
      "Au poste de contrôle, le débit $x$ heures après l’ouverture est $h(x)=\\sqrt{1+x^3}$, en dizaines de véhicules par heure. Entre la première et la troisième heure, on attend donc $I=\\displaystyle\\int_1^3\\sqrt{1+x^3}\\,\\mathrm{d}x$ dizaines de véhicules.",
      "Aucune primitive de $h$ ne s’écrit avec les fonctions usuelles. On estime $I$ avec des nombres $U$, uniformes entre $0$ et $1$. Une autre méthode de calcul donne $I\\approx 6{,}23$ : elle sert ici à contrôler vos résultats.",
    ],
    h: "racine(1+x^3)",
    bornes,
  },
  etapes: [
    formule({
      id: "estimateur",
      titre: "Une variable d’espérance I",
      question: "À partir du nombre au hasard $U$, construisez une variable aléatoire $W$ dont l’espérance est exactement $I$. La moyenne de nombreux tirages de $W$ donnera alors une estimation de $I$.",
      variable: "U",
      saisie: { lettres: ["U"] },
      membre: "W=",
      juger: (x) =>
        jugerEstimateur(x, {
          reference: W,
          erreurs: [
            { formule: "racine(1+U^3)", message: "Vous calculez $h$ en des points situés entre $0$ et $1$. L’intégrale va de $1$ à $3$ : comment y placer les points ?" },
            { formule: "2racine(1+U^3)", message: "Le facteur $2$ est le bon, mais vos points restent entre $0$ et $1$. L’intégrale va de $1$ à $3$." },
            { formule: "racine(1+(1+2U)^3)", message: "Vos points sont bien placés. Mais la moyenne obtenue, $3{,}11$, est la hauteur moyenne de la courbe, pas l’aire. Que manque-t-il ?" },
            { formule: "racine(1+(1+2U)^3)/2", message: "Vos points sont bien placés. Mais la densité $\\frac12$ est déjà dans l’espérance, car $X$ est tirée uniformément sur $[1,3]$. Comment la compenser ?" },
            { formule: "3racine(1+(1+2U)^3)", message: "Vos points sont bien placés, mais le facteur ne va pas. Quelle est la longueur de l’intervalle $[1,3]$ ?" },
            { formule: "racine(1+(3U)^3)", message: "Vos points vont de $0$ à $3$. L’intégrale commence à $1$." },
            { formule: "2racine(1+(3U)^3)", message: "Le facteur $2$ est le bon, mais vos points vont de $0$ à $3$. L’intégrale commence à $1$." },
            { formule: "3racine(1+(3U)^3)", message: "Vous estimez l’intégrale entre $0$ et $3$. Celle de l’énoncé commence à $1$." },
            { formule: "2racine(1+(2U)^3)", message: "Vous estimez l’intégrale entre $0$ et $2$ : la longueur est bonne, pas le point de départ." },
            { formule: "2racine(1+(1+U)^3)", message: "Le facteur $2$ est le bon, mais vos points s’arrêtent à $2$. L’intégrale va jusqu’à $3$." },
            { formule: "racine(1+(1+U)^3)", message: "Vous estimez l’intégrale entre $1$ et $2$. Il faut aller jusqu’à $3$." },
            { formule: "2racine(1+(1+3U)^3)", message: "Vos points vont de $1$ à $4$. Il faut s’arrêter à $3$." },
            { formule: "1+2racine(1+U^3)", message: "C’est le point tiré qui doit passer de $[0,1]$ à $[1,3]$, avant de calculer $h$. Vous avez transformé la valeur de $h$." },
          ],
        }),
      correction: {
        formule: W,
        python: `# n tirages d’un seul coup
U = rand(n)
W = 2*sqrt(1 + (1 + 2*U)**3)
M = mean(W)`,
        texte: "$X=1+2U$ est uniforme sur $[1,3]$, de densité $\\frac12$. D’après le théorème de transfert, $\\mathrm{E}(h(X))=\\displaystyle\\int_1^3 h(x)\\,\\frac12\\,\\mathrm{d}x=\\frac I2$. On prend donc $W=2\\,h(1+2U)=2\\sqrt{1+(1+2U)^3}$ : son espérance est $I$. D’après la loi des grands nombres, la moyenne de $n$ tirages de $W$ converge vers $I$.",
      },
    }),
    formule({
      id: "intervalle",
      titre: "Intervalle de confiance",
      question: "On garde $W=2\\sqrt{1+(1+2U)^3}$. Sur $n$ tirages indépendants, on calcule la moyenne $M$ et l’écart type $S$ des valeurs obtenues. $M$ et $S$ sont aléatoires : une autre série de $n$ tirages donne d’autres valeurs. Écrivez la demi-largeur $e$ pour que l’intervalle $[M-e,\\,M+e]$ contienne $I$ environ $95$ fois sur $100$ quand $n$ est grand.",
      variable: "Sn",
      saisie: { lettres: ["S", "n"] },
      membre: "e=",
      juger: (x) =>
        jugerDemiLargeur(x, {
          signe: "Une demi-largeur est positive.",
          valeurs: "Vous avez encadré les valeurs de $W$, pas leur moyenne : l’intervalle contient toujours $I$, mais il ne se resserre pas quand $n$ grandit. Quel est l’écart type de $M$ ?",
          n: "Quand $n$ grandit, l’intervalle devient trop étroit et manque $I$. C’est la variance de $M$ qui est divisée par $n$ : que devient son écart type ?",
          variance: "Vous avez utilisé la variance $S^2$ au lieu de l’écart type $S$.",
          racine: "$S$ est déjà un écart type : il ne passe pas sous la racine.",
          68: "L’intervalle contient $I$ environ $68$ fois sur $100$ : vous avez pris un seul écart type de $M$. Combien en faut-il, avec une loi normale, pour atteindre $95$ % ?",
          90: "L’intervalle contient $I$ environ $90$ fois sur $100$. Les $5$ % de risque se partagent entre les deux côtés : quel quantile faut-il lire dans la table ?",
          double: "L’intervalle contient $I$ presque toujours. C’est sa largeur totale : on cherche la demi-largeur.",
        }),
      correction: {
        formule: "1,96S/√n",
        python: `# ddof=1 : division par n-1
S = std(W, ddof=1)
e = 1.96*S/sqrt(n)
print(M - e, M + e)`,
        texte: "D’après le théorème central limite, $\\dfrac{M-I}{\\sigma/\\sqrt n}$ suit à peu près la loi $\\mathcal N(0,1)$ pour $n$ grand, où $\\sigma$ est l’écart type de $W$. On remplace $\\sigma$, inconnu, par $S$, qui en est proche. Comme $\\Phi(1{,}96)\\approx 0{,}975$, on prend $e=1{,}96\\,\\dfrac{S}{\\sqrt n}$. Une fois les tirages faits, un intervalle contient $I$ ou ne le contient pas : les $95$ % décrivent la méthode, sur un grand nombre de séries. Pour $n=10$, on reste un peu en dessous, car $S$ est encore mal connu.",
      },
    }),
    choix({
      id: "rejet",
      titre: "Calcul simple ou rejet ?",
      question: "Avec la méthode du rejet, on tire $n$ points uniformes dans le rectangle $[1,3]\\times[0,\\sqrt{28}]$. On estime $I$ par l’aire du rectangle multipliée par la proportion de points sous la courbe. Pour un même $n$, ces estimations sont plus de deux fois plus dispersées que celles du calcul simple. Pourquoi ?",
      propositions: [
        { texte: "Pour un même $x$, le rejet remplace la valeur $h(x)$ par un tirage « dessous ou dessus » : il ajoute du hasard sans changer la moyenne." },
        { texte: "Le rejet se trompe en moyenne : il ignore la hauteur des points situés au-dessus de la courbe.", message: "Les deux histogrammes sont centrés sur $I$ : aucune méthode ne se trompe en moyenne. C’est la dispersion qui diffère." },
        { texte: "L’erreur du rejet diminue moins vite quand $n$ grandit.", message: "Dans le tableau, le rapport entre les deux écarts types reste à peu près le même pour tous les $n$ : les deux erreurs diminuent au même rythme." },
        { texte: "Le rejet utilise deux nombres au hasard par point : avec deux fois plus de points, il ferait aussi bien.", message: "Avec deux fois plus de points, l’écart type du rejet n’est divisé que par $\\sqrt 2\\approx 1{,}4$. Comparez avec le rapport du tableau." },
      ],
      correction: {
        texte: "Un point rapporte $R=2\\sqrt{28}$ s’il est sous la courbe, et $0$ sinon. Pour $x$ fixé, $R$ vaut en moyenne $2h(x)$ : c’est la valeur que le calcul simple utilise directement. Les deux méthodes ont donc la même moyenne, mais $\\mathrm{E}(R^2)=2\\sqrt{28}\\,I\\approx 65{,}9$, contre $\\mathrm{E}(W^2)=2\\displaystyle\\int_1^3(1+x^3)\\,\\mathrm{d}x=44$. En retranchant $I^2\\approx 38{,}8$, on trouve les variances $27{,}1$ et $5{,}2$. Pour la même précision, le rejet demande environ $5{,}2$ fois plus de points.",
      },
    }),
  ],
  cloture: { qui: "Le sergent", texte: "Moi, j’aurais lancé des points partout et compté. Avec autant de tirages, le calcul simple est plus précis. C’est noté." },
  bilan: "Sur papier et sans regarder les corrections : montrez que $\\mathrm{E}\\left(2\\sqrt{1+(1+2U)^3}\\right)=I$, puis donnez l’intervalle de confiance à $95$ % en citant le théorème utilisé. Une méthode comme celle des trapèzes serait ici bien plus précise : dans quel cas la méthode de Monte-Carlo devient-elle préférable ?",
};
