// Atelier 6, le point de largage. Référence mathématique : exercice Bx3m.
import references from "../../exercices/references.json" with { type: "json" };
import { jugerImpact, jugerRepartitionDistance } from "../jugement.js";
import { choix, formule } from "../types.js";

const { sigma, rayon } = references.largage;
const G = "1-exp(-r^2/3200)";
const X = "40racine(-2ln(U))cos(2πV)";

export default {
  id: "largage",
  titre: "Viser juste",
  ouverture: { qui: "La colonelle", texte: "Le poste isolé attend son colis. Tombera-t-il assez près du but ? Je veux une probabilité, pas un pronostic." },
  situation: {
    texte: [
      "Un colis est largué au-dessus d’un but. Au sol, il tombe à $X$ mètres vers l’est et $Y$ mètres vers le nord de ce but. Les écarts $X$ et $Y$ sont indépendants et suivent la même loi normale, d’espérance $0$ et d’écart type $\\sigma=40$ m.",
      "On note $D=\\sqrt{X^2+Y^2}$ la distance entre l’impact et le but. On cherche la probabilité que le colis tombe assez près, puis un moyen de simuler le largage.",
    ],
    sigma,
    rayon,
  },
  etapes: [
    formule({
      id: "distance",
      titre: "Distance au but",
      question: "Calculez $G(r)=\\mathrm{P}(D\\le r)$, la probabilité de tomber à moins de $r$ mètres du but, pour $r\\ge 0$.",
      variable: "r",
      saisie: { lettres: ["r"] },
      membre: "G(r)=",
      juger: (x) =>
        jugerRepartitionDistance(x, {
          attendue: G,
          erreurs: [
            { formule: "exp(-r^2/3200)", message: "C’est $\\mathrm{P}(D>r)$ : la probabilité de tomber plus loin que $r$. On cherche celle de l’événement contraire." },
            { formule: "1-exp(-r^2/1600)", message: "La forme est la bonne, mais votre probabilité est trop grande. Qu’est devenu le $2$ de $\\dfrac{x^2}{2\\sigma^2}$ ?" },
            { formule: "1-exp(-r^2/80)", message: "La forme est la bonne, mais votre courbe monte beaucoup trop vite. Est-ce l’écart type ou la variance qui figure dans l’exponentielle ?" },
            { formule: "1-exp(-r^2/2)", message: "C’est la réponse pour un écart type de $1$ m. Où intervient $\\sigma=40$ ?" },
            { formule: "1-exp(-r/40)", message: "C’est la fonction de répartition d’une loi exponentielle. Dans la densité du couple, c’est $x^2+y^2=r^2$ qui apparaît." },
            { formule: "1-exp(-r/3200)", message: "Dans la densité du couple, c’est $x^2+y^2=r^2$ qui apparaît, pas $r$." },
            { formule: "r/1600*exp(-r^2/3200)", message: "C’est la densité de $D$. Il reste à l’intégrer entre $0$ et $r$." },
            { formule: "exp(-r^2/3200)/(3200π)", message: "C’est la densité du couple $(X,Y)$ en un point situé à la distance $r$. Il faut l’intégrer sur tout le disque." },
            { formule: "r^2/3200", message: "Vous avez multiplié l’aire du disque par la densité au but : c’est juste pour $r$ petit seulement. La densité diminue quand on s’éloigne." },
          ],
        }),
      correction: {
        formule: G,
        texte: "Par indépendance, le couple $(X,Y)$ a pour densité $\\dfrac{1}{2\\pi\\sigma^2}e^{-\\frac{x^2+y^2}{2\\sigma^2}}$. En coordonnées polaires, $G(r)=\\displaystyle\\int_0^{2\\pi}\\!\\!\\int_0^r\\frac{1}{2\\pi\\sigma^2}e^{-\\frac{s^2}{2\\sigma^2}}s\\,\\mathrm{d}s\\,\\mathrm{d}\\theta=1-e^{-\\frac{r^2}{2\\sigma^2}}$, soit $1-e^{-r^2/3200}$ pour $\\sigma=40$.",
      },
    }),
    formule({
      id: "impact",
      titre: "Simuler l’impact",
      question: "L’ordinateur donne deux nombres $U$ et $V$, indépendants et uniformes entre $0$ et $1$. Écrivez une formule en $U$ et $V$ qui a la même loi que l’écart $X$. Idée : utilisez $U$ pour la distance $D$ et $V$ pour la direction, vue du but.",
      variable: "UV",
      saisie: { touches: ["calcul", "fonctions"], lettres: ["U", "V"] },
      membre: "X=",
      juger: (x) =>
        jugerImpact(x, {
          sigma,
          degres: "Ici, les angles sont en radians. Quel angle correspond à un tour complet ?",
          erreurs: [
            { formule: "racine(-2ln(U))cos(2πV)", message: "L’histogramme est bien celui d’une loi normale, mais d’écart type $1$. Où intervient $\\sigma=40$ ?" },
            { formule: "1600racine(-2ln(U))cos(2πV)", message: "L’histogramme est bien celui d’une loi normale, mais beaucoup trop étalé : vous avez multiplié par la variance." },
            { formule: "40racine(-ln(U))cos(2πV)", message: "La forme est la bonne, mais l’écart type vaut $28{,}3$ m au lieu de $40$. Reprenez l’équation $G(r)=U$ : il manque un facteur." },
            { formule: "racine(-80ln(U))cos(2πV)", message: "La forme est la bonne, pas l’écart type. Reprenez l’équation $G(r)=U$ : dans l’exponentielle, $r^2$ est divisé par $3200$." },
            { formule: "40racine(-2ln(U))", message: "C’est la distance $D$ au but, toujours positive. Il reste à la projeter sur l’axe ouest-est, avec un angle tiré au hasard." },
            { formule: "-80ln(U)cos(2πV)", message: "L’équation $G(r)=U$ donne $r^2$. Vous avez oublié de revenir à $r$." },
            { formule: "40cos(2πV)", message: "Tous vos impacts sont à $40$ m du but : seule la direction est tirée au hasard. Utilisez $U$ pour la distance." },
            { formule: "40racine(-2ln(U))cos(V)", message: "Votre angle reste entre $0$ et $1$ radian : tous les impacts tombent du même côté. Quel angle faut-il pour un tour complet ?" },
            { formule: "40racine(-2ln(U))cos(2πU)", message: "Vous utilisez le même nombre pour la distance et pour l’angle : la direction dépend alors de la distance. Il faut deux nombres indépendants." },
          ],
        }),
      correction: {
        formule: X,
        python: `# U n’est jamais nul
U = 1 - rand()
# second tirage, indépendant
V = rand()
X = 40*sqrt(-2*log(U))*cos(2*pi*V)
Y = 40*sqrt(-2*log(U))*sin(2*pi*V)`,
        texte: "Pour la distance, on résout $G(r)=1-U$, car $1-U$ est uniforme comme $U$ : $e^{-r^2/3200}=U$ donne $r=40\\sqrt{-2\\ln U}$. En coordonnées polaires, la densité du couple est le produit d’une fonction de $r$ et d’une constante : la direction est donc uniforme sur un tour et indépendante de la distance. On prend l’angle $2\\pi V$, puis on projette : $X=40\\sqrt{-2\\ln U}\\,\\cos(2\\pi V)$ et $Y=40\\sqrt{-2\\ln U}\\,\\sin(2\\pi V)$. C’est la méthode de Box-Müller.",
      },
    }),
    choix({
      id: "couple",
      titre: "Deux bons histogrammes ne suffisent pas",
      question: "L’équipe A calcule $X=40\\sqrt{-2\\ln U}\\,\\cos(2\\pi V)$ et $Y=40\\sqrt{-2\\ln U}\\,\\sin(2\\pi V)$. L’équipe B a écrit par erreur un cosinus dans les deux formules. Ses écarts $X$ et $Y$ suivent pourtant chacun la bonne loi normale. Pourquoi sa probabilité de tomber à moins de $60$ m du but est-elle fausse ?",
      propositions: [
        { texte: "Cette probabilité dépend de la loi du couple $(X,Y)$, que les lois de $X$ et de $Y$ prises séparément ne déterminent pas." },
        { texte: "Elle n’a pas fait assez de tirages : avec $n$ plus grand, elle trouverait la même valeur que l’équipe A.", message: "Regardez le tableau : quand $n$ grandit, l’intervalle de l’équipe B se resserre, mais autour d’une autre valeur. Plus de tirages ne corrigent pas une erreur de modèle." },
        { texte: "Ses impacts sont en moyenne plus loin du but : l’espérance de $X^2+Y^2$ est trop grande.", message: "Calculez : $\\mathrm{E}(X^2+Y^2)=\\mathrm{E}(X^2)+\\mathrm{E}(Y^2)=2\\times 40^2$ pour les deux équipes. L’erreur est ailleurs." },
        { texte: "Elle utilise le même $U$ pour $X$ et pour $Y$ : il faudrait un nouveau tirage pour chaque écart.", message: "L’équipe A utilise aussi le même $U$ pour ses deux écarts, et sa probabilité est juste. Comparez plutôt les deux nuages." },
      ],
      correction: {
        texte: "Pour l’équipe B, $Y=X$ : les impacts sont alignés, donc $D=\\sqrt2\\,|X|$ et $\\mathrm{P}(D\\le 60)=2\\,\\Phi\\left(\\frac{60}{40\\sqrt2}\\right)-1\\approx 0{,}711$. La bonne valeur est $G(60)=1-e^{-1{,}125}\\approx 0{,}675$. Pour l’équipe A, $X$ et $Y$ sont indépendants, bien que calculés avec les mêmes $U$ et $V$ : la densité du couple est le produit des deux densités. Un histogramme par variable ne contrôle pas ce lien ; un nuage de points le montre.",
      },
    }),
  ],
  cloture: { qui: "L’adjudante", texte: "Deux bons histogrammes, et pourtant un programme faux. Regardez toujours le couple." },
  bilan: "Sur papier et sans regarder les corrections : calculez $\\mathrm{P}(D\\le r)$ en coordonnées polaires, puis retrouvez les formules de Box-Müller. Si la zone à atteindre n’était plus un disque centré sur le but, quelle étape du calcul exact ne marcherait plus, et comment estimer quand même la probabilité, avec sa précision ?",
};
