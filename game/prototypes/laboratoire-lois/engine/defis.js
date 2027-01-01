// Un défi facultatif à la fin de chaque atelier : 10 points à part, sans la loi visée à l’écran.
// Références : dernière question de l’exercice de chaque atelier. Contient les solutions.
import { jugerAntithetique, jugerLimite, jugerLoi, jugerPreferentiel, jugerReussite } from "./jugement.js";
import { choix, formule } from "./types.js";

const defi = (etape) => ({ ...etape, defi: true });
const passage = 1 - Math.exp(-2);

export const defis = {
  premieres: defi(formule({
    id: "dernier",
    titre: "Le dernier arrivé",
    question: "Deux convois arrivent indépendamment l’un de l’autre, chacun à une heure uniforme sur $[15,40]$. On note $X$ l’heure d’arrivée du dernier des deux, en minutes après 8\u00a0h. Écrivez une formule qui a la même loi que $X$, avec un seul tirage $U$.",
    variable: "U",
    saisie: { lettres: ["U"] },
    membre: "X=",
    juger: (x) =>
      jugerLoi(x, {
        repartition: (t) => Math.min(1, Math.max(0, (t - 15) / 25)) ** 2,
        erreurs: [
          { formule: "15+25U", message: "C’est l’heure d’arrivée d’un seul convoi. Le dernier des deux arrive en général plus tard." },
          { formule: "15+25U^2", message: "Vos heures sont trop tôt : vous avez élevé $U$ au carré. Pour isoler $x$ dans votre équation, quelle opération faut-il faire ?" },
          { formule: "15+25(1-racine(U))", message: "C’est la loi de l’heure du premier arrivé. On cherche celle du dernier." },
        ],
        sinon: (v) =>
          v[0] < 14.9 || v.at(-1) > 40.1
            ? "Certaines de vos heures sortent de $[15,40]$."
            : "Vos heures restent dans $[15,40]$, mais elles n’ont pas la bonne loi. À quelle condition le dernier convoi est-il arrivé avant l’instant $x$ ?",
      }),
    correction: {
      formule: "15+25racine(U)",
      python: `U = rand()
X = 15 + 25*sqrt(U)`,
      texte: "Le dernier est arrivé avant $x$ quand les deux le sont. Par indépendance, pour $x\\in[15,40]$, $\\mathrm{P}(X\\le x)=\\left(\\frac{x-15}{25}\\right)^2$. On résout $\\left(\\frac{x-15}{25}\\right)^2=U$ : $x=15+25\\sqrt U$. Un seul tirage suffit donc à simuler le maximum de deux variables.",
    },
  })),

  attente: defi(formule({
    id: "sachant",
    titre: "Une minute au plus",
    question: "On ne s’intéresse qu’aux attentes d’une minute au plus. Écrivez une formule en $U$ qui a la loi de $T$ sachant que $T\\le 1$. Aucun tirage ne doit être rejeté : chaque valeur de $U$ donne une attente entre $0$ et $1$.",
    variable: "U",
    saisie: { lettres: ["U"] },
    membre: "T=",
    juger: (x) =>
      jugerLoi(x, {
        repartition: (t) => Math.min(1, Math.max(0, (1 - Math.exp(-2 * t)) / passage)),
        erreurs: [
          { formule: "-ln(1-U)/2", message: "C’est la loi de $T$ sans condition : certaines attentes dépassent $1$ min." },
          { formule: "U", message: "Vos attentes sont bien entre $0$ et $1$, mais uniformes : les courtes devraient être plus fréquentes que les longues." },
          { formule: "(1-exp(-2U))/(1-exp(-2))", message: "Vous avez appliqué la fonction de répartition à $U$. Il faut faire l’inverse : résoudre une équation d’inconnue $t$." },
          { formule: "1-exp(-2U)", message: "Vous avez appliqué $F$ à $U$. Il faut résoudre une équation d’inconnue $t$, avec la loi conditionnelle." },
          { formule: "-ln(1-exp(-2)U)/2", message: "Aucune de vos attentes ne dépasse $0{,}08$ min. Avez-vous divisé par $\\mathrm P(T\\le 1)$ ou par $\\mathrm P(T>1)$ ?" },
          { formule: "-(1-exp(-2))ln(1-U)/2", message: "Vous avez réduit toutes les attentes dans la même proportion : certaines dépassent encore $1$ min. C’est la fonction de répartition qui change." },
          { formule: "-ln(1-(1-exp(-2))U)", message: "Vos attentes vont jusqu’à $2$ min. Vérifiez comment vous avez isolé $t$ à la fin du calcul." },
        ],
        sinon: (v) =>
          v[0] < -0.001
            ? "Certaines de vos attentes sont négatives."
            : v.at(-1) > 1.001
              ? "Certaines de vos attentes dépassent $1$ min."
              : "Vos attentes sont bien entre $0$ et $1$, mais elles n’ont pas la bonne loi. Écrivez $\\mathrm P(T\\le t\\mid T\\le 1)$ comme un quotient.",
      }),
    correction: {
      formule: "-ln(1-(1-exp(-2))U)/2",
      python: `U = rand()
T = -log(1 - (1 - exp(-2))*U)/2`,
      texte: "Pour $t\\in[0,1]$, $\\mathrm P(T\\le t\\mid T\\le 1)=\\dfrac{\\mathrm P(T\\le t)}{\\mathrm P(T\\le 1)}=\\dfrac{1-e^{-2t}}{1-e^{-2}}$. On résout $1-e^{-2t}=(1-e^{-2})\\,U$ : $t=-\\frac12\\ln\\left(1-(1-e^{-2})\\,U\\right)$. Refaire le tirage tant que l’attente dépasse $1$ donnerait la même loi, avec plus de tirages.",
    },
  })),

  moyenne: defi(formule({
    id: "maximum",
    titre: "La plus longue attente",
    question: "On note $L_n$ la plus longue des $n$ attentes $T_1,\\dots,T_n$. Quand $n$ tend vers $+\\infty$, la variable $2L_n-\\ln n$ converge en loi. Donnez la fonction de répartition $H$ de la loi limite, pour $x\\in\\mathbb{R}$.",
    variable: "x",
    saisie: { lettres: ["x"] },
    membre: "H(x)=",
    juger: (x) =>
      jugerLimite(x, {
        attendue: "exp(-exp(-x))",
        erreurs: [
          { formule: "exp(-x)", message: "Votre formule dépasse $1$ quand $x<0$ : ce n’est pas une probabilité. Avez-vous tenu compte des $n$ attentes avant de passer à la limite ?" },
          { formule: "1-exp(-x)", message: "C’est la fonction de répartition d’une seule attente, de paramètre $1$. Combien d’attentes doivent rester sous la valeur choisie ?" },
          { formule: "1-exp(-2x)", message: "C’est la fonction de répartition d’une seule attente. Combien d’attentes doivent rester sous la valeur choisie ?" },
          { formule: "1-exp(-exp(-x))", message: "Votre formule diminue quand $x$ augmente : c’est la probabilité de l’événement contraire." },
          { formule: "exp(-exp(-2x))", message: "La forme est la bonne, mais il reste un facteur $2$ de trop. Est-ce $L_n$ ou $2L_n-\\ln n$ que vous comparez à $x$ ?" },
          { formule: "exp(-exp(x))", message: "Votre formule diminue quand $x$ augmente. Reprenez les signes." },
          { formule: "exp(exp(-x))", message: "Votre formule dépasse $1$. Reprenez les signes." },
        ],
      }),
    correction: {
      formule: "exp(-exp(-x))",
      texte: "$L_n\\le s$ quand les $n$ attentes le sont : $\\mathrm P(L_n\\le s)=(1-e^{-2s})^n$ pour $s\\ge 0$. Avec $s=\\frac{x+\\ln n}{2}$, positif dès que $n\\ge e^{-x}$, $\\mathrm P(2L_n-\\ln n\\le x)=\\left(1-\\frac{e^{-x}}{n}\\right)^n$, qui tend vers $e^{-e^{-x}}$. Cette limite est continue, croissante, et va de $0$ à $1$ : c’est la fonction de répartition de la loi de Gumbel. Elle n’est pas normale : le théorème central limite parle de sommes, pas de maximums.",
    },
  })),

  integrale: defi(formule({
    id: "antithetique",
    titre: "Moins de hasard",
    question: "La variable $1-U$ est uniforme, comme $U$ : un même tirage peut donc servir deux fois. Construisez avec $U$ et $1-U$ une variable $A$ d’espérance $I$, dont l’écart type est au moins cinq fois plus petit que celui de $W=2\\,h(1+2U)$.",
    variable: "U",
    saisie: { lettres: ["U"] },
    membre: "A=",
    juger: (x) =>
      jugerAntithetique(x, {
        reference: "2racine(1+(1+2U)^3)",
        gain: 5,
        erreurs: [
          { formule: "2racine(1+(1+2U)^3)+2racine(1+(3-2U)^3)", message: "Vos deux termes ont chacun pour espérance $I$ : leur somme a donc pour espérance $2I$." },
          { formule: "2racine(1+(1+2U)^3)-2racine(1+(3-2U)^3)", message: "Vos deux termes ont la même espérance : leur différence a donc une espérance nulle." },
          { formule: "(racine(1+(1+2U)^3)+racine(1+(3-2U)^3))/2", message: "Vous obtenez la hauteur moyenne de la courbe, pas l’aire. Que manque-t-il ?" },
        ],
      }),
    correction: {
      formule: "racine(1+(1+2U)^3)+racine(1+(3-2U)^3)",
      python: `# n tirages d’un seul coup
U = rand(n)
A = sqrt(1 + (1 + 2*U)**3) + sqrt(1 + (3 - 2*U)**3)
M = mean(A)`,
      texte: "$2\\,h(1+2U)$ et $2\\,h(1+2(1-U))=2\\,h(3-2U)$ ont la même espérance $I$, donc leur moyenne $A=h(1+2U)+h(3-2U)$ aussi. Comme $h$ est croissante, l’une est trop grande quand l’autre est trop petite : les erreurs se compensent. L’écart type passe de $2{,}28$ à $0{,}21$. Pour le même nombre de calculs de $h$, la variance de l’estimation est divisée par $60$ environ. C’est la méthode des variables antithétiques.",
    },
  })),

  tirages: defi(formule({
    id: "preferentiel",
    titre: "Tirer là où ça compte",
    question: "On revient à $I=\\displaystyle\\int_1^3 h(x)\\,\\mathrm dx\\approx 6{,}23$, avec $h(x)=\\sqrt{1+x^3}$. Comme $h$ est croissante, on veut plus de points du côté de $3$ : on tire $X$ de densité $\\dfrac x4$ sur $[1,3]$. Écrivez en fonction de $U$ une variable $W$, calculée à partir de ce point $X$, dont l’espérance est exactement $I$.",
    variable: "U",
    saisie: { lettres: ["U"] },
    membre: "W=",
    juger: (x) =>
      jugerPreferentiel(x, {
        attendue: "4racine(1+(1+8U)^(3/2))/racine(1+8U)",
        autreLoi: "L’espérance est la bonne, mais vos points $X$ n’ont pas la densité $\\dfrac x4$ demandée. Calculez la fonction de répartition de $X$, puis inversez-la.",
        erreurs: [
          { formule: "racine(1+(1+8U)^(3/2))", message: "Vos points ont la bonne loi. Mais l’espérance de $h(X)$ est $\\displaystyle\\int_1^3 h(x)\\,\\frac x4\\,\\mathrm dx$ : comment se débarrasser de la densité ?" },
          { formule: "2racine(1+(1+8U)^(3/2))", message: "Vos points ont la bonne loi. Mais multiplier par la longueur $2$ ne convient qu’à des points uniformes. Ici, la densité change d’un point à l’autre." },
          { formule: "racine(1+8U)racine(1+(1+8U)^(3/2))/4", message: "Vous avez multiplié par la densité, alors qu’elle est déjà dans l’espérance." },
          { formule: "racine(1+(1+8U)^(3/2))/racine(1+8U)", message: "Vos points ont la bonne loi et vous corrigez en divisant par $X$. Mais la densité n’est pas $x$ : il manque un facteur." },
          { formule: "4racine(1+(1+8U)^3)/(1+8U)", message: "Vos points vont de $1$ à $9$. Reprenez l’équation $F(x)=U$ : elle contient $x^2$." },
          { formule: "4racine(1+(8U)^(3/2))/racine(8U)", message: "Vos points partent de $0$. La fonction de répartition de $X$ est nulle en $1$, pas en $0$." },
          { formule: "4racine(1+(1+2U)^3)/(1+2U)", message: "Vous corrigez bien pour la densité $\\dfrac x4$, mais vos points sont uniformes sur $[1,3]$." },
        ],
      }),
    correction: {
      formule: "4racine(1+(1+8U)^(3/2))/racine(1+8U)",
      python: `# n tirages d’un seul coup
U = rand(n)
X = sqrt(1 + 8*U)
W = 4*sqrt(1 + X**3)/X
M = mean(W)`,
      texte: "Sur $[1,3]$, $F(x)=\\displaystyle\\int_1^x\\frac s4\\,\\mathrm ds=\\frac{x^2-1}8$. L’équation $F(x)=U$ donne $X=\\sqrt{1+8U}$. On divise ensuite par la densité : $\\mathrm E\\left(\\dfrac{4\\,h(X)}X\\right)=\\displaystyle\\int_1^3\\frac{4\\,h(x)}x\\,\\frac x4\\,\\mathrm dx=I$. L’écart type d’un tirage passe de $2{,}28$, avec des points uniformes, à $0{,}50$ : $\\frac{4\\,h(x)}x$ varie beaucoup moins que $h(x)$. À précision égale, il faut environ $21$ fois moins de tirages. C’est l’échantillonnage préférentiel.",
    },
  })),

  largage: defi(formule({
    id: "deux",
    titre: "Deux colis sur trois",
    question: "On largue trois colis, indépendamment les uns des autres. La mission réussit si au moins deux d’entre eux tombent à moins de $r$ mètres du but. Écrivez la probabilité de réussite en fonction de $G$, la probabilité $G(r)$ de l’étape 1.",
    variable: "G",
    saisie: { lettres: ["G"] },
    membre: "\\mathrm{P}(\\text{réussite})=",
    juger: (x) =>
      jugerReussite(x, {
        attendue: "3G^2-2G^3",
        erreurs: [
          { formule: "G^2", message: "C’est la probabilité que deux colis choisis d’avance soient assez proches. Ici, n’importe lequel des trois peut manquer." },
          { formule: "G^3", message: "C’est la probabilité que les trois colis soient assez proches. Un seul échec est permis." },
          { formule: "1-(1-G)^3", message: "C’est la probabilité qu’au moins un colis soit assez proche. Il en faut deux." },
          { formule: "3G^2(1-G)", message: "C’est la probabilité qu’exactement deux colis soient assez proches. Quel autre cas donne une réussite ?" },
          { formule: "G^2(1-G)", message: "C’est la probabilité que deux colis précis réussissent et que le troisième manque. Combien y a-t-il de choix pour le colis manqué ?" },
          { formule: "3G^2", message: "Pour $G=1$, votre probabilité vaut $3$. Vous comptez plusieurs fois le cas où les trois colis sont assez proches." },
        ],
      }),
    correction: {
      formule: "3G^2-2G^3",
      texte: "Le nombre de colis assez proches suit la loi binomiale $\\mathcal B(3\\,;G)$. La mission réussit avec exactement deux colis, avec la probabilité $3G^2(1-G)$, ou avec trois, avec la probabilité $G^3$. La somme vaut $3G^2-2G^3$. Pour $r=60$ m, $G\\approx 0{,}675$ et la mission réussit avec la probabilité $0{,}75$. Comparez avec un largage unique, qui réussit avec la probabilité $G$ : demander deux colis sur trois n’est plus sûr que si $G>\\frac12$.",
    },
  })),

  programme: defi(choix({
    id: "memoire",
    titre: "Attendre encore",
    question: "Quelle est la loi du nombre renvoyé par cette fonction ?",
    code: `def mystere():
    T = 0
    while T < 1:
        T = -log(1 - rand())/2
    return T - 1`,
    propositions: [
      { texte: "La loi exponentielle de paramètre $2$." },
      { texte: "La loi exponentielle de paramètre $2$ décalée : toutes les valeurs dépassent $1$.", message: "À la sortie de la boucle, `T` vaut bien $1$ ou plus. Mais que renvoie la fonction ?" },
      { texte: "Une loi plus concentrée près de $0$ que celle de `T`, car les longues attentes sont rares.", message: "Elles sont rares, mais la boucle ne garde qu’elles. Calculez $\\mathrm P(T>1+t\\mid T\\ge 1)$." },
      { texte: "Une loi plus étalée que celle de `T`, car la boucle ne garde que les longues attentes.", message: "Elle ne garde qu’elles, mais on retranche ensuite $1$. Calculez $\\mathrm P(T>1+t\\mid T\\ge 1)$." },
    ],
    correction: {
      texte: "La boucle simule $T$ sachant que $T\\ge 1$. Pour $t\\ge 0$, $\\mathrm P(T-1>t\\mid T\\ge 1)=\\dfrac{e^{-2(1+t)}}{e^{-2}}=e^{-2t}$ : le résultat suit la loi exponentielle de paramètre $2$. C’est l’absence de mémoire : après une minute d’attente, le temps qui reste a la même loi qu’au début.",
    },
  })),
};
